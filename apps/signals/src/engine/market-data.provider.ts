import type { Timeframe } from '@wertbot/contracts';

export interface Candle {
  /** Bar open time, epoch milliseconds (UTC). */
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

/**
 * Implement this once per data vendor (Day 4). Keep vendor SDKs behind this interface
 * so you can switch providers without touching indicator or backtest code.
 */
export interface MarketDataProvider {
  readonly name: string;
  getCandles(symbol: string, timeframe: Timeframe, limit: number): Promise<Candle[]>;
}

export const MARKET_DATA_PROVIDER = Symbol('MARKET_DATA_PROVIDER');
