import { BadRequestException, type PipeTransform } from '@nestjs/common';
import type { z } from 'zod';

/**
 * Validates a request part against a schema from @wertbot/contracts, so the web
 * client and the API enforce exactly the same rules.
 *
 *   @Body(new ZodValidationPipe(LoginRequestSchema)) body: LoginRequest
 */
export class ZodValidationPipe<T extends z.ZodType> implements PipeTransform<unknown, z.output<T>> {
  constructor(private readonly schema: T) {}

  transform(value: unknown): z.output<T> {
    const result = this.schema.safeParse(value);
    if (!result.success) {
      throw new BadRequestException({
        message: 'Please check the highlighted fields.',
        issues: result.error.issues.map((i) => ({ path: i.path.map(String).join('.'), message: i.message })),
      });
    }
    return result.data;
  }
}
