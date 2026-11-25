// =============================================================================
// WertBot Signals Service — NestJS Module
// Can run independently or be imported into unified backend container
// =============================================================================

import { Module } from '@nestjs/common';
import { SignalsController } from './signals.controller';
import { SignalsService } from './signals.service';
import { SignalsGateway } from './websocket/signals.gateway';

@Module({
  controllers: [SignalsController],
  providers: [SignalsService, SignalsGateway],
  exports: [SignalsService, SignalsGateway],
})
export class SignalsModule {}
