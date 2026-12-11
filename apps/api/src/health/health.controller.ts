import { Controller, Get, Inject, Optional, ServiceUnavailableException } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { DataSource } from 'typeorm';
import type Redis from 'ioredis';
import { Public } from '../common/public.decorator';
import { REDIS } from '../redis/redis.module';

const withTimeout = <T>(p: Promise<T>, ms: number): Promise<T> =>
  Promise.race([p, new Promise<T>((_, reject) => setTimeout(() => reject(new Error('timeout')), ms))]);

@ApiTags('health')
@Public()
@SkipThrottle()
@Controller()
export class HealthController {
  private readonly startedAt = Date.now();

  constructor(
    private readonly dataSource: DataSource,
    @Optional() @Inject(REDIS) private readonly redis: Redis | null,
  ) {}

  /** Liveness: the process is up. Point uptime monitors here. Never touches dependencies. */
  @Get('health')
  health() {
    return {
      status: 'ok',
      service: 'api',
      version: process.env.APP_VERSION ?? 'dev',
      uptimeSeconds: Math.round((Date.now() - this.startedAt) / 1000),
    };
  }

  /** Readiness: dependencies answer. Load balancers should only route traffic when this is 200. */
  @Get('ready')
  async ready() {
    const checks: Record<string, 'ok' | 'fail' | 'skipped'> = { database: 'fail', redis: 'skipped' };

    try {
      await withTimeout(this.dataSource.query('SELECT 1'), 2000);
      checks.database = 'ok';
    } catch {
      checks.database = 'fail';
    }

    if (this.redis) {
      try {
        await withTimeout(this.redis.ping(), 1000);
        checks.redis = 'ok';
      } catch {
        checks.redis = 'fail';
      }
    }

    const ok = Object.values(checks).every((c) => c !== 'fail');
    if (!ok) throw new ServiceUnavailableException({ message: 'Not ready', details: checks });
    return { status: 'ready', checks };
  }
}
