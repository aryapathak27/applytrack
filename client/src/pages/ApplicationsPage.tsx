import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BriefcaseBusiness, Plus, SearchX } from 'lucide-react';
import { ApplicationDetailModal } from '../components/applications/ApplicationDetailModal';
import { ApplicationFormModal } from '../components/applications/ApplicationFormModal';
import { ApplicationsTable } from '../components/applications/ApplicationsTable';
import { ApplicationsToolbar } from '../components/applications/ApplicationsToolbar';
import { PaginationControls } from '../components/applications/PaginationControls';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { EmptyState, ErrorState, TableSkeleton } from '../components/ui/StateViews';
import { useToast } from '../context/ToastContext';
import {
  downloadApplicationsCsv,
  useApplicationsQuery,
  useCreateApplicationMutation,
  useDeleteApplicationMutation,
  useUpdateApplicationMutation
} from '../hooks/useApplications';
import { useDebounce } from '../hooks/useDebounce';
import {
  APPLICATION_STATUSES,
  type Application,
  type ApplicationPayload,
  type ApplicationsFilterState,
  type ApplicationStatus,
  type SortableField
} from '../types';

function parseStatusParam(raw: string | null): 'All' | ApplicationStatus {
  if (raw && (APPLICATION_STATUSES as readonly string[]).includes(raw)) {
    return raw as ApplicationStatus;
  }
  return 'All';
}

export function ApplicationsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();

  const [searchInput, setSearchInput] = useState(() => searchParams.get('search') ?? '');
  const debouncedSearch = useDebounce(searchInput, 280);

  const [filters, setFilters] = useState<ApplicationsFilterState>(() => ({
    search: searchParams.get('search') ?? '',
    status: parseStatusParam(searchParams.get('status')),
    dueOnly: searchParams.get('dueOnly') === 'true',
    sortBy: 'updatedAt',
    sortOrder: 'desc',
    page: 1,
    limit: 10
  }));

  useEffect(() => {
    setFilters((prev) => {
      if (prev.search === debouncedSearch) return prev;
      return { ...prev, search: debouncedSearch, page: 1 };
    });
  }, [debouncedSearch]);

  useEffect(() => {
    const nextParams = new URLSearchParams();
    if (filters.status !== 'All') nextParams.set('status', filters.status);
    if (filters.dueOnly) nextParams.set('dueOnly', 'true');
    if (filters.search) nextParams.set('search', filters.search);
    setSearchParams(nextParams, { replace: true });
  }, [filters.status, filters.dueOnly, filters.search, setSearchParams]);

  const listQuery = useApplicationsQuery(filters);
  const createMutation = useCreateApplicationMutation();
  const updateMutation = useUpdateApplicationMutation();
  const deleteMutation = useDeleteApplicationMutation();

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingApp, setEditingApp] = useState<Application | null>(null);
  const [viewingApp, setViewingApp] = useState<Application | null>(null);
  const [deletingApp, setDeletingApp] = useState<Application | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const handleSave = async (payload: ApplicationPayload) => {
    if (editingApp) {
      await updateMutation.mutateAsync({ id: editingApp.id, payload });
      showToast({ type: 'success', title: `Updated ${payload.company}` });
    } else {
      await createMutation.mutateAsync(payload);
      showToast({
        type: 'success',
        title: `Added ${payload.company}`,
        description: `${payload.role} saved in ${payload.status}.`
      });
    }
    setIsFormOpen(false);
    setEditingApp(null);
  };

  const handleQuickStatusChange = async (app: Application, nextStatus: ApplicationStatus) => {
    if (app.status === nextStatus) return;
    setUpdatingId(app.id);
    try {
      await updateMutation.mutateAsync({
        id: app.id,
        payload: { status: nextStatus }
      });
      showToast({
        type: 'success',
        title: `${app.company} moved to ${nextStatus}`
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Status update failed',
        description: err instanceof Error ? err.message : 'Please try again.'
      });
    } finally {
      setUpdatingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingApp) return;
    const target = deletingApp;
    try {
      await deleteMutation.mutateAsync(target.id);
      showToast({
        type: 'info',
        title: `Removed ${target.company}`,
        description: target.role
      });
      setDeletingApp(null);
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Delete failed',
        description: err instanceof Error ? err.message : 'Please try again.'
      });
    }
  };

  const handleExportCsv = async () => {
    setIsExporting(true);
    try {
      await downloadApplicationsCsv(filters);
      showToast({
        type: 'success',
        title: 'CSV export downloaded',
        description: 'Export reflects your current active filters.'
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Export failed',
        description: err instanceof Error ? err.message : 'Could not export CSV.'
      });
    } finally {
      setIsExporting(false);
    }
  };

  const hasActiveFilters =
    filters.search.trim().length > 0 || filters.status !== 'All' || filters.dueOnly;

  const resetFilters = () => {
    setSearchInput('');
    setFilters((prev) => ({
      ...prev,
      search: '',
      status: 'All',
      dueOnly: false,
      page: 1
    }));
  };

  const isLoadingInitial = listQuery.isPending && !listQuery.data;

  return (
    <div className="space-y-5">
      <header className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Applications Ledger</h1>
          <p className="mt-0.5 text-sm text-slate-600">
            Search, filter, update pipeline stages, and export your internship search history.
          </p>
        </div>
        {listQuery.isFetching && !listQuery.isPending && (
          <span className="font-mono text-xs text-blue-600">Syncing...</span>
        )}
      </header>

      <ApplicationsToolbar
        filters={filters}
        searchInput={searchInput}
        onSearchChange={setSearchInput}
        onStatusChange={(status) => setFilters((prev) => ({ ...prev, status, page: 1 }))}
        onDueOnlyToggle={() =>
          setFilters((prev) => ({ ...prev, dueOnly: !prev.dueOnly, page: 1 }))
        }
        onSortByChange={(sortBy: SortableField) =>
          setFilters((prev) => ({ ...prev, sortBy, page: 1 }))
        }
        onSortOrderToggle={() =>
          setFilters((prev) => ({
            ...prev,
            sortOrder: prev.sortOrder === 'asc' ? 'desc' : 'asc',
            page: 1
          }))
        }
        onExportCsv={() => void handleExportCsv()}
        isExporting={isExporting}
        onCreateNew={() => {
          setEditingApp(null);
          setIsFormOpen(true);
        }}
      />

      {isLoadingInitial ? (
        <TableSkeleton />
      ) : listQuery.isError ? (
        <ErrorState
          title="Could not fetch applications"
          message={listQuery.error.message}
          onRetry={() => void listQuery.refetch()}
        />
      ) : listQuery.data && listQuery.data.items.length === 0 ? (
        hasActiveFilters ? (
          <EmptyState
            icon={<SearchX className="h-6 w-6" />}
            title="No matching applications"
            description="No roles matched your current search or stage filters."
            action={
              <Button variant="secondary" onClick={resetFilters}>
                Clear All Filters
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={<BriefcaseBusiness className="h-6 w-6" />}
            title="No applications tracked yet"
            description="Add your first internship or job application to start tracking stages, dates, and follow-up notes."
            action={
              <Button
                leftIcon={<Plus className="h-4 w-4" />}
                onClick={() => {
                  setEditingApp(null);
                  setIsFormOpen(true);
                }}
              >
                Add First Application
              </Button>
            }
          />
        )
      ) : (
        listQuery.data && (
          <>
            <ApplicationsTable
              applications={listQuery.data.items}
              isUpdatingId={updatingId}
              onQuickStatusChange={(app, nextStatus) =>
                void handleQuickStatusChange(app, nextStatus)
              }
              onView={(app) => setViewingApp(app)}
              onEdit={(app) => {
                setEditingApp(app);
                setIsFormOpen(true);
              }}
              onRequestDelete={(app) => setDeletingApp(app)}
            />

            <PaginationControls
              pagination={listQuery.data.pagination}
              onPageChange={(page) => setFilters((prev) => ({ ...prev, page }))}
              onLimitChange={(limit) => setFilters((prev) => ({ ...prev, limit, page: 1 }))}
            />
          </>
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

      <Modal
        isOpen={Boolean(deletingApp)}
        onClose={() => setDeletingApp(null)}
        title="Delete application?"
        subtitle="This action cannot be undone."
        maxWidthClass="max-w-md"
      >
        {deletingApp && (
          <div className="space-y-5">
            <p className="text-sm text-slate-600">
              Remove <span className="font-semibold text-slate-900">{deletingApp.company}</span> (
              {deletingApp.role}) from your ledger?
            </p>
            <div className="flex justify-end gap-2">
              <Button
                variant="secondary"
                onClick={() => setDeletingApp(null)}
                disabled={deleteMutation.isPending}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                isLoading={deleteMutation.isPending}
                onClick={() => void handleConfirmDelete()}
              >
                Delete Application
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
