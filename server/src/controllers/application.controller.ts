import type { Request, Response } from 'express';
import * as applicationService from '../services/application.service.js';
import * as statsService from '../services/stats.service.js';
import { UnauthorizedError } from '../utils/errors.js';
import type {
  CreateApplicationInput,
  ExportApplicationsQuery,
  ListApplicationsQuery,
  RemindersQuery,
  UpdateApplicationInput
} from '../validators/application.validator.js';

function getAuthenticatedUserId(req: Request): string {
  if (!req.user?.userId) {
    throw new UnauthorizedError('Authentication required');
  }
  return req.user.userId;
}

export async function list(req: Request, res: Response): Promise<void> {
  const userId = getAuthenticatedUserId(req);
  const query = res.locals.validatedQuery as ListApplicationsQuery;
  const result = await applicationService.listApplications(userId, query);
  res.status(200).json({
    success: true,
    data: result
  });
}

export async function stats(req: Request, res: Response): Promise<void> {
  const userId = getAuthenticatedUserId(req);
  const result = await statsService.getApplicationStats(userId);
  res.status(200).json({
    success: true,
    data: result
  });
}

export async function getById(req: Request, res: Response): Promise<void> {
  const userId = getAuthenticatedUserId(req);
  const id = req.params.id!;
  const application = await applicationService.getApplicationById(userId, id);
  res.status(200).json({
    success: true,
    data: { application }
  });
}

export async function create(req: Request, res: Response): Promise<void> {
  const userId = getAuthenticatedUserId(req);
  const application = await applicationService.createApplication(
    userId,
    req.body as CreateApplicationInput
  );
  res.status(201).json({
    success: true,
    data: { application }
  });
}

export async function update(req: Request, res: Response): Promise<void> {
  const userId = getAuthenticatedUserId(req);
  const id = req.params.id!;
  const application = await applicationService.updateApplication(
    userId,
    id,
    req.body as UpdateApplicationInput
  );
  res.status(200).json({
    success: true,
    data: { application }
  });
}

export async function remove(req: Request, res: Response): Promise<void> {
  const userId = getAuthenticatedUserId(req);
  const id = req.params.id!;
  await applicationService.deleteApplication(userId, id);
  res.status(200).json({
    success: true,
    data: { deleted: true, id }
  });
}

export async function reminders(req: Request, res: Response): Promise<void> {
  const userId = getAuthenticatedUserId(req);
  const { days } = res.locals.validatedQuery as RemindersQuery;
  const result = await applicationService.getFollowUpReminders(userId, days);
  res.status(200).json({
    success: true,
    data: result
  });
}

export async function exportCsv(req: Request, res: Response): Promise<void> {
  const userId = getAuthenticatedUserId(req);
  const query = res.locals.validatedQuery as ExportApplicationsQuery;
  const csv = await applicationService.exportApplicationsCsv(userId, query);
  const dateStamp = new Date().toISOString().slice(0, 10);

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="applytrack-applications-${dateStamp}.csv"`
  );
  res.status(200).send(csv);
}
