import { Edit3, ExternalLink, Eye, MapPin, Trash2 } from 'lucide-react';
import { APPLICATION_STATUSES, type Application, type ApplicationStatus } from '../../types';
import { FollowUpBadge, StatusBadge } from '../ui/Badge';

interface ApplicationsTableProps {
  applications: Application[];
  isUpdatingId: string | null;
  onQuickStatusChange: (app: Application, nextStatus: ApplicationStatus) => void;
  onView: (app: Application) => void;
  onEdit: (app: Application) => void;
  onRequestDelete: (app: Application) => void;
}

function formatAppliedDate(iso: string | null): string {
  if (!iso) return 'Not applied';
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC'
  });
}

export function ApplicationsTable({
  applications,
  isUpdatingId,
  onQuickStatusChange,
  onView,
  onEdit,
  onRequestDelete
}: ApplicationsTableProps) {
  return (
    <div className="space-y-3">
      {/* Desktop Table */}
      <div className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white md:block">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/90 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-4 py-3">Company &amp; Role</th>
                <th className="px-4 py-3">Location / Source</th>
                <th className="px-4 py-3">Stage</th>
                <th className="px-4 py-3">Applied</th>
                <th className="px-4 py-3">Follow-Up</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {applications.map((app) => {
                const isBusy = isUpdatingId === app.id;
                return (
                  <tr
                    key={app.id}
                    className="group transition-colors hover:bg-slate-50/80"
                  >
                    <td className="px-4 py-3.5 align-top">
                      <button
                        type="button"
                        onClick={() => onView(app)}
                        className="text-left focus:outline-none cursor-pointer"
                      >
                        <p className="font-semibold text-slate-900 group-hover:text-blue-700">
                          {app.company}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-600">{app.role}</p>
                      </button>
                    </td>

                    <td className="px-4 py-3.5 align-top">
                      <div className="flex items-center gap-1 text-xs text-slate-700">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                        <span>{app.location}</span>
                      </div>
                      <p className="mt-0.5 font-mono text-[11px] text-slate-500">{app.source}</p>
                    </td>

                    <td className="px-4 py-3.5 align-top">
                      <div className="flex flex-col gap-1.5">
                        <StatusBadge status={app.status} />
                        <select
                          aria-label={`Change status for ${app.company}`}
                          value={app.status}
                          disabled={isBusy}
                          onChange={(e) =>
                            onQuickStatusChange(app, e.target.value as ApplicationStatus)
                          }
                          className="h-7 w-28 rounded border border-slate-200 bg-white px-1.5 text-[11px] text-slate-600 hover:border-slate-300 focus:border-blue-500 focus:outline-none cursor-pointer disabled:opacity-50"
                        >
                          {APPLICATION_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              Move → {s}
                            </option>
                          ))}
                        </select>
                      </div>
                    </td>

                    <td className="px-4 py-3.5 align-top font-mono text-xs text-slate-600 tabular-nums">
                      {formatAppliedDate(app.appliedDate)}
                    </td>

                    <td className="px-4 py-3.5 align-top">
                      <FollowUpBadge followUpDate={app.followUpDate} status={app.status} />
                    </td>

                    <td className="px-4 py-3.5 align-top">
                      <div className="flex items-center justify-end gap-1">
                        {app.jobLink && (
                          <a
                            href={app.jobLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Open job posting for ${app.company}`}
                            title="Open job posting"
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-blue-600"
                          >
                            <ExternalLink className="h-4 w-4" aria-hidden="true" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => onView(app)}
                          aria-label={`View details for ${app.company}`}
                          title="View notes & details"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                        >
                          <Eye className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onEdit(app)}
                          aria-label={`Edit ${app.company}`}
                          title="Edit application"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-blue-600 cursor-pointer"
                        >
                          <Edit3 className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRequestDelete(app)}
                          aria-label={`Delete ${app.company}`}
                          title="Delete application"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Cards */}
      <div className="space-y-3 md:hidden">
        {applications.map((app) => {
          const isBusy = isUpdatingId === app.id;
          return (
            <article
              key={app.id}
              className="rounded-xl border border-slate-200 bg-white p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onView(app)}
                  className="min-w-0 text-left cursor-pointer"
                >
                  <h3 className="truncate font-semibold text-slate-900">{app.company}</h3>
                  <p className="truncate text-xs text-slate-600">{app.role}</p>
                </button>
                <StatusBadge status={app.status} />
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-slate-600">
                <div>
                  <span className="text-[11px] uppercase text-slate-400">Location</span>
                  <p className="truncate font-medium text-slate-700">{app.location}</p>
                </div>
                <div>
                  <span className="text-[11px] uppercase text-slate-400">Applied</span>
                  <p className="font-mono text-slate-700">{formatAppliedDate(app.appliedDate)}</p>
                </div>
                <div>
                  <span className="text-[11px] uppercase text-slate-400">Source</span>
                  <p className="font-mono text-slate-700">{app.source}</p>
                </div>
                <div>
                  <span className="text-[11px] uppercase text-slate-400">Follow-Up</span>
                  <div className="mt-0.5">
                    <FollowUpBadge followUpDate={app.followUpDate} status={app.status} />
                  </div>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <select
                  aria-label={`Change status for ${app.company}`}
                  value={app.status}
                  disabled={isBusy}
                  onChange={(e) => onQuickStatusChange(app, e.target.value as ApplicationStatus)}
                  className="h-8 rounded-lg border border-slate-200 bg-slate-50 px-2 text-xs font-medium text-slate-700"
                >
                  {APPLICATION_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <div className="flex items-center gap-1">
                  {app.jobLink && (
                    <a
                      href={app.jobLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Open job posting for ${app.company}`}
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-600"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => onEdit(app)}
                    aria-label={`Edit ${app.company}`}
                    className="rounded-lg border border-slate-200 p-1.5 text-slate-600 cursor-pointer"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onRequestDelete(app)}
                    aria-label={`Delete ${app.company}`}
                    className="rounded-lg border border-rose-200 p-1.5 text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
