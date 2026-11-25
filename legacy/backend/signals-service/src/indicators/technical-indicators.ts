// =============================================================================
// WertBot Signals Service — Pure Technical Indicators Engine
// Computes RSI, MACD, Bollinger Bands, ATR, Momentum, and Volume Profile
// =============================================================================

import { Candle, IndicatorSnapshot } from '@wertbot/shared-types';

export class TechnicalIndicators {
  /**
   * Computes Simple Moving Average (SMA)
   */
  static computeSMA(values: number[], period: number): number {
    if (values.length < period || period <= 0) return 0;
    const slice = values.slice(-period);
    const sum = slice.reduce((acc, v) => acc + v, 0);
    return sum / period;
  }

  /**
   * Computes Exponential Moving Average (EMA)
   */
  static computeEMA(values: number[], period: number): number {
    if (values.length < period || period <= 0) return 0;
    const k = 2 / (period + 1);
    
    // Seed with SMA
    let ema = values.slice(0, period).reduce((sum, v) => sum + v, 0) / period;
    
    for (let i = period; i < values.length; i++) {
      ema = values[i] * k + ema * (1 - k);
    }
    return ema;
  }

  /**
   * Computes Relative Strength Index (RSI) over specified period (default 14)
   */
  static computeRSI(prices: number[], period = 14): number {
    if (prices.length <= period) return 50;

    let gains = 0;
    let losses = 0;

    for (let i = 1; i <= period; i++) {
      const change = prices[i] - prices[i - 1];
      if (change > 0) gains += change;
      else losses += Math.abs(change);
    }

    let avgGain = gains / period;
    let avgLoss = losses / period;

    for (let i = period + 1; i < prices.length; i++) {
      const change = prices[i] - prices[i - 1];
      const gain = change > 0 ? change : 0;
      const loss = change < 0 ? Math.abs(change) : 0;

      avgGain = (avgGain * (period - 1) + gain) / period;
      avgLoss = (avgLoss * (period - 1) + loss) / period;
    }

    if (avgLoss === 0) return 100;
    const rs = avgGain / avgLoss;
    return parseFloat((100 - 100 / (1 + rs)).toFixed(2));
  }

  /**
   * Computes MACD (12, 26, 9)
   */
  static computeMACD(
    prices: number[],
    fastPeriod = 12,
    slowPeriod = 26,
    signalPeriod = 9,
  ): { macd: number; signal: number; histogram: number } {
    if (prices.length < slowPeriod) {
      return { macd: 0, signal: 0, histogram: 0 };
    }

    const fastK = 2 / (fastPeriod + 1);
    const slowK = 2 / (slowPeriod + 1);

    let fastEma = prices.slice(0, fastPeriod).reduce((s, p) => s + p, 0) / fastPeriod;
    let slowEma = prices.slice(0, slowPeriod).reduce((s, p) => s + p, 0) / slowPeriod;

    const macdLine: number[] = [];

    for (let i = 0; i < prices.length; i++) {
      if (i >= fastPeriod) {
        fastEma = prices[i] * fastK + fastEma * (1 - fastK);
      }
      if (i >= slowPeriod) {
        slowEma = prices[i] * slowK + slowEma * (1 - slowK);
        macdLine.push(fastEma - slowEma);
      }
    }

    const currentMacd = macdLine.length > 0 ? macdLine[macdLine.length - 1] : 0;
    let macdSignal = 0;

    if (macdLine.length >= signalPeriod) {
      macdSignal = this.computeEMA(macdLine, signalPeriod);
    } else if (macdLine.length > 0) {
      macdSignal = macdLine.reduce((s, v) => s + v, 0) / macdLine.length;
    }

    const histogram = currentMacd - macdSignal;

    return {
      macd: parseFloat(currentMacd.toFixed(4)),
      signal: parseFloat(macdSignal.toFixed(4)),
      histogram: parseFloat(histogram.toFixed(4)),
    };
  }

  /**
   * Computes Bollinger Bands (period 20, 2 std deviations)
   */
  static computeBollingerBands(
    prices: number[],
    period = 20,
    multiplier = 2,
  ): { upper: number; middle: number; lower: number; bandwidth: number } {
    if (prices.length < period) {
      const avg = prices.length > 0 ? prices.reduce((s, v) => s + v, 0) / prices.length : 0;
      return { upper: avg, middle: avg, lower: avg, bandwidth: 0 };
    }

    const slice = prices.slice(-period);
    const middle = slice.reduce((acc, p) => acc + p, 0) / period;

    const variance = slice.reduce((acc, p) => acc + Math.pow(p - middle, 2), 0) / period;
    const stdDev = Math.sqrt(variance);

    const upper = middle + stdDev * multiplier;
    const lower = Math.max(0, middle - stdDev * multiplier);
    const bandwidth = middle > 0 ? (upper - lower) / middle : 0;

    return {
      upper: parseFloat(upper.toFixed(2)),
      middle: parseFloat(middle.toFixed(2)),
      lower: parseFloat(lower.toFixed(2)),
      bandwidth: parseFloat(bandwidth.toFixed(4)),
    };
  }

  /**
   * Computes Average True Range (ATR)
   */
  static computeATR(candles: Candle[], period = 14): number {
    if (candles.length < 2) return 1.0;

    const trValues: number[] = [];

    for (let i = 1; i < candles.length; i++) {
      const high = candles[i].high;
      const low = candles[i].low;
      const prevClose = candles[i - 1].close;

      const tr = Math.max(
        high - low,
        Math.abs(high - prevClose),
        Math.abs(low - prevClose),
      );
      trValues.push(tr);
    }

    if (trValues.length < period) {
      return trValues.reduce((s, v) => s + v, 0) / trValues.length;
    }

    const slice = trValues.slice(-period);
    const atr = slice.reduce((s, v) => s + v, 0) / period;
    return parseFloat(atr.toFixed(4));
  }

  /**
   * Computes Momentum (Rate of Change)
   */
  static computeMomentum(prices: number[], period = 10): number {
    if (prices.length <= period) return 0;
    const current = prices[prices.length - 1];
    const prev = prices[prices.length - 1 - period];
    if (prev === 0) return 0;
    return parseFloat((((current - prev) / prev) * 100).toFixed(2));
  }

  /**
   * Computes Volume Pressure based on candle body & volume
   */
  static computeVolumePressure(candles: Candle[]): number {
    if (candles.length === 0) return 0;
    const recent = candles.slice(-10);
    let buyVol = 0;
    let sellVol = 0;

    for (const c of recent) {
      if (c.close >= c.open) {
        buyVol += c.volume;
      } else {
        sellVol += c.volume;
      }
    }

    const total = buyVol + sellVol;
    if (total === 0) return 0;
    // Returns between -1.0 (heavy sell pressure) and +1.0 (heavy buy pressure)
    return parseFloat(((buyVol - sellVol) / total).toFixed(2));
  }

  /**
   * Generates a complete IndicatorSnapshot from candle history
   */
  static generateSnapshot(candles: Candle[]): IndicatorSnapshot {
    const prices = candles.map((c) => c.close);
    const rsi = this.computeRSI(prices, 14);
    const { macd, signal, histogram } = this.computeMACD(prices, 12, 26, 9);
    const { upper, middle, lower } = this.computeBollingerBands(prices, 20, 2);
    const atr = this.computeATR(candles, 14);
    const momentum = this.computeMomentum(prices, 10);
    const volumePressure = this.computeVolumePressure(candles);

    return {
      rsi,
      macd,
      macdSignal: signal,
      macdHistogram: histogram,
      bollingerUpper: upper,
      bollingerMiddle: middle,
      bollingerLower: lower,
      atr,
      momentum,
      volumePressure,
    };
  }
}
