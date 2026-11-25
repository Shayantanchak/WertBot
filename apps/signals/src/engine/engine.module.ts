import { Module } from '@nestjs/common';
import { RealtimeModule } from '../realtime/realtime.module';

/**
 * Home for indicators, the walk-forward backtester and the schedule that produces signals.
 * Register your MarketDataProvider implementation here (see README.md in this folder):
 *
 *   providers: [{ provide: MARKET_DATA_PROVIDER, useClass: YourVendorProvider }, SignalEngine]
 */
@Module({
  imports: [RealtimeModule],
  providers: [],
})
export class EngineModule {}
