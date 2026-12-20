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

describe('Applications CRUD, Querying & Ownership API', () => {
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

  it('rejects unauthenticated access to applications routes with 401', async () => {
    const res = await request(app).get('/api/applications');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  describe('CRUD & Validation', () => {
    it('creates, retrieves, updates, and deletes an application for the authenticated user', async () => {
      const { token } = await registerTestUser(app);

      const createRes = await request(app)
        .post('/api/applications')
        .set('Authorization', `Bearer ${token}`)
        .send(buildApplicationInput());

      expect(createRes.status).toBe(201);
      expect(createRes.body.success).toBe(true);
      const created = createRes.body.data.application;
      expect(created.company).toBe('Stripe');
      expect(created.status).toBe('Applied');

      const getRes = await request(app)
        .get(`/api/applications/${created.id}`)
        .set('Authorization', `Bearer ${token}`);
      expect(getRes.status).toBe(200);
      expect(getRes.body.data.application.role).toBe('Software Engineer Intern');

      const patchRes = await request(app)
        .patch(`/api/applications/${created.id}`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          status: 'Interview',
          followUpDate: null,
          notes: 'Technical screen scheduled for Monday.'
        });
      expect(patchRes.status).toBe(200);
      expect(patchRes.body.data.application.status).toBe('Interview');
      expect(patchRes.body.data.application.followUpDate).toBeNull();
      expect(patchRes.body.data.application.notes).toBe('Technical screen scheduled for Monday.');

      const delRes = await request(app)
        .delete(`/api/applications/${created.id}`)
        .set('Authorization', `Bearer ${token}`);
      expect(delRes.status).toBe(200);

      const afterDelRes = await request(app)
        .get(`/api/applications/${created.id}`)
        .set('Authorization', `Bearer ${token}`);
      expect(afterDelRes.status).toBe(404);
    });

    it('validates fields and rejects unsafe jobLink protocols and invalid ObjectIds', async () => {
      const { token } = await registerTestUser(app);

      const badPayload = await request(app)
        .post('/api/applications')
        .set('Authorization', `Bearer ${token}`)
        .send({
          company: '',
          role: 'Intern',
          status: 'Hired',
          jobLink: 'javascript:alert(1)'
        });

      expect(badPayload.status).toBe(400);
      expect(badPayload.body.error.code).toBe('VALIDATION_ERROR');
      expect(badPayload.body.error.details.length).toBeGreaterThanOrEqual(2);

      const badIdRes = await request(app)
        .get('/api/applications/not-a-mongo-id')
        .set('Authorization', `Bearer ${token}`);
      expect(badIdRes.status).toBe(400);
      expect(badIdRes.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('isolates applications strictly per user (prevents IDOR)', async () => {
      const userA = await registerTestUser(app, { email: 'usera@example.com' });
      const userB = await registerTestUser(app, { email: 'userb@example.com' });

      const created = await request(app)
        .post('/api/applications')
        .set('Authorization', `Bearer ${userA.token}`)
        .send(buildApplicationInput({ company: 'Linear' }));
      const appId = created.body.data.application.id as string;

      const listB = await request(app)
        .get('/api/applications')
        .set('Authorization', `Bearer ${userB.token}`);
      expect(listB.status).toBe(200);
      expect(listB.body.data.items).toHaveLength(0);

      const readB = await request(app)
        .get(`/api/applications/${appId}`)
        .set('Authorization', `Bearer ${userB.token}`);
      expect(readB.status).toBe(404);

      const patchB = await request(app)
        .patch(`/api/applications/${appId}`)
        .set('Authorization', `Bearer ${userB.token}`)
        .send({ status: 'Offer' });
      expect(patchB.status).toBe(404);

      const deleteB = await request(app)
        .delete(`/api/applications/${appId}`)
        .set('Authorization', `Bearer ${userB.token}`);
      expect(deleteB.status).toBe(404);
    });
  });

  describe('Search, Status Filter, Sorting & Pagination', () => {
    it('supports regex-safe search, status filter, allowlisted sorting, and pagination', async () => {
      const { token } = await registerTestUser(app);

      const seeds = [
        buildApplicationInput({
          company: 'Anthropic',
          role: 'Research Intern (C++)',
          status: 'Interview',
          appliedDate: '2026-12-01T00:00:00.000Z'
        }),
        buildApplicationInput({
          company: 'Vercel',
          role: 'Frontend Intern',
          status: 'Applied',
          appliedDate: '2026-12-05T00:00:00.000Z'
        }),
        buildApplicationInput({
          company: 'Linear',
          role: 'Product Engineer Intern',
          status: 'Applied',
          appliedDate: '2026-12-08T00:00:00.000Z'
        }),
        buildApplicationInput({
          company: 'Figma',
          role: 'Systems Intern',
          status: 'Saved',
          appliedDate: null
        }),
        buildApplicationInput({
          company: 'Datadog',
          role: 'Backend Intern',
          status: 'Applied',
          appliedDate: '2026-12-03T00:00:00.000Z'
        })
      ];

      for (const item of seeds) {
        await request(app)
          .post('/api/applications')
          .set('Authorization', `Bearer ${token}`)
          .send(item);
      }

      // Regex special characters in search must not fail
      const regexSearch = await request(app)
        .get('/api/applications')
        .query({ search: '(C++)' })
        .set('Authorization', `Bearer ${token}`);
      expect(regexSearch.status).toBe(200);
      expect(regexSearch.body.data.items).toHaveLength(1);
      expect(regexSearch.body.data.items[0].company).toBe('Anthropic');

      // Filter by status=Applied + sort by company asc + paginate page=2 limit=2
      const filteredPage2 = await request(app)
        .get('/api/applications')
        .query({ status: 'Applied', sortBy: 'company', sortOrder: 'asc', page: 2, limit: 2 })
        .set('Authorization', `Bearer ${token}`);

      expect(filteredPage2.status).toBe(200);
      expect(filteredPage2.body.data.items).toHaveLength(1);
      expect(filteredPage2.body.data.items[0].company).toBe('Vercel');
      expect(filteredPage2.body.data.pagination).toEqual({
        page: 2,
        limit: 2,
        total: 3,
        totalPages: 2,
        hasNextPage: false,
        hasPrevPage: true
      });

      // Reject unknown sort field
      const badSort = await request(app)
        .get('/api/applications')
        .query({ sortBy: 'passwordHash' })
        .set('Authorization', `Bearer ${token}`);
      expect(badSort.status).toBe(400);
      expect(badSort.body.error.code).toBe('VALIDATION_ERROR');
    });
  });
});
