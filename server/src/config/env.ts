import 'dotenv/config'
import { z } from 'zod'

function parseAllowedOrigins(raw: string): string[] {
  return raw
    .split(',')
    .map((item) => item.trim().replace(/\/+$/, ''))
    .filter(Boolean)
}

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  CLIENT_URL: z
    .string()
    .default('http://localhost:5173')
    .refine(
      (val) => {
        const origins = parseAllowedOrigins(val)
        return origins.length > 0 && origins.every((o) => z.string().url().safeParse(o).success)
      },
      { message: 'CLIENT_URL must contain one or more valid comma-separated URLs' }
    ),
  SUPABASE_URL: z.string().url('SUPABASE_URL must be a valid URL'),
  SUPABASE_ANON_KEY: z.string().min(1, 'SUPABASE_ANON_KEY is required'),
  LINKEDIN_CLIENT_ID: z.string().optional().default(''),
  LINKEDIN_CLIENT_SECRET: z.string().optional().default(''),
  LINKEDIN_REDIRECT_URI: z.string().optional().default(''),
  GEMINI_API_KEY: z.string().optional().default(''),
  GEMINI_MODEL: z.string().optional().default('gemini-helium'),
  AI_REQUEST_TIMEOUT_MS: z.coerce.number().int().positive().default(30000),
  AI_MAX_INPUT_CHARS: z.coerce.number().int().positive().default(32000),
  PUBLIC_JOB_FEED_URL: z
    .string()
    .optional()
    .default('')
    .refine((val) => !val.trim() || z.string().url().safeParse(val.trim()).success, {
      message: 'PUBLIC_JOB_FEED_URL must be a valid URL when provided',
    }),
  PUBLIC_JOB_FEED_TIMEOUT_MS: z.coerce.number().int().positive().default(10000),
})

const parsed = envSchema.safeParse(process.env)

if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors)
  throw new Error('Failed to validate server environment variables.')
}

export const env = {
  ...parsed.data,
  ALLOWED_ORIGINS: parseAllowedOrigins(parsed.data.CLIENT_URL),
}
