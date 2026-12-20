export const APPLICATION_STATUSES = [
  'Saved',
  'Applied',
  'Interview',
  'Offer',
  'Rejected'
] as const;

export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const APPLICATION_SOURCES = [
  'Company Site',
  'LinkedIn',
  'Referral',
  'Campus',
  'Wellfound',
  'Cold Email',
  'Other'
] as const;

export interface User {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

export interface AuthResponseData {
  token: string;
  user: User;
}

export interface Application {
  id: string;
  company: string;
  role: string;
  location: string;
  source: string;
  status: ApplicationStatus;
  appliedDate: string | null;
  followUpDate: string | null;
  notes: string;
  jobLink: string;
  createdAt: string;
  updatedAt: string;
}

export interface ApplicationPayload {
  company: string;
  role: string;
  location?: string;
  source?: string;
  status: ApplicationStatus;
  appliedDate?: string | null;
  followUpDate?: string | null;
  notes?: string;
  jobLink?: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface ApplicationsListData {
  items: Application[];
  pagination: PaginationMeta;
}

export interface MonthlyApplicationStat {
  month: string;
  label: string;
  count: number;
  appliedCount: number;
  interviewCount: number;
  offerCount: number;
}

export interface ApplicationStatsData {
  statusCounts: Record<ApplicationStatus, number>;
  monthlyApplications: MonthlyApplicationStat[];
  summary: {
    total: number;
    activePipeline: number;
    submittedCount: number;
    responseRate: number;
    offerRate: number;
    overdueFollowUps: number;
    dueSoonFollowUps: number;
  };
}

export interface RemindersData {
  overdue: Application[];
  upcoming: Application[];
  counts: {
    overdue: number;
    upcoming: number;
    total: number;
  };
}

export type SortableField =
  | 'updatedAt'
  | 'createdAt'
  | 'appliedDate'
  | 'followUpDate'
  | 'company'
  | 'status';

export interface ApplicationsFilterState {
  search: string;
  status: 'All' | ApplicationStatus;
  dueOnly: boolean;
  sortBy: SortableField;
  sortOrder: 'asc' | 'desc';
  page: number;
  limit: number;
}

export interface ApiErrorDetail {
  field?: string;
  message: string;
}
