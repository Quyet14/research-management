import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { Response } from 'express';
import { randomUUID } from 'crypto';
import { AuthedRequest } from './auth.types';

/** Định dạng lỗi thống nhất theo SRS: error_code, message, field_errors, request_id. */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly log = new Logger('Exceptions');

  catch(exception: unknown, host: ArgumentsHost) {
    const http = host.switchToHttp();
    const res = http.getResponse<Response>();
    const req = http.getRequest<AuthedRequest>();
    const requestId = String(req.id ?? res.getHeader('x-request-id') ?? randomUUID());

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse();
      const obj = typeof body === 'string' ? { message: body } : (body as Record<string, unknown>);
      return res.status(status).json({
        error_code: obj.error_code ?? HttpStatus[status] ?? 'ERROR',
        message: Array.isArray(obj.message) ? obj.message.join('; ') : (obj.message ?? exception.message),
        field_errors: obj.field_errors ?? [],
        request_id: requestId,
      });
    }

    this.log.error({ err: exception, requestId }, 'Unhandled exception');
    return res.status(500).json({
      error_code: 'INTERNAL_ERROR',
      message: 'Lỗi hệ thống. Vui lòng thử lại hoặc gửi mã yêu cầu cho quản trị viên.',
      field_errors: [],
      request_id: requestId,
    });
  }
}
