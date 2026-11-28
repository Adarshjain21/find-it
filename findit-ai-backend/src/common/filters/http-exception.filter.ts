import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

interface ErrorBody {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
  requestId?: string;
  timestamp: string;
  path: string;
}

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();
    const req = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let code = 'INTERNAL_ERROR';
    let message = 'An unexpected error occurred.';
    let details: unknown;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const resp = exception.getResponse();
      if (typeof resp === 'string') {
        message = resp;
      } else if (typeof resp === 'object' && resp !== null) {
        const r = resp as Record<string, unknown>;
        message = (r.message as string) ?? exception.message;
        code = (r.code as string) ?? HttpStatus[status] ?? code;
        if (r.errors || r.details) details = r.errors ?? r.details;
      }
      code = code === 'INTERNAL_ERROR' ? HttpStatus[status] ?? code : code;
    } else if (exception instanceof Error) {
      message = exception.message || message;
      this.logger.error({ err: exception }, 'Unhandled exception');
    }

    const body: ErrorBody = {
      success: false,
      error: { code, message, details },
      requestId: (req.headers['x-request-id'] as string) ?? undefined,
      timestamp: new Date().toISOString(),
      path: req.originalUrl,
    };

    res.status(status).json(body);
  }
}
