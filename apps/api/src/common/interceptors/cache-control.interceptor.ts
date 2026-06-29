import {
  type CallHandler,
  type ExecutionContext,
  Injectable,
  type NestInterceptor,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import type { Observable } from 'rxjs';

/**
 * Sets a default `Cache-Control: no-store` on GET responses, per AgDR-0076
 * (every GET must carry an explicit Cache-Control directive — RFC 9111).
 *
 * `no-store` is the safe default for an authenticated, user-scoped API: it keeps
 * PII out of browser / shared-proxy caches (OWASP) and stops heuristic caching
 * of responses that have none set. The SPA caches data client-side via TanStack
 * Query (AgDR-0049), so no useful HTTP caching is lost. A handler serving
 * genuinely cacheable public data may set its own Cache-Control before returning
 * — this interceptor never overwrites an already-set header.
 */
@Injectable()
export class CacheControlInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() === 'http') {
      const req = context.switchToHttp().getRequest<Request>();
      const res = context.switchToHttp().getResponse<Response>();
      if (req.method === 'GET' && !res.getHeader('Cache-Control')) {
        res.setHeader('Cache-Control', 'no-store');
      }
    }
    return next.handle();
  }
}
