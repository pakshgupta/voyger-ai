import {
  Injectable,
  UnauthorizedException,
  type CallHandler,
  type ExecutionContext,
  type NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { catchError, from, switchMap, throwError, type Observable } from 'rxjs';
import type { AuthUser } from 'src/modules/auth/interfaces/auth-user.interface';
import { AiQuotaService } from './ai-quota.service';
import { USES_AI } from './uses-ai.decorator';

/**
 * For routes marked @UsesAi(): takes one AI use before the handler runs, and
 * gives it back if the handler fails for any reason (bad input, not found,
 * the model being down): a use is only spent on an answer.
 */
@Injectable()
export class AiQuotaInterceptor implements NestInterceptor {
  constructor(
    private readonly reflector: Reflector,
    private readonly quota: AiQuotaService,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const marked = this.reflector.getAllAndOverride<boolean>(USES_AI, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!marked) return next.handle();

    const user = context.switchToHttp().getRequest<Request>().user as
      AuthUser | undefined;
    // Marked routes sit behind the JWT guard; refuse rather than run free.
    if (!user?.id) throw new UnauthorizedException();

    return from(this.quota.consume(user.id)).pipe(
      switchMap((charge) =>
        next
          .handle()
          .pipe(
            catchError((error: unknown) =>
              from(this.quota.refund(charge)).pipe(
                switchMap(() => throwError(() => error)),
              ),
            ),
          ),
      ),
    );
  }
}
