import { z } from 'zod';

const EnvSchema = z.object({
  VITE_API_URL: z.string().url().default('http://localhost:3000'),
  VITE_SIGNALS_URL: z.string().url().default('http://localhost:3001'),
  VITE_ENABLE_DEMO: z
    .enum(['true', 'false'])
    .default('true')
    .transform((v) => v === 'true'),
});

const parsed = EnvSchema.safeParse(import.meta.env);
if (!parsed.success) {
  // Fail loudly at startup instead of making mystery requests to "undefined/v1".
  throw new Error(`Invalid web env: ${parsed.error.issues.map((i) => i.path.join('.')).join(', ')}`);
}

export const env = {
  apiUrl: parsed.data.VITE_API_URL.replace(/\/$/, ''),
  signalsUrl: parsed.data.VITE_SIGNALS_URL.replace(/\/$/, ''),
  enableDemo: parsed.data.VITE_ENABLE_DEMO,
};
