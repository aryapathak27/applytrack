import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BriefcaseBusiness, Plus, RefreshCw } from 'lucide-react';
import { ApplicationDetailModal } from '../components/applications/ApplicationDetailModal';
import { ApplicationFormModal } from '../components/applications/ApplicationFormModal';
import { FollowUpRemindersPanel } from '../components/dashboard/FollowUpRemindersPanel';
import { MonthlyVelocityChart } from '../components/dashboard/MonthlyVelocityChart';
import { StatsKpiGrid } from '../components/dashboard/StatsKpiGrid';
import { StatusPipelineBar } from '../components/dashboard/StatusPipelineBar';
import { StatusBadge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { DashboardSkeleton, EmptyState, ErrorState } from '../components/ui/StateViews';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  useApplicationsQuery,
  useApplicationStatsQuery,
  useCreateApplicationMutation,
  useFollowUpRemindersQuery,
  useUpdateApplicationMutation
} from '../hooks/useApplications';
import type { Application, ApplicationPayload } from '../types';

export function DashboardPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const statsQuery = useApplicationStatsQuery();
  const remindersQuery = useFollowUpRemindersQuery(7);
  const recentAppsQuery = useApplicationsQuery({
    search: '',
    status: 'All',
    dueOnly: false,
    sortBy: 'updatedAt',
    sortOrder: 'desc',
    page: 1,
    limit: 5
  });

  const createMutation = useCreateApplicationMutation();
  const updateMutation = useUpdateApplicationMutation();

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingApp, setEditingApp] = useState<Application | null>(null);
  const [viewingApp, setViewingApp] = useState<Application | null>(null);

  const handleSave = async (payload: ApplicationPayload) => {
    if (editingApp) {
      await updateMutation.mutateAsync({ id: editingApp.id, payload });
      showToast({
        type: 'success',
        title: `Updated ${payload.company}`
      });
    } else {
      await createMutation.mutateAsync(payload);
      showToast({
        type: 'success',
        title: `Added ${payload.company}`,
        description: `${payload.role} added to ${payload.status}.`
      });
    }
    setIsFormOpen(false);
    setEditingApp(null);
  };

  const isLoadingInitial = statsQuery.isPending && !statsQuery.data;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Pipeline Overview
          </h1>
          <p className="mt-0.5 text-sm text-slate-600">
            Welcome back, <span className="font-medium text-slate-800">{user?.name}</span>. Here is your live application telemetry.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            isLoading={statsQuery.isFetching && !statsQuery.isPending}
            leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
            onClick={() => {
              void statsQuery.refetch();
              void remindersQuery.refetch();
              void recentAppsQuery.refetch();
            }}
          >
            Refresh
          </Button>
          <Button
            size="sm"
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={() => {
              setEditingApp(null);
              setIsFormOpen(true);
            }}
          >
            Add Application
          </Button>
        </div>
      </header>

      {/* Main Content States */}
      {isLoadingInitial ? (
        <DashboardSkeleton />
      ) : statsQuery.isError ? (
        <ErrorState
          title="Could not load dashboard metrics"
          message={statsQuery.error.message}
          onRetry={() => void statsQuery.refetch()}
        />
      ) : statsQuery.data && statsQuery.data.summary.total === 0 ? (
        <EmptyState
          icon={<BriefcaseBusiness className="h-6 w-6" />}
          title="Your ApplyTrack ledger is empty"
          description="Log your first internship or job application to unlock MongoDB pipeline analytics, monthly velocity charts, and follow-up reminders."
          action={
            <Button
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={() => {
                setEditingApp(null);
                setIsFormOpen(true);
              }}
            >
              Log First Application
            </Button>
          }
        />
      ) : (
        statsQuery.data && (
          <div className="space-y-6">
            <StatsKpiGrid stats={statsQuery.data} />

            <StatusPipelineBar
              statusCounts={statsQuery.data.statusCounts}
              total={statsQuery.data.summary.total}
            />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <MonthlyVelocityChart monthlyApplications={statsQuery.data.monthlyApplications} />
              </div>

              <div>
                {remindersQuery.isError ? (
                  <ErrorState
                    title="Follow-ups unavailable"
                    message={remindersQuery.error.message}
                    onRetry={() => void remindersQuery.refetch()}
                  />
                ) : (
                  <FollowUpRemindersPanel
                    reminders={
                      remindersQuery.data ?? {
                        overdue: [],
                        upcoming: [],
                        counts: { overdue: 0, upcoming: 0, total: 0 }
                      }
                    }
                    onSelectApplication={(app) => setViewingApp(app)}
                  />
                )}
              </div>
            </div>

            {/* Recent Activity Section */}
            <section
              aria-label="Recently updated applications"
              className="rounded-xl border border-slate-200 bg-white p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">Recently Updated</h2>
                  <p className="text-xs text-slate-500">Latest activity across your tracked roles</p>
                </div>
                <Link
                  to="/applications"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
                >
                  <span>View all</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>

              {recentAppsQuery.data && (
                <ul className="mt-4 divide-y divide-slate-100">
                  {recentAppsQuery.data.items.map((app) => (
                    <li key={app.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                      <button
                        type="button"
                        onClick={() => setViewingApp(app)}
                        className="min-w-0 text-left hover:underline cursor-pointer"
                      >
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {app.company}
                        </p>
                        <p className="truncate text-xs text-slate-600">
                          {app.role} · {app.location}
                        </p>
                      </button>
                      <div className="flex items-center gap-3">
                        <span className="hidden font-mono text-xs text-slate-500 sm:inline">
                          {app.source}
                        </span>
                        <StatusBadge status={app.status} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )
      )}

      <ApplicationFormModal
        isOpen={isFormOpen}
        initialApplication={editingApp}
        isSubmitting={createMutation.isPending || updateMutation.isPending}
        onClose={() => {
          setIsFormOpen(false);
          setEditingApp(null);
        }}
        onSubmit={handleSave}
      />

      <ApplicationDetailModal
        application={viewingApp}
        onClose={() => setViewingApp(null)}
        onEdit={(app) => {
          setEditingApp(app);
          setIsFormOpen(true);
        }}
      />
    </div>
  );
}
