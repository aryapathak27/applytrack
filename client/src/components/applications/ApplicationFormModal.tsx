import { useEffect, useState, type FormEvent } from 'react';
import { ApiClientError } from '../../lib/api';
import {
  APPLICATION_SOURCES,
  APPLICATION_STATUSES,
  type Application,
  type ApplicationPayload,
  type ApplicationStatus
} from '../../types';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';

interface ApplicationFormModalProps {
  isOpen: boolean;
  initialApplication: Application | null;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (payload: ApplicationPayload) => Promise<void>;
}

interface FormState {
  company: string;
  role: string;
  location: string;
  source: string;
  status: ApplicationStatus;
  appliedDate: string;
  followUpDate: string;
  jobLink: string;
  notes: string;
}

function toDateInputValue(iso: string | null): string {
  if (!iso) return '';
  return iso.slice(0, 10);
}

function getInitialState(app: Application | null): FormState {
  if (!app) {
    return {
      company: '',
      role: '',
      location: 'Remote',
      source: 'Company Site',
      status: 'Saved',
      appliedDate: '',
      followUpDate: '',
      jobLink: '',
      notes: ''
    };
  }
  return {
    company: app.company,
    role: app.role,
    location: app.location,
    source: app.source,
    status: app.status,
    appliedDate: toDateInputValue(app.appliedDate),
    followUpDate: toDateInputValue(app.followUpDate),
    jobLink: app.jobLink,
    notes: app.notes
  };
}

export function ApplicationFormModal({
  isOpen,
  initialApplication,
  isSubmitting,
  onClose,
  onSubmit
}: ApplicationFormModalProps) {
  const [form, setForm] = useState<FormState>(() => getInitialState(initialApplication));
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setForm(getInitialState(initialApplication));
      setFieldErrors({});
      setFormError(null);
    }
  }, [isOpen, initialApplication]);

  const handleStatusSelect = (nextStatus: ApplicationStatus) => {
    setForm((prev) => {
      const shouldStampToday =
        nextStatus === 'Applied' && !prev.appliedDate;
      return {
        ...prev,
        status: nextStatus,
        appliedDate: shouldStampToday ? new Date().toISOString().slice(0, 10) : prev.appliedDate
      };
    });
  };

  const validateClient = (): boolean => {
    const errors: Record<string, string> = {};
    if (!form.company.trim()) errors.company = 'Company name is required';
    if (!form.role.trim()) errors.role = 'Role title is required';
    if (form.jobLink.trim()) {
      try {
        const parsed = new URL(form.jobLink.trim());
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          errors.jobLink = 'Job link must start with http:// or https://';
        }
      } catch {
        errors.jobLink = 'Please enter a valid URL (e.g. https://company.com/jobs)';
      }
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!validateClient()) return;

    const payload: ApplicationPayload = {
      company: form.company.trim(),
      role: form.role.trim(),
      location: form.location.trim() || 'Remote',
      source: form.source.trim() || 'Company Site',
      status: form.status,
      appliedDate: form.appliedDate ? `${form.appliedDate}T00:00:00.000Z` : null,
      followUpDate: form.followUpDate ? `${form.followUpDate}T00:00:00.000Z` : null,
      jobLink: form.jobLink.trim(),
      notes: form.notes
    };

    try {
      await onSubmit(payload);
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (err.details.length > 0) {
          const mapped: Record<string, string> = {};
          for (const item of err.details) {
            if (item.field) mapped[item.field] = item.message;
          }
          setFieldErrors(mapped);
        }
        setFormError(err.message);
      } else {
        setFormError('Failed to save application. Please try again.');
      }
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialApplication ? `Edit ${initialApplication.company}` : 'New Job Application'}
      subtitle={
        initialApplication
          ? 'Update pipeline stage, follow-up dates, or interview prep notes.'
          : 'Track an internship or role in your ApplyTrack ledger.'
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        {formError && (
          <div
            role="alert"
            className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
          >
            {formError}
          </div>
        )}

        {/* Stage selector */}
        <div>
          <span className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
            Pipeline Stage
          </span>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {APPLICATION_STATUSES.map((status) => {
              const selected = form.status === status;
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => handleStatusSelect(status)}
                  aria-pressed={selected}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    selected
                      ? 'border-blue-600 bg-blue-600 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {status}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="app-company" className="block text-sm font-medium text-slate-700">
              Company <span className="text-rose-600">*</span>
            </label>
            <input
              id="app-company"
              type="text"
              required
              value={form.company}
              onChange={(e) => setForm((p) => ({ ...p, company: e.target.value }))}
              placeholder="e.g. Stripe"
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
            {fieldErrors.company && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.company}</p>
            )}
          </div>

          <div>
            <label htmlFor="app-role" className="block text-sm font-medium text-slate-700">
              Role <span className="text-rose-600">*</span>
            </label>
            <input
              id="app-role"
              type="text"
              required
              value={form.role}
              onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}
              placeholder="e.g. Software Engineering Intern"
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
            {fieldErrors.role && <p className="mt-1 text-xs text-rose-600">{fieldErrors.role}</p>}
          </div>

          <div>
            <label htmlFor="app-location" className="block text-sm font-medium text-slate-700">
              Location
            </label>
            <input
              id="app-location"
              type="text"
              value={form.location}
              onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
              placeholder="Remote, Bengaluru, Hybrid..."
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          <div>
            <label htmlFor="app-source" className="block text-sm font-medium text-slate-700">
              Source
            </label>
            <select
              id="app-source"
              value={
                APPLICATION_SOURCES.includes(form.source as (typeof APPLICATION_SOURCES)[number])
                  ? form.source
                  : 'Other'
              }
              onChange={(e) => setForm((p) => ({ ...p, source: e.target.value }))}
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 cursor-pointer"
            >
              {APPLICATION_SOURCES.map((src) => (
                <option key={src} value={src}>
                  {src}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="app-applied-date" className="block text-sm font-medium text-slate-700">
              Applied Date
            </label>
            <input
              id="app-applied-date"
              type="date"
              value={form.appliedDate}
              onChange={(e) => setForm((p) => ({ ...p, appliedDate: e.target.value }))}
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 font-mono text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          <div>
            <label htmlFor="app-followup-date" className="block text-sm font-medium text-slate-700">
              Follow-Up Date
            </label>
            <input
              id="app-followup-date"
              type="date"
              value={form.followUpDate}
              onChange={(e) => setForm((p) => ({ ...p, followUpDate: e.target.value }))}
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 font-mono text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
        </div>

        <div>
          <label htmlFor="app-job-link" className="block text-sm font-medium text-slate-700">
            Job Posting URL
          </label>
          <input
            id="app-job-link"
            type="url"
            value={form.jobLink}
            onChange={(e) => setForm((p) => ({ ...p, jobLink: e.target.value }))}
            placeholder="https://company.com/careers/intern"
            className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 font-mono text-xs text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
          {fieldErrors.jobLink && (
            <p className="mt-1 text-xs text-rose-600">{fieldErrors.jobLink}</p>
          )}
        </div>

        <div>
          <label htmlFor="app-notes" className="block text-sm font-medium text-slate-700">
            Notes &amp; Interview Prep
          </label>
          <textarea
            id="app-notes"
            rows={4}
            value={form.notes}
            onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
            placeholder="Referral contact, OA details, recruiter email, key requirements..."
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isSubmitting}>
            {initialApplication ? 'Save Changes' : 'Create Application'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
