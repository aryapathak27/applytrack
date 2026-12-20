import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

function createRateLimitHandler(message: string) {
  return (_req: unknown, res: { status: (code: number) => { json: (body: unknown) => void } }) => {
    res.status(429).json({
      success: false,
      error: {
        code: 'RATE_LIMITED',
        message
      }
    });
  };
}

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => env.NODE_ENV === 'test',
  handler: createRateLimitHandler('Too many authentication attempts. Please wait 15 minutes and try again.')
});

export const apiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => env.NODE_ENV === 'test',
  handler: createRateLimitHandler('Too many requests. Please try again shortly.')
});
