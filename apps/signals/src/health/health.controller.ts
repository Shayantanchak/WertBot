import { Controller, Get } from '@nestjs/common';
import { SignalPublisher } from '../realtime/signal-publisher.service';

@Controller()
export class HealthController {
  private readonly startedAt = Date.now();

  constructor(private readonly publisher: SignalPublisher) {}

  @Get('health')
  health() {
    return {
      status: 'ok',
      service: 'signals',
      version: process.env.APP_VERSION ?? 'dev',
      uptimeSeconds: Math.round((Date.now() - this.startedAt) / 1000),
    };
  }

  /** Add a market-data provider check here once Day 4 is wired in. */
  @Get('ready')
  ready() {
    return { status: 'ready', ...this.publisher.stats() };
  }
}
