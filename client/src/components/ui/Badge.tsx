import { Clock } from 'lucide-react';
import type { ApplicationStatus } from '../../types';
import { STATUS_CONFIG } from './statusConfig';

export function StatusBadge({ status }: { status: ApplicationStatus }) {
  const cfg = STATUS_CONFIG[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 text-xs font-medium ${cfg.classes}`}
    >
      {cfg.icon}
      <span>{status}</span>
    </span>
  );
}

export function FollowUpBadge({
  followUpDate,
  status
}: {
  followUpDate: string | null;
  status: ApplicationStatus;
}) {
  if (!followUpDate) {
    return <span className="font-mono text-xs text-slate-400">—</span>;
  }

  const target = new Date(followUpDate);
  const formatted = target.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC'
  });

  if (status === 'Offer' || status === 'Rejected') {
    return <span className="font-mono text-xs text-slate-500">{formatted}</span>;
  }

  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const targetDay = new Date(target);
  targetDay.setUTCHours(0, 0, 0, 0);

  const diffDays = Math.round((targetDay.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return (
      <span className="inline-flex items-center gap-1 rounded border border-orange-200 bg-orange-50 px-2 py-0.5 font-mono text-xs font-medium text-orange-700">
        <Clock className="h-3 w-3" aria-hidden="true" />
        Overdue ({formatted})
      </span>
    );
  }

  if (diffDays <= 3) {
    return (
      <span className="inline-flex items-center gap-1 rounded border border-amber-200 bg-amber-50 px-2 py-0.5 font-mono text-xs font-medium text-amber-800">
        <Clock className="h-3 w-3" aria-hidden="true" />
        {diffDays === 0 ? 'Today' : `In ${diffDays}d`} ({formatted})
      </span>
    );
  }

  return <span className="font-mono text-xs text-slate-600">{formatted}</span>;
}
