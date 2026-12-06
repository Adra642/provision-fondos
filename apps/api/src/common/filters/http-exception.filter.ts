import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { ApiError } from '@provision/shared';

interface ReplyLike {
  status(code: number): { json(body: unknown): void };
}

/** Maps every error to the uniform `ApiError` body; unknown errors never leak details. */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const reply = host.switchToHttp().getResponse<ReplyLike>();
    const body = this.toBody(exception);
    if (body.statusCode >= 500) this.logger.error(exception);
    reply.status(body.statusCode).json(body);
  }

  private toBody(exception: unknown): ApiError {
    if (!(exception instanceof HttpException)) {
      return { statusCode: 500, error: 'Internal Server Error', message: 'Unexpected error' };
    }
    const statusCode = exception.getStatus();
    const response = exception.getResponse();
    const error = HttpStatus[statusCode]?.replaceAll('_', ' ') ?? 'Error';
    if (typeof response === 'string') return { statusCode, error, message: response };
    const { message, details } = response as { message?: unknown; details?: unknown };
    return {
      statusCode,
      error,
      message: typeof message === 'string' ? message : exception.message,
      ...(details === undefined ? {} : { details }),
    };
  }
}
