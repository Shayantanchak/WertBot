import { z } from 'zod';
import { CurrencyCodeSchema, IsoDateSchema, IsoDateTimeSchema } from './common';

export const TransactionSourceSchema = z.enum(['manual', 'csv', 'bank', 'demo']);

export const TransactionSchema = z.object({
  id: z.string().uuid(),
  occurredOn: IsoDateSchema,
  description: z.string().min(1).max(500),
  /** Negative = money out, positive = money in. Always integer minor units. */
  amountMinor: z.number().int(),
  currency: CurrencyCodeSchema,
  category: z.string().max(64).nullable(),
  merchantCategoryCode: z
    .string()
    .regex(/^\d{4}$/)
    .nullable(),
  source: TransactionSourceSchema,
  createdAt: IsoDateTimeSchema,
});
export type Transaction = z.infer<typeof TransactionSchema>;

export const CreateTransactionRequestSchema = z.object({
  occurredOn: IsoDateSchema,
  description: z.string().trim().min(1).max(500),
  amountMinor: z.number().int(),
  currency: CurrencyCodeSchema.default('INR'),
  category: z.string().trim().max(64).nullable().optional(),
  merchantCategoryCode: z
    .string()
    .regex(/^\d{4}$/)
    .nullable()
    .optional(),
});
export type CreateTransactionRequest = z.infer<typeof CreateTransactionRequestSchema>;

/** Rows produced by the web CSV wizard after column mapping + client-side validation. */
export const CsvImportRequestSchema = z.object({
  currency: CurrencyCodeSchema,
  rows: z
    .array(
      z.object({
        occurredOn: IsoDateSchema,
        description: z.string().trim().min(1).max(500),
        amountMinor: z.number().int(),
        dedupeKey: z.string().min(1).max(600),
      }),
    )
    .min(1)
    .max(5000),
});
export type CsvImportRequest = z.infer<typeof CsvImportRequestSchema>;

export const CsvImportResultSchema = z.object({
  imported: z.number().int(),
  skippedDuplicates: z.number().int(),
});
export type CsvImportResult = z.infer<typeof CsvImportResultSchema>;
