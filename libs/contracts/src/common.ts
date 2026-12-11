import { z } from 'zod';
import { SUPPORTED_CURRENCIES } from '@wertbot/money';

export const CurrencyCodeSchema = z.enum(SUPPORTED_CURRENCIES);

/** Calendar date without time, e.g. "2026-10-29". */
export const IsoDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected YYYY-MM-DD');

/** Full timestamp, e.g. "2026-10-29T08:15:00.000Z". */
export const IsoDateTimeSchema = z.string().datetime({ offset: true });

/** Every error response from api and signals has this shape. */
export const ApiErrorSchema = z.object({
  statusCode: z.number().int(),
  error: z.string(),
  message: z.string(),
  details: z.unknown().optional(),
  requestId: z.string().optional(),
  path: z.string().optional(),
  timestamp: IsoDateTimeSchema.optional(),
});
export type ApiError = z.infer<typeof ApiErrorSchema>;

export const PageQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export type PageQuery = z.infer<typeof PageQuerySchema>;

export function paginated<T extends z.ZodType>(item: T) {
  return z.object({
    items: z.array(item),
    page: z.number().int(),
    pageSize: z.number().int(),
    total: z.number().int(),
  });
}

export const DISCLAIMER_TEXT = 'Informational purposes only. Not investment advice.';
