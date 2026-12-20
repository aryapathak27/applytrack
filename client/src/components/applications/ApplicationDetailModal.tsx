import { Calendar, Edit3, ExternalLink, MapPin, Tag } from 'lucide-react';
import type { Application } from '../../types';
import { FollowUpBadge, StatusBadge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';

export function ApplicationDetailModal({
  application,
  onClose,
  onEdit
}: {
  application: Application | null;
  onClose: () => void;
  onEdit: (app: Application) => void;
}) {
  if (!application) return null;

  const formatDate = (iso: string | null) =>
    iso
      ? new Date(iso).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
          timeZone: 'UTC'
        })
      : 'Not set';

  return (
    <Modal
      isOpen={Boolean(application)}
      onClose={onClose}
      title={application.company}
      subtitle={application.role}
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
          <StatusBadge status={application.status} />
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              {application.location}
            </span>
            <span className="inline-flex items-center gap-1">
              <Tag className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              {application.source}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-lg border border-slate-200 p-3.5">
            <span className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" /> Applied Date
            </span>
            <p className="mt-1 font-mono text-sm font-medium text-slate-900">
              {formatDate(application.appliedDate)}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 p-3.5">
            <span className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" /> Follow-Up Target
            </span>
            <div className="mt-1">
              <FollowUpBadge
                followUpDate={application.followUpDate}
                status={application.status}
              />
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Notes &amp; Context
          </h3>
          <div className="mt-2 min-h-[90px] whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 text-sm leading-relaxed text-slate-700">
            {application.notes ? application.notes : 'No notes recorded yet.'}
          </div>
        </div>

        {application.jobLink && (
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Job Posting
            </h3>
            <a
              href={application.jobLink}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1.5 inline-flex items-center gap-1.5 break-all font-mono text-xs text-blue-600 hover:underline"
            >
              <span>{application.jobLink}</span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </a>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          <Button
            leftIcon={<Edit3 className="h-4 w-4" />}
            onClick={() => {
              onClose();
              onEdit(application);
            }}
          >
            Edit Application
          </Button>
        </div>
      </div>
    </Modal>
  );
}
