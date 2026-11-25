import { z } from 'zod';

const bool = (fallback: 'true' | 'false') =>
  z
    .enum(['true', 'false'])
    .default(fallback)
    .transform((v) => v === 'true');

const csv = z.string().transform((s) =>
  s
    .split(',')
    .map((x) => x.trim().replace(/\/$/, ''))
    .filter(Boolean),
);

/** Accepts either a raw PEM (with real or "\n" newlines) or a single-line base64 of the PEM. */
export function decodePem(value: string): string {
  const trimmed = value.trim();
  if (trimmed.startsWith('-----BEGIN')) return trimmed.replace(/\\n/g, '\n');
  return Buffer.from(trimmed, 'base64').toString('utf8');
}

const pem = (label: string) =>
  z
    .string()
    .min(1, `${label} is required (run: npm run keys:generate)`)
    .transform(decodePem)
    .refine((v) => v.includes('-----BEGIN'), `${label} is not a valid PEM or base64 PEM`);

export const DbEnvSchema = z.object({
  DATABASE_URL: z.string().url(),
  DATABASE_SSL: z.enum(['disable', 'require', 'verify-full']).default('disable'),
});
export type DbEnv = z.infer<typeof DbEnvSchema>;

export const EnvSchema = DbEnvSchema.extend({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
  WEB_ORIGINS: csv.default(['http://localhost:5173']),

  REDIS_URL: z.string().url().optional(),

  JWT_PRIVATE_KEY: pem('JWT_PRIVATE_KEY'),
  JWT_PUBLIC_KEY: pem('JWT_PUBLIC_KEY'),
  JWT_ISSUER: z.string().default('wertbot-api'),
  JWT_AUDIENCE: z.string().default('wertbot'),
  JWT_ACCESS_TTL: z
    .string()
    .regex(/^\d+[smhd]$/, 'Use e.g. 15m, 1h')
    .default('15m'),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().min(1).max(90).default(30),

  THROTTLE_LIMIT: z.coerce.number().int().min(1).default(120),
  THROTTLE_TTL_SECONDS: z.coerce.number().int().min(1).default(60),

  GEMINI_API_KEY: z.string().optional(),
  GEMINI_MODEL: z.string().default('gemini-2.5-flash'),

  PLAID_CLIENT_ID: z.string().optional(),
  PLAID_SECRET: z.string().optional(),
  PLAID_ENV: z.enum(['sandbox', 'production']).default('sandbox'),

  SENTRY_DSN: z.string().url().optional(),
  RUN_MIGRATIONS_ON_START: bool('true'),
}).superRefine((env, ctx) => {
  if (env.NODE_ENV !== 'production') return;
  if (env.WEB_ORIGINS.some((o) => /localhost|127\.0\.0\.1/.test(o))) {
    ctx.addIssue({
      code: 'custom',
      path: ['WEB_ORIGINS'],
      message: 'localhost origins are not allowed in production',
    });
  }
  if (env.WEB_ORIGINS.some((o) => !o.startsWith('https://'))) {
    ctx.addIssue({ code: 'custom', path: ['WEB_ORIGINS'], message: 'production origins must be https://' });
  }
});

export type Env = z.infer<typeof EnvSchema>;

function format(error: z.ZodError): string {
  return error.issues.map((i) => `  • ${i.path.map(String).join('.') || '(root)'}: ${i.message}`).join('\n');
}

/** Parse and validate the environment. Throws a readable error listing every problem. */
export function loadEnv(raw: Record<string, unknown> = process.env): Env {
  // Treat empty strings as "not set" so optional values and defaults behave.
  const cleaned = Object.fromEntries(Object.entries(raw).filter(([, v]) => v !== ''));
  const result = EnvSchema.safeParse(cleaned);
  if (!result.success) {
    throw new Error(`Invalid environment configuration:\n${format(result.error)}`);
  }
  return result.data;
}

export function loadDbEnv(raw: Record<string, unknown> = process.env): DbEnv {
  const result = DbEnvSchema.safeParse(raw);
  if (!result.success) {
    throw new Error(`Invalid database configuration:\n${format(result.error)}`);
  }
  return result.data;
}
