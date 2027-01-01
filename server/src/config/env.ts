import 'dotenv/config';
import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(4000),
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters'),
  CLIENT_URL: z.string().default('http://localhost:3000'),
  LISTING_MODERATION: z.enum(['true', 'false']).default('false'),
  CLOUDINARY_CLOUD_NAME: z.string().optional(),
  CLOUDINARY_API_KEY: z.string().optional(),
  CLOUDINARY_API_SECRET: z.string().optional(),
  RESEND_API_KEY: z.string().optional(),
  MAIL_FROM: z.string().optional(),
  // SMS through Beem, for phone codes
  BEEM_API_KEY: z.string().optional(),
  BEEM_SECRET_KEY: z.string().optional(),
  BEEM_SENDER_ID: z.string().optional(),
  // true = new accounts must confirm email/phone before posting or contacting anyone
  REQUIRE_VERIFICATION: z.enum(['true', 'false']).default('false'),
});

export const env = schema.parse(process.env);
export const isProd = env.NODE_ENV === 'production';
/** Websites allowed to call the API. CLIENT_URL may list several, separated by commas. */
export const allowedOrigins = env.CLIENT_URL.split(',').map((u) => u.trim().replace(/\/+$/, '')).filter(Boolean);
