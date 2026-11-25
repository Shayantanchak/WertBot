import { z } from 'zod';
import { IsoDateTimeSchema } from './common';

export const SignalDirectionSchema = z.enum(['long', 'short', 'flat']);
export type SignalDirection = z.infer<typeof SignalDirectionSchema>;

export const TimeframeSchema = z.enum(['5m', '15m', '1h', '4h', '1d']);
export type Timeframe = z.infer<typeof TimeframeSchema>;

export const SymbolSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9.:_-]{1,24}$/, 'Invalid symbol');

/** Why a signal fired — shown to users so they can judge it, not just follow it. */
export const SignalExplanationSchema = z.object({
  indicators: z
    .array(
      z.object({
        name: z.string(), // e.g. "RSI(14)"
        value: z.number(),
        note: z.string(), // e.g. "Below 30: oversold"
      }),
    )
    .max(12),
  backtest: z.object({
    winRate: z.number().min(0).max(1),
    sharpe: z.number(),
    trades: z.number().int().nonnegative(),
    period: z.string(), // e.g. "2023-01-01 → 2026-09-30, walk-forward"
    beatsBaseline: z.boolean(),
  }),
});
export type SignalExplanation = z.infer<typeof SignalExplanationSchema>;

export const SignalSchema = z.object({
  id: z.string().min(1),
  symbol: SymbolSchema,
  timeframe: TimeframeSchema,
  direction: SignalDirectionSchema,
  confidence: z.number().min(0).max(1),
  price: z.number().positive(),
  generatedAt: IsoDateTimeSchema,
  /** "demo" signals are synthetic and must be labelled as such in the UI. */
  source: z.enum(['live', 'demo']),
  explanation: SignalExplanationSchema,
});
export type Signal = z.infer<typeof SignalSchema>;

// ── WebSocket protocol (namespace: /signals) ─────────────────────────────────
export const SIGNALS_NAMESPACE = '/signals';

export const SIGNALS_EVENTS = {
  subscribe: 'signals:subscribe',
  unsubscribe: 'signals:unsubscribe',
  signal: 'signals:new',
  error: 'signals:error',
} as const;

export const SubscribeRequestSchema = z.object({
  symbols: z.array(SymbolSchema).min(1).max(20),
});
export type SubscribeRequest = z.infer<typeof SubscribeRequestSchema>;

export const SubscribeAckSchema = z.object({
  ok: z.boolean(),
  symbols: z.array(z.string()),
  mode: z.enum(['live', 'demo']),
  error: z.string().optional(),
});
export type SubscribeAck = z.infer<typeof SubscribeAckSchema>;
