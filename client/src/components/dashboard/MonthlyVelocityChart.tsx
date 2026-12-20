import { useState } from 'react';
import { BarChart3, Table2 } from 'lucide-react';
import type { MonthlyApplicationStat } from '../../types';
import { EmptyState } from '../ui/StateViews';

export function MonthlyVelocityChart({
  monthlyApplications
}: {
  monthlyApplications: MonthlyApplicationStat[];
}) {
  const [showTable, setShowTable] = useState(false);

  if (monthlyApplications.length === 0) {
    return (
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Applications per Month</h2>
            <p className="text-xs text-slate-500">MongoDB aggregation by applied / created month</p>
          </div>
        </div>
        <EmptyState
          icon={<BarChart3 className="h-5 w-5" />}
          title="No monthly trend data yet"
          description="Log your first application to visualize your monthly internship momentum."
        />
      </section>
    );
  }

  const recentMonths = monthlyApplications.slice(-8);
  const maxCount = Math.max(...recentMonths.map((m) => m.count), 1);

  return (
    <section
      aria-label="Applications per month chart"
      className="rounded-xl border border-slate-200 bg-white p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Applications per Month</h2>
          <p className="text-xs text-slate-500">
            Computed via MongoDB aggregation pipeline ({recentMonths.length} active month
            {recentMonths.length === 1 ? '' : 's'})
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowTable((prev) => !prev)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
        >
          {showTable ? (
            <>
              <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Chart View</span>
            </>
          ) : (
            <>
              <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Data Table</span>
            </>
          )}
        </button>
      </div>

      {showTable ? (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-2 pr-4">Month</th>
                <th className="py-2 pr-4">Total</th>
                <th className="py-2 pr-4">Interviews</th>
                <th className="py-2">Offers</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono text-xs">
              {recentMonths.map((item) => (
                <tr key={item.month}>
                  <td className="py-2.5 pr-4 font-sans font-medium text-slate-800">{item.label}</td>
                  <td className="py-2.5 pr-4 text-slate-900 tabular-nums">{item.count}</td>
                  <td className="py-2.5 pr-4 text-indigo-700 tabular-nums">{item.interviewCount}</td>
                  <td className="py-2.5 text-emerald-700 tabular-nums">{item.offerCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="mt-6">
          <div className="flex h-52 items-end gap-3 border-b border-slate-200 pb-2">
            {recentMonths.map((item) => {
              const heightPct = Math.max(Math.round((item.count / maxCount) * 100), 8);
              const interviewPct =
                item.count > 0 ? Math.round((item.interviewCount / item.count) * 100) : 0;

              return (
                <div
                  key={item.month}
                  className="group flex flex-1 flex-col items-center justify-end gap-2 h-full"
                >
                  <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums">
                    {item.count}
                  </span>
                  <div
                    className="relative flex w-full max-w-[46px] flex-col justify-end overflow-hidden rounded-t-md bg-blue-600/90 transition-all duration-200 group-hover:bg-blue-700"
                    style={{ height: `${heightPct}%` }}
                    title={`${item.label}: ${item.count} applications (${item.interviewCount} interviews, ${item.offerCount} offers)`}
                  >
                    {interviewPct > 0 && (
                      <div
                        style={{ height: `${interviewPct}%` }}
                        className="w-full bg-indigo-500/80"
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-2 flex gap-3">
            {recentMonths.map((item) => (
              <div
                key={item.month}
                className="flex-1 truncate text-center font-mono text-[11px] text-slate-500"
              >
                {item.label}
              </div>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-blue-600" /> Total applications
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-indigo-500" /> Reached interview
            </span>
          </div>
        </div>
      )}
    </section>
  );
}
