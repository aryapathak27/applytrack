import type { ApplicationDTO } from '../models/Application.js';

const CSV_FORMULA_PREFIX = /^[=+\-@\t\r]/;

export function escapeCsvCell(rawValue: string | null | undefined): string {
  const str = rawValue ?? '';
  const neutralized = CSV_FORMULA_PREFIX.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}

function formatDateOnly(iso: string | null): string {
  if (!iso) return '';
  return iso.slice(0, 10);
}

const CSV_HEADERS = [
  'Company',
  'Role',
  'Location',
  'Source',
  'Status',
  'Applied Date',
  'Follow-Up Date',
  'Job Link',
  'Notes',
  'Updated At'
] as const;

export function serializeApplicationsToCsv(applications: ApplicationDTO[]): string {
  const headerLine = CSV_HEADERS.map((h) => escapeCsvCell(h)).join(',');
  const rows = applications.map((app) =>
    [
      app.company,
      app.role,
      app.location,
      app.source,
      app.status,
      formatDateOnly(app.appliedDate),
      formatDateOnly(app.followUpDate),
      app.jobLink,
      app.notes,
      formatDateOnly(app.updatedAt)
    ]
      .map((cell) => escapeCsvCell(cell))
      .join(',')
  );

  return [headerLine, ...rows].join('\r\n');
}
