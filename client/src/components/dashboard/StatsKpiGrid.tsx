import { Briefcase, Flame, Send, TrendingUp } from 'lucide-react';
import type { ApplicationStatsData } from '../../types';

export function StatsKpiGrid({ stats }: { stats: ApplicationStatsData }) {
  const { summary, statusCounts } = stats;
  const dueTotal = summary.overdueFollowUps + summary.dueSoonFollowUps;

  const cards = [
    {
      label: 'Total Tracked',
      value: summary.total.toString(),
      subtext: `${statusCounts.Saved} saved · ${summary.submittedCount} submitted`,
      icon: Briefcase,
      accent: 'border-l-slate-400 text-slate-700 bg-slate-50'
    },
    {
      label: 'Active Pipeline',
      value: summary.activePipeline.toString(),
      subtext: `${statusCounts.Applied} applied · ${statusCounts.Interview} interviewing`,
      icon: Send,
      accent: 'border-l-blue-600 text-blue-700 bg-blue-50'
    },
    {
      label: 'Response Rate',
      value: `${summary.responseRate}%`,
      subtext: `${statusCounts.Offer} offer${statusCounts.Offer === 1 ? '' : 's'} (${summary.offerRate}% offer rate)`,
      icon: TrendingUp,
      accent: 'border-l-emerald-600 text-emerald-700 bg-emerald-50'
    },
    {
      label: 'Follow-ups Due',
      value: dueTotal.toString(),
      subtext:
        summary.overdueFollowUps > 0
          ? `${summary.overdueFollowUps} overdue · ${summary.dueSoonFollowUps} due in 7d`
          : `${summary.dueSoonFollowUps} upcoming in next 7 days`,
      icon: Flame,
      accent:
        summary.overdueFollowUps > 0
          ? 'border-l-orange-600 text-orange-700 bg-orange-50'
          : 'border-l-amber-500 text-amber-700 bg-amber-50'
    }
  ];

  return (
    <section aria-label="Key metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                {card.label}
              </span>
              <span className={`rounded-lg p-1.5 ${card.accent}`}>
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-3 font-mono text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
              {card.value}
            </p>
            <p className="mt-1.5 text-xs text-slate-600">{card.subtext}</p>
          </div>
        );
      })}
    </section>
  );
}
