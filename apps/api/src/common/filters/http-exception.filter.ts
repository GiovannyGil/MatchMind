import { randomUUID } from 'node:crypto';
import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import type { ApiErrorBody } from '@matchmind/shared-types';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const context = host.switchToHttp();
    const response = context.getResponse<Response>();
    const request = context.getRequest<Request>();

    const headerValue = request.headers['x-correlation-id'];
    const correlationId =
      (Array.isArray(headerValue) ? headerValue[0] : headerValue) ?? randomUUID();
    response.setHeader('x-correlation-id', correlationId);

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const payload = exception.getResponse();
      let code = this.codeForStatus(status);
      let message = exception.message;
      let details: unknown[] = [];

      if (typeof payload === 'object' && payload !== null) {
        const body = payload as {
          message?: string | string[];
          code?: string;
        };
        if (Array.isArray(body.message)) {
          details = body.message;
          message = 'The request is invalid.';
          code = 'VALIDATION_ERROR';
        } else if (typeof body.message === 'string') {
          message = body.message;
        }
        if (typeof body.code === 'string') {
          code = body.code;
        }
      } else if (typeof payload === 'string') {
        message = payload;
      }

      const errorBody: ApiErrorBody = {
        error: { code, message, details, correlationId },
      };
      response.status(status).json(errorBody);
      return;
    }

    this.logger.error(
      `Unhandled error [${correlationId}]: ${exception instanceof Error ? exception.stack : String(exception)}`,
    );
    const errorBody: ApiErrorBody = {
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'An unexpected error occurred.',
        details: [],
        correlationId,
      },
    };
    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json(errorBody);
  }

  private codeForStatus(status: number): string {
    switch (status) {
      case HttpStatus.BAD_REQUEST:
        return 'VALIDATION_ERROR';
      case HttpStatus.UNAUTHORIZED:
        return 'UNAUTHORIZED';
      case HttpStatus.FORBIDDEN:
        return 'FORBIDDEN';
      case HttpStatus.NOT_FOUND:
        return 'NOT_FOUND';
      case HttpStatus.SERVICE_UNAVAILABLE:
        return 'SERVICE_UNAVAILABLE';
      default:
        return `HTTP_${status}`;
    }
  }
}
