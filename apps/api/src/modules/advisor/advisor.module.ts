import { Module } from '@nestjs/common';
import { geminiProvider } from './gemini.client';

/**
 * AI advisor chat with tool-calling for every number (see gemini.client.ts).
 *
 * MOVE HERE from legacy/backend/ai-service: the chat router and prompt code.
 * Drop the gRPC / @nestjs/microservices parts — this module is called over plain REST.
 * Cache repeated answers in Redis and keep a hard monthly spend cap in Google's console.
 */
@Module({
  imports: [],
  controllers: [],
  providers: [geminiProvider],
  exports: [],
})
export class AdvisorModule {}
