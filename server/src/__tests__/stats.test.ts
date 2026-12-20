import { describe, it, expect, beforeAll, afterEach, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import {
  connectTestDb,
  clearTestDb,
  closeTestDb,
  buildApplicationInput,
  registerTestUser
} from './helpers/testDb.js';

describe('Dashboard Stats Aggregation API', () => {
  const app = createApp();

  beforeAll(async () => {
    await connectTestDb();
  });

  afterEach(async () => {
    await clearTestDb();
  });

  afterAll(async () => {
    await closeTestDb();
  });

  it('returns zeroed status counts and empty monthly series for a new user', async () => {
    const { token } = await registerTestUser(app);

    const res = await request(app)
      .get('/api/applications/stats')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.statusCounts).toEqual({
      Saved: 0,
      Applied: 0,
      Interview: 0,
      Offer: 0,
      Rejected: 0
    });
    expect(res.body.data.monthlyApplications).toEqual([]);
    expect(res.body.data.summary).toMatchObject({
      total: 0,
      activePipeline: 0,
      responseRate: 0,
      offerRate: 0
    });
  });

  it('computes accurate status counts and monthly counts scoped strictly to the user via MongoDB aggregation', async () => {
    const userA = await registerTestUser(app, { email: 'stats-a@example.com' });
    const userB = await registerTestUser(app, { email: 'stats-b@example.com' });

    const userAEntries = [
      buildApplicationInput({
        company: 'Google',
        status: 'Applied',
        appliedDate: '2026-10-12T00:00:00.000Z'
      }),
      buildApplicationInput({
        company: 'Meta',
        status: 'Rejected',
        appliedDate: '2026-10-25T00:00:00.000Z'
      }),
      buildApplicationInput({
        company: 'Stripe',
        status: 'Interview',
        appliedDate: '2026-11-08T00:00:00.000Z'
      }),
      buildApplicationInput({
        company: 'Linear',
        status: 'Offer',
        appliedDate: '2026-12-02T00:00:00.000Z'
      }),
      buildApplicationInput({
        company: 'Figma',
        status: 'Saved',
        appliedDate: null
      })
    ];

    for (const item of userAEntries) {
      await request(app)
        .post('/api/applications')
        .set('Authorization', `Bearer ${userA.token}`)
        .send(item);
    }

    // Noise for User B that must not affect User A stats
    await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${userB.token}`)
      .send(
        buildApplicationInput({
          company: 'Netflix',
          status: 'Offer',
          appliedDate: '2026-10-01T00:00:00.000Z'
        })
      );

    const res = await request(app)
      .get('/api/applications/stats')
      .set('Authorization', `Bearer ${userA.token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.statusCounts).toEqual({
      Saved: 1,
      Applied: 1,
      Interview: 1,
      Offer: 1,
      Rejected: 1
    });

    expect(res.body.data.summary).toMatchObject({
      total: 5,
      activePipeline: 2, // Applied + Interview
      responseRate: 75, // (Interview + Offer + Rejected = 3) / (Applied + Interview + Offer + Rejected = 4) => 75%
      offerRate: 25 // 1 / 4 submitted => 25%
    });

    const monthly = res.body.data.monthlyApplications as Array<{ month: string; count: number }>;
    const oct = monthly.find((m) => m.month === '2026-10');
    const nov = monthly.find((m) => m.month === '2026-11');
    const dec = monthly.find((m) => m.month === '2026-12');

    expect(oct?.count).toBe(2);
    expect(nov?.count).toBe(1);
    // Saved entry with appliedDate=null falls back to createdAt (Dec 2026) + Linear in Dec 2026 = 2
    expect(dec?.count).toBe(2);
    // Sorted ascending chronologically
    expect(monthly.map((m) => m.month)).toEqual(['2026-10', '2026-11', '2026-12']);
  });
});
