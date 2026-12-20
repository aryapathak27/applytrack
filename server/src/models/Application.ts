import mongoose, { Schema, type Document, type Model } from 'mongoose';

export const APPLICATION_STATUSES = [
  'Saved',
  'Applied',
  'Interview',
  'Offer',
  'Rejected'
] as const;

export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export interface IApplication extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  company: string;
  role: string;
  location: string;
  source: string;
  status: ApplicationStatus;
  appliedDate: Date | null;
  followUpDate: Date | null;
  notes: string;
  jobLink: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ApplicationDTO {
  id: string;
  company: string;
  role: string;
  location: string;
  source: string;
  status: ApplicationStatus;
  appliedDate: string | null;
  followUpDate: string | null;
  notes: string;
  jobLink: string;
  createdAt: string;
  updatedAt: string;
}

const applicationSchema = new Schema<IApplication>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    company: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
      maxlength: [120, 'Company name cannot exceed 120 characters']
    },
    role: {
      type: String,
      required: [true, 'Role title is required'],
      trim: true,
      maxlength: [120, 'Role title cannot exceed 120 characters']
    },
    location: {
      type: String,
      trim: true,
      default: 'Remote',
      maxlength: [120, 'Location cannot exceed 120 characters']
    },
    source: {
      type: String,
      trim: true,
      default: 'Company Site',
      maxlength: [80, 'Source cannot exceed 80 characters']
    },
    status: {
      type: String,
      enum: APPLICATION_STATUSES,
      default: 'Saved'
    },
    appliedDate: {
      type: Date,
      default: null
    },
    followUpDate: {
      type: Date,
      default: null
    },
    notes: {
      type: String,
      default: '',
      maxlength: [5000, 'Notes cannot exceed 5000 characters']
    },
    jobLink: {
      type: String,
      trim: true,
      default: '',
      maxlength: [1000, 'Job link cannot exceed 1000 characters']
    }
  },
  {
    timestamps: true
  }
);

applicationSchema.index({ userId: 1, status: 1, updatedAt: -1 });
applicationSchema.index({ userId: 1, appliedDate: -1 });
applicationSchema.index({ userId: 1, followUpDate: 1 });

type LeanOrHydratedApplication = {
  _id: mongoose.Types.ObjectId;
  company: string;
  role: string;
  location?: string;
  source?: string;
  status: ApplicationStatus;
  appliedDate?: Date | null;
  followUpDate?: Date | null;
  notes?: string;
  jobLink?: string;
  createdAt: Date;
  updatedAt: Date;
};

export function toApplicationDTO(doc: LeanOrHydratedApplication): ApplicationDTO {
  return {
    id: doc._id.toString(),
    company: doc.company,
    role: doc.role,
    location: doc.location ?? 'Remote',
    source: doc.source ?? 'Company Site',
    status: doc.status,
    appliedDate: doc.appliedDate ? doc.appliedDate.toISOString() : null,
    followUpDate: doc.followUpDate ? doc.followUpDate.toISOString() : null,
    notes: doc.notes ?? '',
    jobLink: doc.jobLink ?? '',
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString()
  };
}

export const Application: Model<IApplication> =
  mongoose.models.Application ??
  mongoose.model<IApplication>('Application', applicationSchema);
