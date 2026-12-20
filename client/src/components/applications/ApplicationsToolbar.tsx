import { ArrowUpDown, Bell, Download, Plus, Search, X } from 'lucide-react';
import {
  APPLICATION_STATUSES,
  type ApplicationsFilterState,
  type ApplicationStatus,
  type SortableField
} from '../../types';
import { Button } from '../ui/Button';

interface ApplicationsToolbarProps {
  filters: ApplicationsFilterState;
  searchInput: string;
  onSearchChange: (value: string) => void;
  onStatusChange: (status: 'All' | ApplicationStatus) => void;
  onDueOnlyToggle: () => void;
  onSortByChange: (sortBy: SortableField) => void;
  onSortOrderToggle: () => void;
  onExportCsv: () => void;
  isExporting: boolean;
  onCreateNew: () => void;
}

const STATUS_FILTERS: Array<'All' | ApplicationStatus> = ['All', ...APPLICATION_STATUSES];

export function ApplicationsToolbar({
  filters,
  searchInput,
  onSearchChange,
  onStatusChange,
  onDueOnlyToggle,
  onSortByChange,
  onSortOrderToggle,
  onExportCsv,
  isExporting,
  onCreateNew
}: ApplicationsToolbarProps) {
  return (
    <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
      {/* Top row: Search + Sort + Actions */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 lg:max-w-md">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search company, role, location, source, notes..."
            aria-label="Search applications"
            className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50/70 pr-9 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5">
            <label htmlFor="sort-by-select" className="text-xs font-medium text-slate-500">
              Sort
            </label>
            <select
              id="sort-by-select"
              value={filters.sortBy}
              onChange={(e) => onSortByChange(e.target.value as SortableField)}
              className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 cursor-pointer"
            >
              <option value="updatedAt">Last Updated</option>
              <option value="appliedDate">Applied Date</option>
              <option value="followUpDate">Follow-Up Date</option>
              <option value="company">Company Name</option>
              <option value="status">Stage</option>
              <option value="createdAt">Date Added</option>
            </select>
            <button
              type="button"
              onClick={onSortOrderToggle}
              aria-label={`Sort order: ${filters.sortOrder === 'asc' ? 'Ascending' : 'Descending'}`}
              title={`Currently ${filters.sortOrder === 'asc' ? 'Ascending' : 'Descending'}`}
              className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="font-mono uppercase">{filters.sortOrder}</span>
            </button>
          </div>

          <Button
            variant="secondary"
            size="sm"
            isLoading={isExporting}
            leftIcon={<Download className="h-3.5 w-3.5" />}
            onClick={onExportCsv}
          >
            Export CSV
          </Button>

          <Button
            variant="primary"
            size="sm"
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={onCreateNew}
          >
            Add Application
          </Button>
        </div>
      </div>

      {/* Bottom row: Status filter pills + Due follow-ups toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by status">
          {STATUS_FILTERS.map((status) => {
            const active = filters.status === status;
            return (
              <button
                key={status}
                type="button"
                onClick={() => onStatusChange(status)}
                aria-pressed={active}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                }`}
              >
                {status}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onDueOnlyToggle}
          aria-pressed={filters.dueOnly}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
            filters.dueOnly
              ? 'border-orange-300 bg-orange-50 text-orange-800'
              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Bell className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Follow-ups Due</span>
        </button>
      </div>
    </div>
  );
}
