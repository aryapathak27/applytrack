import { z } from 'zod';
import { APPLICATION_STATUSES } from '../models/Application.js';

const optionalDateSchema = z
  .union([z.string(), z.date(), z.null(), z.undefined()])
  .transform((val, ctx): Date | null | undefined => {
    if (val === undefined) return undefined;
    if (val === null || val === '') return null;
    if (val instanceof Date) {
      if (Number.isNaN(val.getTime())) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Invalid date value' });
        return z.NEVER;
      }
      return val;
    }
    const parsed = new Date(val);
    if (Number.isNaN(parsed.getTime())) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Invalid date format' });
      return z.NEVER;
    }
    return parsed;
  });

const safeJobLinkSchema = z
  .union([z.string(), z.null(), z.undefined()])
  .transform((val, ctx): string | undefined => {
    if (val === undefined) return undefined;
    if (val === null) return '';
    const trimmed = val.trim();
    if (!trimmed) return '';
    if (trimmed.length > 1000) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Job link cannot exceed 1000 characters'
      });
      return z.NEVER;
    }
    try {
      const url = new URL(trimmed);
      if (url.protocol !== 'http:' && url.protocol !== 'https:') {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Job link must start with http:// or https://'
        });
        return z.NEVER;
      }
      return trimmed;
    } catch {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Job link must be a valid URL (e.g. https://company.com/careers)'
      });
      return z.NEVER;
    }
  });

const baseApplicationSchema = z.object({
  company: z
    .string({ required_error: 'Company name is required' })
    .trim()
    .min(1, 'Company name is required')
    .max(120, 'Company name cannot exceed 120 characters'),
  role: z
    .string({ required_error: 'Role title is required' })
    .trim()
    .min(1, 'Role title is required')
    .max(120, 'Role title cannot exceed 120 characters'),
  location: z
    .string()
    .trim()
    .max(120, 'Location cannot exceed 120 characters')
    .optional(),
  source: z
    .string()
    .trim()
    .max(80, 'Source cannot exceed 80 characters')
    .optional(),
  status: z.enum(APPLICATION_STATUSES).optional(),
  appliedDate: optionalDateSchema,
  followUpDate: optionalDateSchema,
  notes: z
    .string()
    .max(5000, 'Notes cannot exceed 5000 characters')
    .optional(),
  jobLink: safeJobLinkSchema
});

export const createApplicationSchema = baseApplicationSchema.extend({
  location: baseApplicationSchema.shape.location.default('Remote').transform((v) => v || 'Remote'),
  source: baseApplicationSchema.shape.source
    .default('Company Site')
    .transform((v) => v || 'Company Site'),
  status: baseApplicationSchema.shape.status.default('Saved'),
  notes: baseApplicationSchema.shape.notes.default(''),
  jobLink: safeJobLinkSchema.transform((v) => v ?? '')
});

export const updateApplicationSchema = baseApplicationSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided to update'
  });

export const applicationIdParamSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid application ID format')
});

export const SORTABLE_APPLICATION_FIELDS = [
  'updatedAt',
  'createdAt',
  'appliedDate',
  'followUpDate',
  'company',
  'status'
] as const;

export const listApplicationsQuerySchema = z.object({
  search: z.string().trim().max(100, 'Search query too long').optional().default(''),
  status: z
    .union([z.literal('All'), z.enum(APPLICATION_STATUSES)])
    .optional()
    .default('All'),
  dueOnly: z
    .enum(['true', 'false'])
    .optional()
    .default('false')
    .transform((v) => v === 'true'),
  sortBy: z.enum(SORTABLE_APPLICATION_FIELDS).optional().default('updatedAt'),
  sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
  page: z.coerce.number().int().min(1, 'Page must be at least 1').optional().default(1),
  limit: z.coerce
    .number()
    .int()
    .min(1, 'Limit must be at least 1')
    .max(100, 'Limit cannot exceed 100')
    .optional()
    .default(10)
});

export const remindersQuerySchema = z.object({
  days: z.coerce
    .number()
    .int()
    .min(1, 'Days window must be at least 1')
    .max(90, 'Days window cannot exceed 90')
    .optional()
    .default(7)
});

export const exportApplicationsQuerySchema = listApplicationsQuerySchema.pick({
  search: true,
  status: true,
  dueOnly: true,
  sortBy: true,
  sortOrder: true
});

export type CreateApplicationInput = z.infer<typeof createApplicationSchema>;
export type UpdateApplicationInput = z.infer<typeof updateApplicationSchema>;
export type ListApplicationsQuery = z.infer<typeof listApplicationsQuerySchema>;
export type RemindersQuery = z.infer<typeof remindersQuerySchema>;
export type ExportApplicationsQuery = z.infer<typeof exportApplicationsQuerySchema>;
