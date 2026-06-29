import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import type { Observable } from 'rxjs';

import { PresenceService } from '../../modules/presence/presence.service';

@Injectable()
export class PresenceInterceptor implements NestInterceptor {
  constructor(private readonly presenceService: PresenceService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<{ user?: { id?: number } }>();
    const userId = request.user?.id;
    if (userId) {
      void this.presenceService.touch(BigInt(userId));
    }
    return next.handle();
  }
}
