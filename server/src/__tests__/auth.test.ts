import { describe, it, expect, beforeAll, afterEach, afterAll } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { createApp } from '../app.js';
import { User } from '../models/User.js';
import { connectTestDb, clearTestDb, closeTestDb, buildUserInput } from './helpers/testDb.js';

describe('Auth & Core Error Handling API', () => {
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

  describe('POST /api/auth/register', () => {
    it('registers a user, hashes the password, and returns a JWT without exposing passwordHash', async () => {
      const input = buildUserInput({
        name: 'Arya Candidate',
        email: 'Arya@Example.com',
        password: 'StrongPassword1!'
      });

      const res = await request(app).post('/api/auth/register').send(input);

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.token).toBeTypeOf('string');
      expect(res.body.data.user).toMatchObject({
        name: 'Arya Candidate',
        email: 'arya@example.com'
      });
      expect(res.body.data.user.passwordHash).toBeUndefined();
      expect(res.body.data.user.password).toBeUndefined();

      const saved = await User.findOne({ email: 'arya@example.com' }).select('+passwordHash');
      expect(saved).not.toBeNull();
      expect(saved!.passwordHash).not.toBe(input.password);
      expect(saved!.passwordHash.startsWith('$2')).toBe(true);
    });

    it('rejects duplicate email with 409 CONFLICT in consistent JSON format', async () => {
      const input = buildUserInput({ email: 'dup@example.com' });
      await request(app).post('/api/auth/register').send(input);

      const res = await request(app)
        .post('/api/auth/register')
        .send({ ...input, email: 'DUP@example.com' });

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('CONFLICT');
      expect(res.body.error.message).toBeTruthy();
    });

    it('rejects invalid input with 400 VALIDATION_ERROR and field details', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'A',
        email: 'not-an-email',
        password: '123'
      });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
      expect(Array.isArray(res.body.error.details)).toBe(true);
      expect(res.body.error.details.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe('POST /api/auth/login', () => {
    it('logs in an existing user with valid credentials', async () => {
      const input = buildUserInput({ email: 'login@example.com', password: 'ValidPass123!' });
      await request(app).post('/api/auth/register').send(input);

      const res = await request(app).post('/api/auth/login').send({
        email: 'LOGIN@example.com',
        password: 'ValidPass123!'
      });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.token).toBeTypeOf('string');
      expect(res.body.data.user.email).toBe('login@example.com');
      expect(res.body.data.user.passwordHash).toBeUndefined();
    });

    it('returns 401 UNAUTHORIZED for wrong password or unknown user', async () => {
      const input = buildUserInput({ email: 'wrongpass@example.com', password: 'ValidPass123!' });
      await request(app).post('/api/auth/register').send(input);

      const wrongPassRes = await request(app).post('/api/auth/login').send({
        email: 'wrongpass@example.com',
        password: 'WrongPassword!'
      });
      expect(wrongPassRes.status).toBe(401);
      expect(wrongPassRes.body.success).toBe(false);
      expect(wrongPassRes.body.error.code).toBe('UNAUTHORIZED');

      const unknownEmailRes = await request(app).post('/api/auth/login').send({
        email: 'nobody@example.com',
        password: 'ValidPass123!'
      });
      expect(unknownEmailRes.status).toBe(401);
      expect(unknownEmailRes.body.success).toBe(false);
      expect(unknownEmailRes.body.error.code).toBe('UNAUTHORIZED');
    });
  });

  describe('GET /api/auth/me (Protected Route)', () => {
    it('rejects requests without Bearer token or with invalid/expired token', async () => {
      const noTokenRes = await request(app).get('/api/auth/me');
      expect(noTokenRes.status).toBe(401);
      expect(noTokenRes.body.error.code).toBe('UNAUTHORIZED');

      const badTokenRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer not.a.valid.token');
      expect(badTokenRes.status).toBe(401);
      expect(badTokenRes.body.error.code).toBe('UNAUTHORIZED');

      const expiredToken = jwt.sign(
        { userId: '507f1f77bcf86cd799439011', email: 'expired@example.com' },
        process.env.JWT_SECRET || 'applytrack-dev-secret-change-in-production',
        { expiresIn: -10 }
      );
      const expiredRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${expiredToken}`);
      expect(expiredRes.status).toBe(401);
      expect(expiredRes.body.error.code).toBe('UNAUTHORIZED');
    });

    it('returns authenticated user profile for valid token', async () => {
      const input = buildUserInput({ name: 'Protected User', email: 'me@example.com' });
      const regRes = await request(app).post('/api/auth/register').send(input);
      const token = regRes.body.data.token as string;

      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user).toMatchObject({
        name: 'Protected User',
        email: 'me@example.com'
      });
    });
  });

  describe('Centralized Error Handler', () => {
    it('returns consistent 404 JSON error for unknown routes', async () => {
      const res = await request(app).get('/api/does-not-exist');
      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('NOT_FOUND');
    });

    it('returns consistent 400 JSON error for malformed JSON payloads', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .set('Content-Type', 'application/json')
        .send('{"email": "bad-json"');

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('INVALID_JSON');
    });
  });
});
