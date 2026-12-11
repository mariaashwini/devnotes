import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';
import { QueryFailedError } from 'typeorm';

interface DriverError extends Error {
  code?: string;
}

/**
 * Maps database errors to HTTP responses in Nest's default error shape.
 * The response never contains SQL, parameters or stack traces; the real
 * error is logged on the server only.
 *
 * Only QueryFailedError is caught here. Other errors fall through to Nest's
 * default handler, which also returns a generic 500 ("Internal server error")
 * with no stack trace.
 */
@Catch(QueryFailedError)
export class DatabaseExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(DatabaseExceptionFilter.name);

  catch(exception: QueryFailedError<DriverError>, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();

    if (exception.driverError?.code === 'ER_DUP_ENTRY') {
      response.status(HttpStatus.CONFLICT).json({
        statusCode: HttpStatus.CONFLICT,
        message: 'Already exists',
        error: 'Conflict',
      });
      return;
    }

    this.logger.error(exception.message, exception.stack);
    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      message: 'Something went wrong',
      error: 'Internal Server Error',
    });
  }
}
