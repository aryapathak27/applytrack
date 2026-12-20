import { BellRing, CalendarPlus, Check, ExternalLink } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { useUpdateApplicationMutation } from '../../hooks/useApplications';
import type { Application, RemindersData } from '../../types';
import { FollowUpBadge, StatusBadge } from '../ui/Badge';
import { EmptyState } from '../ui/StateViews';

export function FollowUpRemindersPanel({
  reminders,
  onSelectApplication
}: {
  reminders: RemindersData;
  onSelectApplication: (app: Application) => void;
}) {
  const { showToast } = useToast();
  const updateMutation = useUpdateApplicationMutation();

  const items = [
    ...reminders.overdue.map((app) => ({ app, isOverdue: true })),
    ...reminders.upcoming.map((app) => ({ app, isOverdue: false }))
  ];

  const handleSnoozeThreeDays = async (app: Application) => {
    const nextDate = new Date();
    nextDate.setUTCHours(10, 0, 0, 0);
    nextDate.setUTCDate(nextDate.getUTCDate() + 3);
    try {
      await updateMutation.mutateAsync({
        id: app.id,
        payload: { followUpDate: nextDate.toISOString() }
      });
      showToast({
        type: 'success',
        title: `Follow-up snoozed 3 days`,
        description: `${app.company} rescheduled.`
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Could not reschedule follow-up',
        description: err instanceof Error ? err.message : 'Please try again.'
      });
    }
  };

  const handleClearReminder = async (app: Application) => {
    try {
      await updateMutation.mutateAsync({
        id: app.id,
        payload: { followUpDate: null }
      });
      showToast({
        type: 'success',
        title: 'Follow-up marked complete',
        description: `Cleared reminder for ${app.company}.`
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Could not clear reminder',
        description: err instanceof Error ? err.message : 'Please try again.'
      });
    }
  };

  return (
    <section
      aria-label="Follow-up reminders"
      className="flex flex-col rounded-xl border border-slate-200 bg-white p-5"
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Follow-up Radar</h2>
          <p className="text-xs text-slate-500">Overdue &amp; upcoming within 7 days</p>
        </div>
        {reminders.counts.total > 0 && (
          <span className="rounded-full border border-orange-200 bg-orange-50 px-2.5 py-0.5 font-mono text-xs font-semibold text-orange-700 tabular-nums">
            {reminders.counts.total} due
          </span>
        )}
      </div>

      {items.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            icon={<BellRing className="h-5 w-5" />}
            title="All caught up"
            description="No overdue or upcoming follow-ups scheduled for the next 7 days."
          />
        </div>
      ) : (
        <ul className="mt-4 divide-y divide-slate-100">
          {items.slice(0, 5).map(({ app, isOverdue }) => (
            <li
              key={app.id}
              className={`py-3 first:pt-0 last:pb-0 ${isOverdue ? 'border-l-2 border-l-orange-500 pl-3' : ''}`}
            >
              <div className="flex items-start justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onSelectApplication(app)}
                  className="min-w-0 text-left hover:underline cursor-pointer"
                >
                  <p className="truncate text-sm font-semibold text-slate-900">{app.company}</p>
                  <p className="truncate text-xs text-slate-600">{app.role}</p>
                </button>
                <StatusBadge status={app.status} />
              </div>

              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <FollowUpBadge followUpDate={app.followUpDate} status={app.status} />
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={updateMutation.isPending}
                    onClick={() => void handleSnoozeThreeDays(app)}
                    title="Snooze +3 days"
                    className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50 cursor-pointer disabled:opacity-50"
                  >
                    <CalendarPlus className="h-3 w-3" aria-hidden="true" />
                    +3d
                  </button>
                  <button
                    type="button"
                    disabled={updateMutation.isPending}
                    onClick={() => void handleClearReminder(app)}
                    title="Mark followed up"
                    className="inline-flex items-center gap-1 rounded border border-emerald-200 bg-emerald-50/70 px-2 py-1 text-[11px] font-medium text-emerald-700 hover:bg-emerald-100 cursor-pointer disabled:opacity-50"
                  >
                    <Check className="h-3 w-3" aria-hidden="true" />
                    Done
                  </button>
                  {app.jobLink && (
                    <a
                      href={app.jobLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Open ${app.company} job posting`}
                      className="rounded border border-slate-200 p-1 text-slate-500 hover:bg-slate-50 hover:text-slate-900"
                    >
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
