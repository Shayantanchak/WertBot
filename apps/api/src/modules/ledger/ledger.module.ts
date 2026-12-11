import { Module } from '@nestjs/common';

/**
 * Spending tracker: transactions in integer minor units (@wertbot/money), manual entry,
 * CSV import (POST /v1/ledger/import using CsvImportRequestSchema), categories, burn rate.
 *
 * MOVE HERE from legacy/backend/pfm-service: the ledger entities, services and controllers.
 * Tables belong in the `app` schema. Validate bodies with ZodValidationPipe + @wertbot/contracts.
 */
@Module({
  imports: [],
  controllers: [],
  providers: [],
  exports: [],
})
export class LedgerModule {}
