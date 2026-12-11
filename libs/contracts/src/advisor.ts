import { z } from 'zod';

/**
 * A number the advisor shows the user. It is ALWAYS computed by code (a tool),
 * never written by the model. The model only explains it.
 */
export const CalculationResultSchema = z.object({
  id: z.string(),
  label: z.string(), // "Monthly burn rate"
  value: z.number(),
  unit: z.enum(['currency_minor', 'percent', 'months', 'count', 'ratio']),
  currency: z.string().optional(),
  formula: z.string(), // "sum(outflows, last 90 days) / 3"
  inputs: z.record(z.string(), z.union([z.number(), z.string()])),
});
export type CalculationResult = z.infer<typeof CalculationResultSchema>;

export const AdvisorMessageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string().max(8000),
  calculations: z.array(CalculationResultSchema).default([]),
});
export type AdvisorMessage = z.infer<typeof AdvisorMessageSchema>;

export const AdvisorChatRequestSchema = z.object({
  message: z.string().trim().min(1).max(2000),
  conversationId: z.string().uuid().optional(),
});
export type AdvisorChatRequest = z.infer<typeof AdvisorChatRequestSchema>;
