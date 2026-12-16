import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { ERROR_CODES } from '@tour360/shared-contracts';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse();

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse();
      const obj =
        typeof body === 'object' && body !== null
          ? (body as Record<string, unknown>)
          : {};
      res.status(status).json({
        success: false,
        error: {
          code:
            (obj.code as string) ??
            (status === 403
              ? ERROR_CODES.FORBIDDEN_PERMISSION
              : ERROR_CODES.VALIDATION_FAILED),
          message:
            (obj.message as string) ??
            (typeof body === 'string' ? body : exception.message),
          fieldErrors: obj.fieldErrors,
        },
      });
      return;
    }

    res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      success: false,
      error: {
        code: ERROR_CODES.SERVER_ERROR,
        message: 'Internal server error',
      },
    });
  }
}
