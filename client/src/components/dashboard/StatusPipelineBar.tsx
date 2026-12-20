import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { APPLICATION_STATUSES, type ApplicationStatus } from '../../types';
import { STATUS_CONFIG } from '../ui/statusConfig';

interface StatusPipelineBarProps {
  statusCounts: Record<ApplicationStatus, number>;
  total: number;
}

export function StatusPipelineBar({ statusCounts, total }: StatusPipelineBarProps) {
  const navigate = useNavigate();

  return (
    <section
      aria-label="Application pipeline stages"
      className="rounded-xl border border-slate-200 bg-white p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Pipeline Stage Distribution</h2>
          <p className="text-xs text-slate-500">
            Click any stage to filter your tracker ledger directly.
          </p>
        </div>
        <span className="font-mono text-xs text-slate-500 tabular-nums">
          Total: {total}
        </span>
      </div>

      {/* Proportional horizontal stacked bar */}
      <div
        className="mt-4 flex h-3 w-full overflow-hidden rounded-full bg-slate-100"
        role="img"
        aria-label="Proportional breakdown across application stages"
      >
        {total > 0 &&
          APPLICATION_STATUSES.map((status) => {
            const count = statusCounts[status];
            if (count === 0) return null;
            const widthPct = (count / total) * 100;
            const colorMap: Record<ApplicationStatus, string> = {
              Saved: 'bg-slate-400',
              Applied: 'bg-blue-600',
              Interview: 'bg-indigo-600',
              Offer: 'bg-emerald-600',
              Rejected: 'bg-rose-500'
            };
            return (
              <div
                key={status}
                style={{ width: `${widthPct}%` }}
                className={`${colorMap[status]} transition-all duration-300`}
                title={`${status}: ${count}`}
              />
            );
          })}
      </div>

      {/* Interactive stage cards */}
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {APPLICATION_STATUSES.map((status, idx) => {
          const count = statusCounts[status];
          const pct = total > 0 ? Math.round((count / total) * 100) : 0;
          const cfg = STATUS_CONFIG[status];
          return (
            <button
              key={status}
              type="button"
              onClick={() => navigate(`/applications?status=${encodeURIComponent(status)}`)}
              className="group relative flex flex-col rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 text-left transition-colors hover:border-blue-300 hover:bg-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium border ${cfg.classes}`}>
                  {cfg.icon}
                  {status}
                </span>
                {idx < APPLICATION_STATUSES.length - 1 && (
                  <ArrowRight
                    className="hidden h-3.5 w-3.5 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-blue-500 sm:block"
                    aria-hidden="true"
                  />
                )}
              </div>
              <div className="mt-3 flex items-baseline justify-between">
                <span className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
                  {count}
                </span>
                <span className="font-mono text-xs text-slate-500 tabular-nums">{pct}%</span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
