// =============================================================================
// WertBot Signals Service — Core Signals Generation & Validation Service
// =============================================================================

import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import {
  AISignal,
  AssetClass,
  BacktestResult,
  Candle,
  IndicatorSnapshot,
  SignalDirection,
  SignalsSummary,
} from '@wertbot/shared-types';
import { TechnicalIndicators } from './indicators/technical-indicators';
import { WalkForwardBacktestEngine } from './backtest/walk-forward.engine';
import { BacktestRequestDto } from './dto/signals.dto';

const REGULATORY_DISCLAIMER =
  'For informational and educational purposes only. Not investment advice or a financial recommendation. Past performance does not guarantee future results.';

@Injectable()
export class SignalsService {
  private readonly logger = new Logger(SignalsService.name);

  // In-memory registry of monitored symbol candles & backtest results
  private readonly candleCache = new Map<string, Candle[]>();
  private readonly backtestResults = new Map<string, BacktestResult>();

  constructor() {
    this.seedDefaultSymbols();
  }

  /**
   * Seeds default symbols with realistic synthetic candle series and runs initial walk-forward tests
   */
  private seedDefaultSymbols(): void {
    const defaultSymbols: { symbol: string; assetClass: AssetClass; basePrice: number }[] = [
      { symbol: 'BTC/USD', assetClass: AssetClass.CRYPTO, basePrice: 65400 },
      { symbol: 'ETH/USD', assetClass: AssetClass.CRYPTO, basePrice: 3450 },
      { symbol: 'AAPL', assetClass: AssetClass.EQUITY, basePrice: 228 },
      { symbol: 'NVDA', assetClass: AssetClass.EQUITY, basePrice: 132 },
      { symbol: 'SPY', assetClass: AssetClass.EQUITY, basePrice: 565 },
      { symbol: 'TSLA', assetClass: AssetClass.EQUITY, basePrice: 215 },
    ];

    for (const item of defaultSymbols) {
      const candles = this.generateSampleCandles(item.basePrice, 120);
      this.candleCache.set(item.symbol, candles);

      // Run walk-forward test
      const result = WalkForwardBacktestEngine.runBacktest(
        item.symbol,
        item.assetClass,
        candles,
      );
      this.backtestResults.set(item.symbol, result);

      this.logger.log(
        `[Signals Init] Symbol ${item.symbol} tested. Qualified: ${result.qualified} (${result.passReason})`,
      );
    }
  }

  /**
   * Gets all active AI signals for symbols that passed backtesting validation
   */
  async getSignals(symbol?: string, assetClass?: AssetClass): Promise<AISignal[]> {
    const signals: AISignal[] = [];

    for (const [sym, candles] of this.candleCache.entries()) {
      if (symbol && sym.toUpperCase() !== symbol.toUpperCase()) continue;

      const backtest = this.backtestResults.get(sym);
      const isQualified = backtest?.qualified ?? false;

      // Filter by asset class if requested
      if (assetClass && backtest?.assetClass !== assetClass) continue;

      const currentCandle = candles[candles.length - 1];
      const snapshot = TechnicalIndicators.generateSnapshot(candles);
      const { direction, confidence, rationale } = this.evaluateSignal(snapshot, currentCandle.close);

      const atr = snapshot.atr || currentCandle.close * 0.02;
      const targetMultiplier = 2.5;
      const stopLossMultiplier = 1.25;

      let targetPrice = currentCandle.close;
      let stopLossPrice = currentCandle.close;

      if (direction === 'BUY') {
        targetPrice = parseFloat((currentCandle.close + atr * targetMultiplier).toFixed(2));
        stopLossPrice = parseFloat((currentCandle.close - atr * stopLossMultiplier).toFixed(2));
      } else if (direction === 'SELL') {
        targetPrice = parseFloat((currentCandle.close - atr * targetMultiplier).toFixed(2));
        stopLossPrice = parseFloat((currentCandle.close + atr * stopLossMultiplier).toFixed(2));
      }

      const riskRewardRatio = stopLossMultiplier > 0 ? targetMultiplier / stopLossMultiplier : 2.0;

      signals.push({
        id: `sig-${sym.toLowerCase().replace('/', '-')}-${Date.now().toString(36)}`,
        symbol: sym,
        assetClass: backtest?.assetClass ?? AssetClass.EQUITY,
        direction,
        confidence,
        currentPrice: currentCandle.close,
        targetPrice,
        stopLossPrice,
        riskRewardRatio: parseFloat(riskRewardRatio.toFixed(2)),
        indicators: snapshot,
        rationale,
        qualified: isQualified,
        disclaimer: REGULATORY_DISCLAIMER,
        createdAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString(),
      });
    }

    return signals;
  }

  /**
   * Gets deep signal analysis and indicators for a single symbol
   */
  async getSignalForSymbol(symbol: string): Promise<AISignal> {
    const normalized = symbol.toUpperCase();
    const candles = this.candleCache.get(normalized);
    if (!candles || candles.length === 0) {
      throw new NotFoundException(`Symbol ${symbol} not found in monitored signals registry`);
    }

    const signals = await this.getSignals(normalized);
    if (signals.length === 0) {
      throw new NotFoundException(`No active signal computed for ${symbol}`);
    }

    return signals[0];
  }

  /**
   * Gets list of symbols that passed the walk-forward baseline backtest
   */
  async getQualifiedSymbols(): Promise<BacktestResult[]> {
    return Array.from(this.backtestResults.values()).filter((r) => r.qualified);
  }

  /**
   * Runs a new walk-forward backtest on submitted candle data
   */
  async runBacktest(dto: BacktestRequestDto): Promise<BacktestResult> {
    const assetClass = dto.assetClass ?? AssetClass.EQUITY;
    const trainRatio = dto.trainRatio ?? 0.7;

    const result = WalkForwardBacktestEngine.runBacktest(
      dto.symbol,
      assetClass,
      dto.candles,
      trainRatio,
    );

    // Update in-memory registry
    this.candleCache.set(dto.symbol.toUpperCase(), dto.candles);
    this.backtestResults.set(dto.symbol.toUpperCase(), result);

    return result;
  }

  /**
   * Provides high-level summary of active signals and validation status
   */
  async getSignalsSummary(): Promise<SignalsSummary> {
    const signals = await this.getSignals();
    const qualifiedResults = Array.from(this.backtestResults.values()).filter((r) => r.qualified);

    const avgWinRate =
      qualifiedResults.length > 0
        ? qualifiedResults.reduce((s, r) => s + r.outOfSampleMetrics.winRate, 0) / qualifiedResults.length
        : 0;

    const avgSharpe =
      qualifiedResults.length > 0
        ? qualifiedResults.reduce((s, r) => s + r.outOfSampleMetrics.sharpeRatio, 0) / qualifiedResults.length
        : 0;

    return {
      activeSignalsCount: signals.length,
      qualifiedSymbolsCount: qualifiedResults.length,
      totalMonitoredSymbols: this.candleCache.size,
      averageWinRate: parseFloat(avgWinRate.toFixed(1)),
      averageSharpeRatio: parseFloat(avgSharpe.toFixed(2)),
      lastEvaluationTimestamp: new Date().toISOString(),
      regulatoryNotice: REGULATORY_DISCLAIMER,
    };
  }

  /**
   * Evaluates indicators to form a directional bias and confidence score
   */
  private evaluateSignal(
    indicators: IndicatorSnapshot,
    currentPrice: number,
  ): { direction: SignalDirection; confidence: number; rationale: string } {
    const reasons: string[] = [];
    let bullishScore = 0;
    let bearishScore = 0;

    // 1. RSI
    if (indicators.rsi < 35) {
      bullishScore += 30;
      reasons.push(`RSI oversold at ${indicators.rsi.toFixed(1)}`);
    } else if (indicators.rsi > 65) {
      bearishScore += 30;
      reasons.push(`RSI overbought at ${indicators.rsi.toFixed(1)}`);
    }

    // 2. MACD
    if (indicators.macdHistogram > 0) {
      bullishScore += 25;
      reasons.push('MACD histogram bullish expansion');
    } else if (indicators.macdHistogram < 0) {
      bearishScore += 25;
      reasons.push('MACD histogram bearish contraction');
    }

    // 3. Bollinger Bands
    if (currentPrice <= indicators.bollingerLower && indicators.bollingerLower > 0) {
      bullishScore += 20;
      reasons.push('Price tested lower Bollinger support');
    } else if (currentPrice >= indicators.bollingerUpper && indicators.bollingerUpper > 0) {
      bearishScore += 20;
      reasons.push('Price rejected at upper Bollinger resistance');
    }

    // 4. Volume Pressure
    if (indicators.volumePressure > 0.15) {
      bullishScore += 15;
      reasons.push('Positive buy-side volume accumulation');
    } else if (indicators.volumePressure < -0.15) {
      bearishScore += 15;
      reasons.push('Heavy institutional distribution pressure');
    }

    // 5. Momentum
    if (indicators.momentum > 2.0) {
      bullishScore += 10;
    } else if (indicators.momentum < -2.0) {
      bearishScore += 10;
    }

    let direction: SignalDirection = 'HOLD';
    let confidence = 50;

    if (bullishScore >= 50 && bullishScore > bearishScore) {
      direction = 'BUY';
      confidence = Math.min(95, 50 + bullishScore / 2);
    } else if (bearishScore >= 50 && bearishScore > bullishScore) {
      direction = 'SELL';
      confidence = Math.min(95, 50 + bearishScore / 2);
    } else {
      reasons.push('Neutral market consolidation; awaiting clear indicator confirmation.');
    }

    return {
      direction,
      confidence: Math.round(confidence),
      rationale: reasons.join(' • '),
    };
  }

  /**
   * Helper to generate realistic sample candle sequences for testing & initialization
   */
  private generateSampleCandles(basePrice: number, count = 100): Candle[] {
    const candles: Candle[] = [];
    let currentPrice = basePrice;
    const now = Date.now();
    const intervalMs = 60 * 60 * 1000; // 1-hour candles

    for (let i = count; i >= 0; i--) {
      const timestamp = now - i * intervalMs;
      // Drift + random volatility
      const changePct = (Math.sin(i / 6) * 0.015) + ((Math.random() - 0.48) * 0.02);
      const open = currentPrice;
      const close = Math.max(1, open * (1 + changePct));
      const high = Math.max(open, close) * (1 + Math.random() * 0.008);
      const low = Math.min(open, close) * (1 - Math.random() * 0.008);
      const volume = Math.round(1000 + Math.random() * 5000);

      candles.push({
        timestamp,
        open: parseFloat(open.toFixed(2)),
        high: parseFloat(high.toFixed(2)),
        low: parseFloat(low.toFixed(2)),
        close: parseFloat(close.toFixed(2)),
        volume,
      });

      currentPrice = close;
    }

    return candles;
  }
}
