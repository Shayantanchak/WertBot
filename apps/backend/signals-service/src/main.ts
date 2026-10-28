// =============================================================================
// WertBot Signals Service — Standalone Application Bootstrap
// Port: 3004
// =============================================================================

import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Logger, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { SignalsModule } from './signals.module';

async function bootstrap() {
  const logger = new Logger('SignalsBootstrap');
  const app = await NestFactory.create(SignalsModule);

  app.enableCors({
    origin: '*',
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  // Swagger Documentation
  const config = new DocumentBuilder()
    .setTitle('WertBot AI Signals Service')
    .setDescription('AI Signals, Walk-Forward Statistical Backtesting & Technical Indicators API')
    .setVersion('1.0.0')
    .addTag('AI Signals & Backtesting')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, document);

  const port = process.env.SIGNALS_PORT || 3004;
  await app.listen(port);
  logger.log(`🚀 WertBot AI Signals Service is running on http://localhost:${port}`);
  logger.log(`📚 Swagger documentation at http://localhost:${port}/docs`);
}

bootstrap().catch((err) => {
  console.error('Fatal error during Signals Service bootstrap:', err);
  process.exit(1);
});
