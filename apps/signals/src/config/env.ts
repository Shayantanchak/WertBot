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

export function decodePem(value: string): string {
  const trimmed = value.trim();
  if (trimmed.startsWith('-----BEGIN')) return trimmed.replace(/\\n/g, '\n');
  return Buffer.from(trimmed, 'base64').toString('utf8');
}

export const EnvSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(3001),
    LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
    WEB_ORIGINS: csv.default(['http://localhost:5173']),

    JWT_PUBLIC_KEY: z
      .string()
      .min(1, 'JWT_PUBLIC_KEY is required (run: npm run keys:generate)')
      .transform(decodePem)
      .refine((v) => v.includes('-----BEGIN'), 'JWT_PUBLIC_KEY is not a valid PEM or base64 PEM'),
    JWT_ISSUER: z.string().default('wertbot-api'),
    JWT_AUDIENCE: z.string().default('wertbot'),

    ALLOW_ANONYMOUS_DEMO: bool('true'),
    DEMO_FEED: bool('false'),
    DEMO_SYMBOLS: csv.default(['RELIANCE.NS', 'TCS.NS', 'HDFCBANK.NS', 'INFY.NS', 'NIFTY50']),

    MARKET_DATA_PROVIDER: z.string().optional(),
    MARKET_DATA_API_KEY: z.string().optional(),
    REDIS_URL: z.string().url().optional(),
    SENTRY_DSN: z.string().url().optional(),
  })
  .superRefine((env, ctx) => {
    if (env.NODE_ENV === 'production' && env.WEB_ORIGINS.some((o) => !o.startsWith('https://'))) {
      ctx.addIssue({ code: 'custom', path: ['WEB_ORIGINS'], message: 'production origins must be https://' });
    }
  });

export type Env = z.infer<typeof EnvSchema>;

export function loadEnv(raw: Record<string, unknown> = process.env): Env {
  const cleaned = Object.fromEntries(Object.entries(raw).filter(([, v]) => v !== ''));
  const result = EnvSchema.safeParse(cleaned);
  if (!result.success) {
    const lines = result.error.issues.map((i) => `  • ${i.path.map(String).join('.')}: ${i.message}`);
    throw new Error(`Invalid environment configuration:\n${lines.join('\n')}`);
  }
  return result.data;
}
