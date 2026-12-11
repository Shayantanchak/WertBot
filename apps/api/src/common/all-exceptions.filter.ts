import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { SentryExceptionCaptured } from '@sentry/nestjs';
import type { Request, Response } from 'express';
import type { ApiError } from '@wertbot/contracts';

/**
 * Every error leaves the API in the same shape (ApiError from @wertbot/contracts),
 * with the request id so a user's bug report can be matched to a log line.
 * 5xx details are never leaked to the client.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  @SentryExceptionCaptured()
  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const req = ctx.getRequest<Request & { id?: string }>();
    const res = ctx.getResponse<Response>();

    const status =
      exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;
    const body: ApiError = {
      statusCode: status,
      error: HttpStatus[status] ?? 'Error',
      message: 'Something went wrong. Please try again.',
      requestId: req.id,
      path: req.url,
      timestamp: new Date().toISOString(),
    };

    if (exception instanceof HttpException) {
      const response = exception.getResponse();
      if (typeof response === 'string') {
        body.message = response;
      } else if (response && typeof response === 'object') {
        const r = response as { message?: unknown; details?: unknown; issues?: unknown };
        body.message = Array.isArray(r.message)
          ? r.message.join('; ')
          : String(r.message ?? exception.message);
        body.details = r.details ?? r.issues;
      }
    }

    if (status >= 500) {
      this.logger.error({ err: exception, requestId: req.id }, 'Unhandled error');
    }

    res.status(status).json(body);
  }
}
