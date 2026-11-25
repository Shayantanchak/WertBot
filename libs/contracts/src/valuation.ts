import { z } from 'zod';

export const ValuationRangeSchema = z.object({
  methodology: z.string(),
  min: z.number(),
  max: z.number(),
  base: z.number(),
  color: z.string().optional(),
});
export type ValuationRange = z.infer<typeof ValuationRangeSchema>;

export const ValuationFootballFieldDataSchema = z.object({
  symbol: z.string(),
  companyName: z.string(),
  currentPrice: z.number(),
  currency: z.string(),
  asOfDate: z.string(),
  ranges: z.array(ValuationRangeSchema),
});
export type ValuationFootballFieldData = z.infer<typeof ValuationFootballFieldDataSchema>;
