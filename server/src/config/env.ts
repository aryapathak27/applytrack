import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5001),
  MONGODB_URI: z.string().optional().default(''),
  USE_IN_MEMORY_DB: z
    .enum(['true', 'false'])
    .optional()
    .default('false')
    .transform((v) => v === 'true'),
  JWT_SECRET: z.string().optional().default('applytrack-dev-secret-change-in-production'),
  JWT_EXPIRES_IN: z.string().optional().default('7d'),
  CORS_ORIGIN: z.string().optional().default('http://localhost:5173'),
  SEED_DEMO_DATA: z
    .enum(['true', 'false'])
    .optional()
    .default('true')
    .transform((v) => v === 'true')
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

if (parsed.data.NODE_ENV === 'production') {
  if (
    !process.env.JWT_SECRET ||
    parsed.data.JWT_SECRET === 'applytrack-dev-secret-change-in-production' ||
    parsed.data.JWT_SECRET.length < 16
  ) {
    throw new Error('JWT_SECRET must be set to a strong secret (min 16 chars) in production.');
  }
}

export const env = parsed.data;
