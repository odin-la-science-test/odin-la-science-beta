import {
  type CallHandler,
  type ExecutionContext,
  Injectable,
  type NestInterceptor,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import type { Observable } from 'rxjs';

import { DEPRECATED_VERSIONS, type VersionDeprecation } from './deprecated-versions';

/**
 * Emits the deprecation signalling headers for any response served by a
 * deprecated URI API version, per AgDR-0077:
 *
 *  - RFC 9745 `Deprecation: @<unix>` — structured Date field, the `@`-prefixed
 *    Unix timestamp of when the version entered deprecation.
 *  - RFC 8594 `Sunset: <HTTP-date>` — when the version will be removed.
 *  - `Link: <docs>; rel="deprecation"` (and `rel="sunset"` when configured) —
 *    pointing at the migration / sunset documentation.
 *
 * The version is read from the `/api/vN/...` URL segment (URI versioning,
 * AgDR-0077) and looked up in {@link DEPRECATED_VERSIONS}. That map is empty
 * today (v1 is current, NOT deprecated), so this interceptor is a no-op until a
 * version is added there — at which point every response for that version
 * automatically carries the headers. No per-controller change is needed.
 *
 * Mirrors {@link CacheControlInterceptor}: a thin, idempotent response-header
 * interceptor registered globally via `APP_INTERCEPTOR`.
 */
@Injectable()
export class DeprecationHeadersInterceptor implements NestInterceptor {
  /** Matches the `vN` major-version segment of `/api/vN/...`. */
  private static readonly VERSION_RE = /^\/api\/v(\d+)(?:\/|$)/;

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() === 'http') {
      const req = context.switchToHttp().getRequest<Request>();
      const res = context.switchToHttp().getResponse<Response>();
      const version = this.extractVersion(req);
      const deprecation = version !== null ? DEPRECATED_VERSIONS.get(version) : undefined;
      if (deprecation) {
        this.applyHeaders(res, deprecation);
      }
    }
    return next.handle();
  }

  private extractVersion(req: Request): string | null {
    const path = (req.originalUrl ?? req.url ?? '').split('?')[0] ?? '';
    return DeprecationHeadersInterceptor.VERSION_RE.exec(path)?.[1] ?? null;
  }

  private applyHeaders(res: Response, d: VersionDeprecation): void {
    // RFC 9745 — structured Date field: '@' + Unix timestamp (seconds).
    res.setHeader('Deprecation', `@${Math.floor(d.deprecatedSince.getTime() / 1000)}`);
    // RFC 8594 — HTTP-date (RFC 7231). Must not be earlier than Deprecation.
    res.setHeader('Sunset', d.sunset.toUTCString());
    const links = [`<${d.deprecationDocsUrl}>; rel="deprecation"`];
    if (d.sunsetDocsUrl) {
      links.push(`<${d.sunsetDocsUrl}>; rel="sunset"`);
    }
    res.setHeader('Link', links.join(', '));
  }
}
