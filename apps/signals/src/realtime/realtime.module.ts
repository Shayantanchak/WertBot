import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import type { Env } from '../config/env';
import { DemoFeedService } from './demo-feed.service';
import { SignalPublisher } from './signal-publisher.service';
import { SignalsGateway } from './signals.gateway';

@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [ConfigService],
      // Public key ONLY: this service can verify tokens but can never mint them.
      useFactory: (config: ConfigService<Env, true>) => ({
        publicKey: config.get('JWT_PUBLIC_KEY', { infer: true }),
        verifyOptions: {
          algorithms: ['RS256'],
          issuer: config.get('JWT_ISSUER', { infer: true }),
          audience: config.get('JWT_AUDIENCE', { infer: true }),
        },
      }),
    }),
  ],
  providers: [SignalsGateway, SignalPublisher, DemoFeedService],
  exports: [SignalPublisher],
})
export class RealtimeModule {}
