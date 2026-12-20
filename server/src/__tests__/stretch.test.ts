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

function daysFromNowIso(offsetDays: number): string {
  const date = new Date();
  date.setUTCHours(12, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() + offsetDays);
  return date.toISOString();
}

describe('Stretch APIs: Follow-up Reminders & CSV Export', () => {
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

  describe('GET /api/applications/reminders', () => {
    it('returns overdue and upcoming active follow-ups while excluding Offer/Rejected and far-future items', async () => {
      const { token } = await registerTestUser(app);

      const seeds = [
        buildApplicationInput({
          company: 'OverdueCorp',
          status: 'Applied',
          followUpDate: daysFromNowIso(-3)
        }),
        buildApplicationInput({
          company: 'DueSoonCorp',
          status: 'Interview',
          followUpDate: daysFromNowIso(2)
        }),
        buildApplicationInput({
          company: 'FarFutureCorp',
          status: 'Applied',
          followUpDate: daysFromNowIso(20)
        }),
        buildApplicationInput({
          company: 'OfferDoneCorp',
          status: 'Offer',
          followUpDate: daysFromNowIso(-1)
        }),
        buildApplicationInput({
          company: 'RejectedDoneCorp',
          status: 'Rejected',
          followUpDate: daysFromNowIso(1)
        }),
        buildApplicationInput({
          company: 'NoFollowUpCorp',
          status: 'Saved',
          followUpDate: null
        })
      ];

      for (const item of seeds) {
        await request(app)
          .post('/api/applications')
          .set('Authorization', `Bearer ${token}`)
          .send(item);
      }

      const res = await request(app)
        .get('/api/applications/reminders')
        .query({ days: 7 })
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.counts).toEqual({
        overdue: 1,
        upcoming: 1,
        total: 2
      });
      expect(res.body.data.overdue.map((a: { company: string }) => a.company)).toEqual(['OverdueCorp']);
      expect(res.body.data.upcoming.map((a: { company: string }) => a.company)).toEqual(['DueSoonCorp']);
    });
  });

  describe('GET /api/applications/export', () => {
    it('exports RFC-4180 CSV with formula-injection protection and supports status/search filtering', async () => {
      const { token } = await registerTestUser(app);

      await request(app)
        .post('/api/applications')
        .set('Authorization', `Bearer ${token}`)
        .send(
          buildApplicationInput({
            company: 'Acme, Inc.',
            role: 'Intern "Platform"',
            status: 'Interview',
            notes: '=CMD("calc")\nLine two'
          })
        );

      await request(app)
        .post('/api/applications')
        .set('Authorization', `Bearer ${token}`)
        .send(
          buildApplicationInput({
            company: 'Beta Labs',
            role: 'Backend Intern',
            status: 'Saved',
            appliedDate: null
          })
        );

      const allRes = await request(app)
        .get('/api/applications/export')
        .set('Authorization', `Bearer ${token}`);

      expect(allRes.status).toBe(200);
      expect(allRes.headers['content-type']).toContain('text/csv');
      expect(allRes.headers['content-disposition']).toContain('attachment; filename="applytrack-applications-');

      expect(allRes.text).toContain('Company,Role,Location,Source,Status,Applied Date,Follow-Up Date,Job Link,Notes,Updated At');
      expect(allRes.text).toContain('"Acme, Inc."');
      expect(allRes.text).toContain('"Intern ""Platform"""');
      expect(allRes.text).toContain('"\'=CMD(""calc"")\nLine two"');
      expect(allRes.text).toContain('Beta Labs');

      const filteredRes = await request(app)
        .get('/api/applications/export')
        .query({ status: 'Interview' })
        .set('Authorization', `Bearer ${token}`);

      expect(filteredRes.status).toBe(200);
      expect(filteredRes.text).toContain('Acme, Inc.');
      expect(filteredRes.text).not.toContain('Beta Labs');
    });
  });
});
