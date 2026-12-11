import { Injectable, Logger } from '@nestjs/common';
import { type Signal, SignalSchema } from '@wertbot/contracts';
import { SignalsGateway } from './signals.gateway';

/**
 * The ONLY way signals leave this service. Your engine (indicators + walk-forward
 * backtest) calls publish(); every signal is validated against the shared contract,
 * so the web app can trust what it receives.
 */
@Injectable()
export class SignalPublisher {
  private readonly logger = new Logger(SignalPublisher.name);
  private published = 0;

  constructor(private readonly gateway: SignalsGateway) {}

  publish(candidate: Signal): boolean {
    const parsed = SignalSchema.safeParse(candidate);
    if (!parsed.success) {
      this.logger.error({ issues: parsed.error.issues, id: candidate.id }, 'Dropped invalid signal');
      return false;
    }
    if (parsed.data.source === 'live' && !parsed.data.explanation.backtest.beatsBaseline) {
      // Launch rule: a symbol only goes live after it beats the baseline in the backtest.
      this.logger.warn({ symbol: parsed.data.symbol }, 'Dropped live signal that does not beat baseline');
      return false;
    }
    this.gateway.broadcast(parsed.data);
    this.published += 1;
    return true;
  }

  stats() {
    return { published: this.published, connectedClients: this.gateway.connectedClients() };
  }
}
