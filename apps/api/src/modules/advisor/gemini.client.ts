import { Logger, type Provider } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenAI } from '@google/genai';
import type { Env } from '../../config/env';

/** Injection token. Resolves to a GoogleGenAI client, or null when GEMINI_API_KEY is not set. */
export const GEMINI = Symbol('GEMINI');

/**
 * Replaces the deprecated @google-cloud/vertexai SDK. Uses a plain API key, which is far
 * simpler on Render/Fly than shipping a service-account JSON file.
 *
 * Rule for the advisor: the model NEVER produces numbers. Expose calculations as tools
 * (function declarations) that call ledger/cards code, return CalculationResult objects
 * from @wertbot/contracts, and let the model only explain them.
 */
export const geminiProvider: Provider = {
  provide: GEMINI,
  inject: [ConfigService],
  useFactory: (config: ConfigService<Env, true>): GoogleGenAI | null => {
    const apiKey = config.get('GEMINI_API_KEY', { infer: true });
    if (!apiKey) {
      new Logger('Advisor').warn('GEMINI_API_KEY not set: advisor chat is disabled.');
      return null;
    }
    return new GoogleGenAI({ apiKey });
  },
};
