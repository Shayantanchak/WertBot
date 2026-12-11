import { Module } from '@nestjs/common';

/**
 * Card concierge: merchant category (MCC) → best card table and recommendations.
 * Reward rates are basis points; compute rewards with applyBasisPoints() from @wertbot/money.
 *
 * MOVE HERE from legacy/backend/pfm-service: the card matrix / concierge code.
 * Needs ledger data? Import LedgerModule from '../ledger' and use what its index.ts exports.
 */
@Module({
  imports: [],
  controllers: [],
  providers: [],
  exports: [],
})
export class CardsModule {}
