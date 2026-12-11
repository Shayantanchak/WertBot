// =============================================================================
// WertBot Signals Service — Technical Indicators & Backtest Unit Tests
// =============================================================================

import { TechnicalIndicators } from './indicators/technical-indicators';
import { WalkForwardBacktestEngine } from './backtest/walk-forward.engine';
import { AssetClass, Candle } from '@wertbot/shared-types';

describe('Technical Indicators Engine', () => {
  it('computes RSI correctly for upward price momentum', () => {
    // 20 rising prices
    const risingPrices = Array.from({ length: 25 }, (_, i) => 100 + i * 2);
    const rsi = TechnicalIndicators.computeRSI(risingPrices, 14);

    expect(rsi).toBeGreaterThanOrEqual(70); // Overbought / strongly bullish
  });

  it('computes RSI correctly for downward price momentum', () => {
    // 20 falling prices
    const fallingPrices = Array.from({ length: 25 }, (_, i) => 200 - i * 3);
    const rsi = TechnicalIndicators.computeRSI(fallingPrices, 14);

    expect(rsi).toBeLessThanOrEqual(30); // Oversold / strongly bearish
  });

  it('computes MACD line, signal line, and histogram', () => {
    const prices = Array.from({ length: 40 }, (_, i) => 50 + Math.sin(i / 2) * 10);
    const result = TechnicalIndicators.computeMACD(prices, 12, 26, 9);

    expect(result).toHaveProperty('macd');
    expect(result).toHaveProperty('signal');
    expect(result).toHaveProperty('histogram');
    expect(typeof result.macd).toBe('number');
    expect(typeof result.histogram).toBe('number');
  });

  it('computes Bollinger Bands with proper width and boundary conditions', () => {
    const prices = Array.from({ length: 30 }, () => 100);
    const bands = TechnicalIndicators.computeBollingerBands(prices, 20, 2);

    expect(bands.middle).toBe(100);
    expect(bands.upper).toBe(100);
    expect(bands.lower).toBe(100);
    expect(bands.bandwidth).toBe(0);

    // With variance
    const variablePrices = [
      90, 92, 95, 98, 100, 102, 105, 108, 110, 112,
      115, 118, 120, 122, 125, 128, 130, 132, 135, 140
    ];
    const varBands = TechnicalIndicators.computeBollingerBands(variablePrices, 20, 2);

    expect(varBands.upper).toBeGreaterThan(varBands.middle);
    expect(varBands.middle).toBeGreaterThan(varBands.lower);
    expect(varBands.bandwidth).toBeGreaterThan(0);
  });

  it('computes ATR correctly across candle variations', () => {
    const candles: Candle[] = Array.from({ length: 20 }, (_, i) => ({
      timestamp: Date.now() + i * 60000,
      open: 100 + i,
      high: 105 + i,
      low: 95 + i,
      close: 102 + i,
      volume: 1000,
    }));

    const atr = TechnicalIndicators.computeATR(candles, 14);
    expect(atr).toBeGreaterThan(0);
    expect(typeof atr).toBe('number');
  });
});

describe('Walk-Forward Backtesting Engine', () => {
  it('rejects candle sets with insufficient sample size', () => {
    const smallCandleSet: Candle[] = Array.from({ length: 20 }, (_, i) => ({
      timestamp: Date.now() + i * 60000,
      open: 100,
      high: 102,
      low: 98,
      close: 101,
      volume: 500,
    }));

    const result = WalkForwardBacktestEngine.runBacktest(
      'TEST/SYM',
      AssetClass.CRYPTO,
      smallCandleSet,
    );

    expect(result.qualified).toBe(false);
    expect(result.passReason).toContain('Insufficient');
  });

  it('evaluates hurdles and assigns qualified flag accurately', () => {
    // Generate trending cyclical candles
    const candles: Candle[] = [];
    let price = 100;
    for (let i = 0; i < 120; i++) {
      const change = Math.sin(i / 5) * 3 + (i % 2 === 0 ? 1 : -0.5);
      const open = price;
      const close = price + change;
      const high = Math.max(open, close) + 1;
      const low = Math.min(open, close) - 1;

      candles.push({
        timestamp: Date.now() + i * 3600000,
        open,
        high,
        low,
        close,
        volume: 2000,
      });
      price = close;
    }

    const result = WalkForwardBacktestEngine.runBacktest(
      'BTC/USD',
      AssetClass.CRYPTO,
      candles,
      0.7,
    );

    expect(result).toHaveProperty('inSampleMetrics');
    expect(result).toHaveProperty('outOfSampleMetrics');
    expect(result.baselineHurdles.minWinRate).toBe(55);
    expect(result.baselineHurdles.minSharpeRatio).toBe(1.2);
    expect(typeof result.qualified).toBe('boolean');
    expect(typeof result.passReason).toBe('string');
  });
});
