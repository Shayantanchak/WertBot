// =============================================================================
// WertBot Signals Service — Walk-Forward Backtesting Engine
// Evaluates historical candles against baseline hurdle rates before qualifying symbols
// =============================================================================

import { AssetClass, BacktestMetrics, BacktestResult, Candle } from '@wertbot/shared-types';
import { TechnicalIndicators } from '../indicators/technical-indicators';

export class WalkForwardBacktestEngine {
  // Baseline hurdle requirements specified for production reliability
  private static readonly DEFAULT_HURDLES = {
    minWinRate: 55,         // At least 55% win rate
    minSharpeRatio: 1.2,    // Annualized Sharpe ratio >= 1.2
    minProfitFactor: 1.3,   // Gross profit / gross loss >= 1.3
    maxDrawdownPercent: 15, // Maximum drawdown <= 15%
  };

  /**
   * Runs a walk-forward train/test split backtest on a series of historical candles.
   */
  static runBacktest(
    symbol: string,
    assetClass: AssetClass,
    candles: Candle[],
    trainRatio = 0.7,
  ): BacktestResult {
    if (candles.length < 50) {
      return this.createEmptyResult(symbol, assetClass, candles.length, 'Insufficient candle data (minimum 50 required)');
    }

    const splitIndex = Math.floor(candles.length * trainRatio);
    const inSampleCandles = candles.slice(0, splitIndex);
    const outOfSampleCandles = candles.slice(splitIndex);

    const inSampleMetrics = this.simulateTrading(inSampleCandles);
    const outOfSampleMetrics = this.simulateTrading(outOfSampleCandles);

    // Evaluate against hurdles using out-of-sample (unseen) performance
    const hurdles = this.DEFAULT_HURDLES;
    const passesWinRate = outOfSampleMetrics.winRate >= hurdles.minWinRate;
    const passesSharpe = outOfSampleMetrics.sharpeRatio >= hurdles.minSharpeRatio;
    const passesProfitFactor = outOfSampleMetrics.profitFactor >= hurdles.minProfitFactor;
    const passesDrawdown = outOfSampleMetrics.maxDrawdownPercent <= hurdles.maxDrawdownPercent;
    const hasSufficientTrades = outOfSampleMetrics.totalTrades >= 5;

    const qualified =
      passesWinRate &&
      passesSharpe &&
      passesProfitFactor &&
      passesDrawdown &&
      hasSufficientTrades;

    let passReason = '';
    if (qualified) {
      passReason = `Beat baseline hurdles: WinRate ${outOfSampleMetrics.winRate}% >= ${hurdles.minWinRate}%, Sharpe ${outOfSampleMetrics.sharpeRatio} >= ${hurdles.minSharpeRatio}, ProfitFactor ${outOfSampleMetrics.profitFactor} >= ${hurdles.minProfitFactor}.`;
    } else {
      const failures: string[] = [];
      if (!passesWinRate) failures.push(`WinRate ${outOfSampleMetrics.winRate}% < ${hurdles.minWinRate}%`);
      if (!passesSharpe) failures.push(`Sharpe ${outOfSampleMetrics.sharpeRatio} < ${hurdles.minSharpeRatio}`);
      if (!passesProfitFactor) failures.push(`ProfitFactor ${outOfSampleMetrics.profitFactor} < ${hurdles.minProfitFactor}`);
      if (!passesDrawdown) failures.push(`Drawdown ${outOfSampleMetrics.maxDrawdownPercent}% > ${hurdles.maxDrawdownPercent}%`);
      if (!hasSufficientTrades) failures.push(`Insufficient sample trades (${outOfSampleMetrics.totalTrades} < 5)`);
      passReason = `Failed hurdles: ${failures.join(', ')}`;
    }

    return {
      symbol,
      assetClass,
      period: `${candles.length} candles (Walk-Forward ${Math.round(trainRatio * 100)}/${Math.round((1 - trainRatio) * 100)})`,
      testedCandlesCount: candles.length,
      inSampleMetrics,
      outOfSampleMetrics,
      baselineHurdles: hurdles,
      qualified,
      passReason,
      evaluatedAt: new Date().toISOString(),
    };
  }

  /**
   * Simulates technical indicator strategy execution over candles
   */
  private static simulateTrading(candles: Candle[]): BacktestMetrics {
    if (candles.length < 25) {
      return {
        totalTrades: 0,
        winningTrades: 0,
        losingTrades: 0,
        winRate: 0,
        profitFactor: 0,
        sharpeRatio: 0,
        maxDrawdownPercent: 0,
        netReturnPercent: 0,
      };
    }

    const trades: { returnPct: number }[] = [];
    let inPosition: 'long' | 'short' | null = null;
    let entryPrice = 0;
    let stopLoss = 0;
    let target = 0;

    for (let i = 20; i < candles.length; i++) {
      const slice = candles.slice(0, i + 1);
      const prices = slice.map((c) => c.close);
      const currentCandle = candles[i];
      const currentPrice = currentCandle.close;

      // Check exit if currently in a trade
      if (inPosition === 'long') {
        if (currentCandle.low <= stopLoss) {
          const ret = ((stopLoss - entryPrice) / entryPrice) * 100;
          trades.push({ returnPct: ret });
          inPosition = null;
          continue;
        } else if (currentCandle.high >= target) {
          const ret = ((target - entryPrice) / entryPrice) * 100;
          trades.push({ returnPct: ret });
          inPosition = null;
          continue;
        }
      } else if (inPosition === 'short') {
        if (currentCandle.high >= stopLoss) {
          const ret = ((entryPrice - stopLoss) / entryPrice) * 100;
          trades.push({ returnPct: ret });
          inPosition = null;
          continue;
        } else if (currentCandle.low <= target) {
          const ret = ((entryPrice - target) / entryPrice) * 100;
          trades.push({ returnPct: ret });
          inPosition = null;
          continue;
        }
      }

      // If flat, evaluate entry signal
      if (!inPosition) {
        const rsi = TechnicalIndicators.computeRSI(prices, 14);
        const { macd, signal } = TechnicalIndicators.computeMACD(prices, 12, 26, 9);
        const atr = TechnicalIndicators.computeATR(slice, 14);

        if (rsi < 35 && macd > signal) {
          // Long Entry
          inPosition = 'long';
          entryPrice = currentPrice;
          stopLoss = currentPrice - atr * 1.5;
          target = currentPrice + atr * 3.0; // 2:1 reward/risk
        } else if (rsi > 65 && macd < signal) {
          // Short Entry
          inPosition = 'short';
          entryPrice = currentPrice;
          stopLoss = currentPrice + atr * 1.5;
          target = currentPrice - atr * 3.0;
        }
      }
    }

    // Close open trade at market end
    if (inPosition && candles.length > 0) {
      const finalPrice = candles[candles.length - 1].close;
      const ret = inPosition === 'long'
        ? ((finalPrice - entryPrice) / entryPrice) * 100
        : ((entryPrice - finalPrice) / entryPrice) * 100;
      trades.push({ returnPct: ret });
    }

    if (trades.length === 0) {
      return {
        totalTrades: 0,
        winningTrades: 0,
        losingTrades: 0,
        winRate: 0,
        profitFactor: 0,
        sharpeRatio: 0,
        maxDrawdownPercent: 0,
        netReturnPercent: 0,
      };
    }

    const wins = trades.filter((t) => t.returnPct > 0);
    const losses = trades.filter((t) => t.returnPct <= 0);

    const grossProfit = wins.reduce((sum, t) => sum + t.returnPct, 0);
    const grossLoss = Math.abs(losses.reduce((sum, t) => sum + t.returnPct, 0));

    const winRate = parseFloat(((wins.length / trades.length) * 100).toFixed(1));
    const profitFactor = grossLoss === 0
      ? (grossProfit > 0 ? 3.0 : 1.0)
      : parseFloat((grossProfit / grossLoss).toFixed(2));

    // Sharpe Ratio approximation
    const returns = trades.map((t) => t.returnPct);
    const meanReturn = returns.reduce((s, r) => s + r, 0) / returns.length;
    const variance = returns.reduce((s, r) => s + Math.pow(r - meanReturn, 2), 0) / returns.length;
    const stdDev = Math.sqrt(variance);
    const sharpeRatio = stdDev === 0
      ? 0
      : parseFloat(((meanReturn / stdDev) * Math.sqrt(52)).toFixed(2)); // Annualized assuming weekly trades

    // Drawdown Calculation
    let peak = 100;
    let equity = 100;
    let maxDrawdown = 0;

    for (const t of trades) {
      equity = equity * (1 + t.returnPct / 100);
      if (equity > peak) peak = equity;
      const dd = ((peak - equity) / peak) * 100;
      if (dd > maxDrawdown) maxDrawdown = dd;
    }

    const netReturnPercent = parseFloat((equity - 100).toFixed(2));

    return {
      totalTrades: trades.length,
      winningTrades: wins.length,
      losingTrades: losses.length,
      winRate,
      profitFactor,
      sharpeRatio: Math.max(0, sharpeRatio),
      maxDrawdownPercent: parseFloat(maxDrawdown.toFixed(1)),
      netReturnPercent,
    };
  }

  private static createEmptyResult(
    symbol: string,
    assetClass: AssetClass,
    count: number,
    reason: string,
  ): BacktestResult {
    const emptyMetrics: BacktestMetrics = {
      totalTrades: 0,
      winningTrades: 0,
      losingTrades: 0,
      winRate: 0,
      profitFactor: 0,
      sharpeRatio: 0,
      maxDrawdownPercent: 0,
      netReturnPercent: 0,
    };

    return {
      symbol,
      assetClass,
      period: 'N/A',
      testedCandlesCount: count,
      inSampleMetrics: emptyMetrics,
      outOfSampleMetrics: emptyMetrics,
      baselineHurdles: this.DEFAULT_HURDLES,
      qualified: false,
      passReason: reason,
      evaluatedAt: new Date().toISOString(),
    };
  }
}
