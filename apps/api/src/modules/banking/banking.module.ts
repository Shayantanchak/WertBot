import { Module } from '@nestjs/common';

/**
 * Bank connections. Launch scope: Plaid SANDBOX only (PLAID_* env vars), plus CSV import
 * in the ledger module. Note: Plaid/PSD2 do not cover Indian banks — for India the later
 * path is the RBI Account Aggregator framework.
 *
 * MOVE HERE from legacy/backend/banking-service. Leave Stripe/neobanking code in legacy/.
 */
@Module({
  imports: [],
  controllers: [],
  providers: [],
  exports: [],
})
export class BankingModule {}
