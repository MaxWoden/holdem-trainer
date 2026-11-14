import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { finalize } from 'rxjs';

@Injectable()
export class TimingInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler) {
    const started = Date.now();
    const handler = context.getHandler().name;

    return next.handle().pipe(
      finalize(() => console.log(`${handler}: ${Date.now() - started} ms`)),
    );
  }
}