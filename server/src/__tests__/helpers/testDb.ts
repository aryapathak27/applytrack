import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import type { Express } from 'express';

let mongoServer: MongoMemoryServer | null = null;

export async function connectTestDb(): Promise<void> {
  if (!mongoServer) {
    mongoServer = await MongoMemoryServer.create();
  }
  const uri = mongoServer.getUri();
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(uri);
  }
}

export async function clearTestDb(): Promise<void> {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    const collection = collections[key];
    if (collection) {
      await collection.deleteMany({});
    }
  }
}

export async function closeTestDb(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
  if (mongoServer) {
    await mongoServer.stop();
    mongoServer = null;
  }
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}

export function buildUserInput(overrides: Partial<RegisterPayload> = {}): RegisterPayload {
  return {
    name: 'Arya Pathak',
    email: `arya.${Math.random().toString(36).slice(2, 8)}@example.com`,
    password: 'Password123!',
    ...overrides
  };
}

export interface ApplicationPayload {
  company: string;
  role: string;
  location?: string;
  source?: string;
  status?: 'Saved' | 'Applied' | 'Interview' | 'Offer' | 'Rejected';
  appliedDate?: string | null;
  followUpDate?: string | null;
  notes?: string;
  jobLink?: string;
}

export function buildApplicationInput(
  overrides: Partial<ApplicationPayload> = {}
): ApplicationPayload {
  return {
    company: 'Stripe',
    role: 'Software Engineer Intern',
    location: 'Bengaluru / Hybrid',
    source: 'LinkedIn',
    status: 'Applied',
    appliedDate: '2026-12-10T00:00:00.000Z',
    followUpDate: '2026-12-22T00:00:00.000Z',
    notes: 'Submitted referral + tailored resume.',
    jobLink: 'https://stripe.com/jobs/university',
    ...overrides
  };
}

export async function registerTestUser(
  app: Express,
  overrides: Partial<RegisterPayload> = {}
): Promise<{ token: string; user: { id: string; name: string; email: string } }> {
  const payload = buildUserInput(overrides);
  const res = await request(app).post('/api/auth/register').send(payload);
  if (res.status !== 201) {
    throw new Error(`Failed to register test user: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return res.body.data;
}
