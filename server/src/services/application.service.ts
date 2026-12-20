import mongoose, { type FilterQuery, type SortOrder } from 'mongoose';
import {
  Application,
  toApplicationDTO,
  type ApplicationDTO,
  type IApplication
} from '../models/Application.js';
import { NotFoundError } from '../utils/errors.js';
import { serializeApplicationsToCsv } from '../utils/csv.js';
import type {
  CreateApplicationInput,
  ExportApplicationsQuery,
  ListApplicationsQuery,
  UpdateApplicationInput
} from '../validators/application.validator.js';

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function buildApplicationFilter(
  userId: string,
  filters: Pick<ListApplicationsQuery, 'search' | 'status' | 'dueOnly'>
): FilterQuery<IApplication> {
  const query: FilterQuery<IApplication> = {
    userId: new mongoose.Types.ObjectId(userId)
  };

  if (filters.status && filters.status !== 'All') {
    query.status = filters.status;
  }

  if (filters.dueOnly) {
    const sevenDaysAhead = new Date();
    sevenDaysAhead.setUTCHours(23, 59, 59, 999);
    sevenDaysAhead.setUTCDate(sevenDaysAhead.getUTCDate() + 7);
    query.followUpDate = { $ne: null, $lte: sevenDaysAhead };
    if (!query.status) {
      query.status = { $nin: ['Offer', 'Rejected'] };
    }
  }

  if (filters.search && filters.search.trim().length > 0) {
    const safePattern = new RegExp(escapeRegex(filters.search.trim()), 'i');
    query.$or = [
      { company: safePattern },
      { role: safePattern },
      { location: safePattern },
      { source: safePattern },
      { notes: safePattern }
    ];
  }

  return query;
}

export interface PaginatedApplicationsResult {
  items: ApplicationDTO[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}

export async function createApplication(
  userId: string,
  input: CreateApplicationInput
): Promise<ApplicationDTO> {
  const appliedDate =
    input.appliedDate !== undefined
      ? input.appliedDate
      : input.status === 'Applied'
        ? new Date()
        : null;

  const doc = await Application.create({
    userId: new mongoose.Types.ObjectId(userId),
    company: input.company,
    role: input.role,
    location: input.location,
    source: input.source,
    status: input.status,
    appliedDate,
    followUpDate: input.followUpDate ?? null,
    notes: input.notes,
    jobLink: input.jobLink
  });

  return toApplicationDTO(doc);
}

export async function listApplications(
  userId: string,
  query: ListApplicationsQuery
): Promise<PaginatedApplicationsResult> {
  const filter = buildApplicationFilter(userId, query);
  const sortDirection: SortOrder = query.sortOrder === 'asc' ? 1 : -1;
  const sortSpec: Record<string, SortOrder> = {
    [query.sortBy]: sortDirection,
    _id: sortDirection
  };

  const skip = (query.page - 1) * query.limit;

  const [docs, total] = await Promise.all([
    Application.find(filter).sort(sortSpec).skip(skip).limit(query.limit).lean(),
    Application.countDocuments(filter)
  ]);

  const totalPages = total === 0 ? 0 : Math.ceil(total / query.limit);

  return {
    items: docs.map(toApplicationDTO),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages,
      hasNextPage: query.page < totalPages,
      hasPrevPage: query.page > 1 && totalPages > 0
    }
  };
}

export async function getApplicationById(userId: string, id: string): Promise<ApplicationDTO> {
  const doc = await Application.findOne({ _id: id, userId }).lean();
  if (!doc) {
    throw new NotFoundError('Application not found');
  }
  return toApplicationDTO(doc);
}

export async function updateApplication(
  userId: string,
  id: string,
  input: UpdateApplicationInput
): Promise<ApplicationDTO> {
  const existing = await Application.findOne({ _id: id, userId });
  if (!existing) {
    throw new NotFoundError('Application not found');
  }

  const updateFields: Record<string, unknown> = { ...input };

  // When transitioning from Saved to Applied without an explicit appliedDate, stamp today
  if (
    input.status === 'Applied' &&
    existing.status === 'Saved' &&
    input.appliedDate === undefined &&
    existing.appliedDate === null
  ) {
    updateFields.appliedDate = new Date();
  }

  const updated = await Application.findOneAndUpdate(
    { _id: id, userId },
    { $set: updateFields },
    { new: true, runValidators: true }
  ).lean();

  if (!updated) {
    throw new NotFoundError('Application not found');
  }

  return toApplicationDTO(updated);
}

export async function deleteApplication(userId: string, id: string): Promise<void> {
  const deleted = await Application.findOneAndDelete({ _id: id, userId }).lean();
  if (!deleted) {
    throw new NotFoundError('Application not found');
  }
}

export interface FollowUpRemindersResult {
  overdue: ApplicationDTO[];
  upcoming: ApplicationDTO[];
  counts: {
    overdue: number;
    upcoming: number;
    total: number;
  };
}

export async function getFollowUpReminders(
  userId: string,
  days = 7
): Promise<FollowUpRemindersResult> {
  const startOfToday = new Date();
  startOfToday.setUTCHours(0, 0, 0, 0);

  const windowEnd = new Date(startOfToday);
  windowEnd.setUTCDate(windowEnd.getUTCDate() + days);
  windowEnd.setUTCHours(23, 59, 59, 999);

  const docs = await Application.find({
    userId: new mongoose.Types.ObjectId(userId),
    followUpDate: { $ne: null, $lte: windowEnd },
    status: { $nin: ['Offer', 'Rejected'] }
  })
    .sort({ followUpDate: 1, updatedAt: -1 })
    .lean();

  const overdue: ApplicationDTO[] = [];
  const upcoming: ApplicationDTO[] = [];

  for (const doc of docs) {
    const dto = toApplicationDTO(doc);
    if (doc.followUpDate && doc.followUpDate < startOfToday) {
      overdue.push(dto);
    } else {
      upcoming.push(dto);
    }
  }

  return {
    overdue,
    upcoming,
    counts: {
      overdue: overdue.length,
      upcoming: upcoming.length,
      total: overdue.length + upcoming.length
    }
  };
}

export async function exportApplicationsCsv(
  userId: string,
  query: ExportApplicationsQuery
): Promise<string> {
  const filter = buildApplicationFilter(userId, query);
  const sortDirection: SortOrder = query.sortOrder === 'asc' ? 1 : -1;
  const sortSpec: Record<string, SortOrder> = {
    [query.sortBy]: sortDirection,
    _id: sortDirection
  };

  const docs = await Application.find(filter).sort(sortSpec).lean();
  const dtos = docs.map(toApplicationDTO);
  return serializeApplicationsToCsv(dtos);
}
