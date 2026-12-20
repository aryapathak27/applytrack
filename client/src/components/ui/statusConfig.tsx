import type { ReactNode } from 'react';
import { Award, Bookmark, CalendarCheck2, Send, XCircle } from 'lucide-react';
import type { ApplicationStatus } from '../../types';

export interface StatusStyleConfig {
  classes: string;
  dot: string;
  icon: ReactNode;
}

export const STATUS_CONFIG: Record<ApplicationStatus, StatusStyleConfig> = {
  Saved: {
    classes: 'bg-slate-100 text-slate-700 border-slate-200',
    dot: 'bg-slate-500',
    icon: <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
  },
  Applied: {
    classes: 'bg-blue-50 text-blue-700 border-blue-200',
    dot: 'bg-blue-600',
    icon: <Send className="h-3.5 w-3.5" aria-hidden="true" />
  },
  Interview: {
    classes: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    dot: 'bg-indigo-600',
    icon: <CalendarCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
  },
  Offer: {
    classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dot: 'bg-emerald-600',
    icon: <Award className="h-3.5 w-3.5" aria-hidden="true" />
  },
  Rejected: {
    classes: 'bg-rose-50 text-rose-700 border-rose-200',
    dot: 'bg-rose-500',
    icon: <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
  }
};
