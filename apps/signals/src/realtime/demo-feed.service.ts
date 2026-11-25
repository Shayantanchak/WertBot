import { Injectable, Logger, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Signal } from '@wertbot/contracts';
import type { Env } from '../config/env';
import { SignalPublisher } from './signal-publisher.service';

/**
 * Emits SYNTHETIC signals (source: "demo") so the UI and demo mode work before real
 * candle data is wired in. The web app must show a "Demo data" badge for these.
 * Disabled unless DEMO_FEED=true.
 */
@Injectable()
export class DemoFeedService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(DemoFeedService.name);
  private timer: NodeJS.Timeout | null = null;
  private readonly prices = new Map<string, number>();
  private tick = 0;

  constructor(
    private readonly config: ConfigService<Env, true>,
    private readonly publisher: SignalPublisher,
  ) {}

  onModuleInit(): void {
    if (!this.config.get('DEMO_FEED', { infer: true })) return;
    const symbols = this.config.get('DEMO_SYMBOLS', { infer: true });
    symbols.forEach((s, i) => this.prices.set(s, 1000 + i * 750));
    this.timer = setInterval(() => this.emit(symbols), 4000);
    this.logger.warn(`DEMO_FEED is on: publishing synthetic signals for ${symbols.join(', ')}`);
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  private emit(symbols: string[]): void {
    const symbol = symbols[this.tick % symbols.length];
    if (!symbol) return;
    this.tick += 1;

    const last = this.prices.get(symbol) ?? 1000;
    const price = Math.max(1, +(last * (1 + (Math.random() - 0.5) * 0.01)).toFixed(2));
    this.prices.set(symbol, price);

    const rsi = +(20 + Math.random() * 60).toFixed(1);
    const direction: Signal['direction'] = rsi < 35 ? 'long' : rsi > 65 ? 'short' : 'flat';

    this.publisher.publish({
      id: `demo-${Date.now()}-${this.tick}`,
      symbol,
      timeframe: '1h',
      direction,
      confidence: +(0.5 + Math.random() * 0.3).toFixed(2),
      price,
      generatedAt: new Date().toISOString(),
      source: 'demo',
      explanation: {
        indicators: [
          {
            name: 'RSI(14)',
            value: rsi,
            note: rsi < 30 ? 'Oversold' : rsi > 70 ? 'Overbought' : 'Neutral zone',
          },
          { name: 'MACD hist', value: +((Math.random() - 0.5) * 4).toFixed(2), note: 'Synthetic value' },
        ],
        backtest: {
          winRate: 0.5,
          sharpe: 0,
          trades: 0,
          period: 'Demo data — not backtested',
          beatsBaseline: false,
        },
      },
    });
  }
}
