import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
} from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';

@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
  constructor(private readonly adapterHost: HttpAdapterHost) {}

  catch(exception: HttpException, host: ArgumentsHost) {
    const statusCode = exception.getStatus();
    const body = exception.getResponse();

    const message =
      typeof body === 'string'
        ? body
        : 'message' in body
          ? body.message
          : exception.message;

    const messages = Array.isArray(message)
      ? message.map(String)
      : [String(message)];

    this.adapterHost.httpAdapter.reply(
      host.switchToHttp().getResponse(),
      { statusCode, messages },
      statusCode,
    );
  }
}