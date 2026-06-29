import {
  CallHandler,
  ExecutionContext,
  HttpException,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import type { Request } from 'express';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';
import { Observable, tap } from 'rxjs';

import { AuditService } from '../audit/audit.service';

/**
 * Audit logging interceptor.
 * Immutable audit trail of every HTTP request.
 *
 * Structured JSON log (Pino):
 *   method, path, statusCode, userId, ip, duration (ms)
 *
 * GET requests on non-sensitive endpoints are logged too, for a complete trail.
 * Secrets are never included (the request body is not logged — already handled by
 * the Pino redact in app.module).
 */
@Injectable()
export class AuditLogInterceptor implements NestInterceptor {
  constructor(
    @InjectPinoLogger(AuditLogInterceptor.name)
    private readonly logger: PinoLogger,
    private readonly audit: AuditService,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const ctx = context.switchToHttp();
    const request = ctx.getRequest<Request>();
    const startAt = Date.now();

    const method = request.method;
    const path = request.url?.split('?')[0] ?? '';
    // AgDR-0136 evidentiary integrity: the deployment is a single trusted proxy
    // hop (Caddy → API). Caddy APPENDS the real client IP as the *rightmost*
    // X-Forwarded-For entry; any leftmost entries are client-controlled and
    // spoofable. Take the last entry so a forged inbound XFF header cannot
    // poison the actor IP recorded in the immutable audit_log.
    const forwardedFor = request.headers['x-forwarded-for'];
    let forwardedChain: string | undefined;
    if (typeof forwardedFor === 'string') {
      forwardedChain = forwardedFor;
    } else if (Array.isArray(forwardedFor)) {
      forwardedChain = forwardedFor[forwardedFor.length - 1];
    }
    const lastForwarded = forwardedChain
      ?.split(',')
      .map((entry) => entry.trim())
      .filter((entry) => entry.length > 0)
      .at(-1);
    const ip = lastForwarded ?? request.ip ?? 'unknown';

    return next.handle().pipe(
      tap({
        next: () => {
          const response = ctx.getResponse<{ statusCode: number }>();
          const statusCode = response.statusCode;
          const duration = Date.now() - startAt;
          const userId = this.extractUserId(request.user);

          this.logger.info(
            {
              audit: true,
              method,
              path,
              statusCode,
              userId,
              ip,
              duration,
            },
            'audit',
          );

          this.recordMutation(request, method, path, statusCode, ip);
        },
        error: (err: unknown) => {
          // Errors are already logged by GlobalExceptionFilter. We still record
          // the mutating op in the immutable audit trail (#198): a failed
          // POST/PUT/PATCH/DELETE (e.g. 403/409/500) is evidence too — only the
          // success path used to reach recordMutation, so denied/failed mutations
          // were invisible in the audit_log. Derive the HTTP status from the
          // thrown error (HttpException carries it; anything else is a 500).
          const statusCode = err instanceof HttpException ? err.getStatus() : 500;
          const duration = Date.now() - startAt;
          const userId = this.extractUserId(request.user);

          this.logger.info(
            {
              audit: true,
              method,
              path,
              statusCode,
              userId,
              ip,
              duration,
              error: true,
            },
            'audit_error',
          );

          this.recordMutation(request, method, path, statusCode, ip);
        },
      }),
    );
  }

  private extractUserId(
    user: { isGuest?: boolean; guestId?: string; id?: bigint | number } | undefined,
  ): string | null {
    if (!user) return null;
    if (user.isGuest === true) return `guest:${user.guestId ?? 'unknown'}`;
    if (user.id != null) return String(user.id);
    return null;
  }

  /**
   * AgDR-0136 — record mutating requests (POST/PUT/PATCH/DELETE) to the
   * immutable audit log. Fire-and-forget: an audit failure must never break the
   * request (it is logged, not thrown).
   */
  private recordMutation(
    request: Request,
    method: string,
    path: string,
    statusCode: number,
    ip: string,
  ): void {
    if (method !== 'POST' && method !== 'PUT' && method !== 'PATCH' && method !== 'DELETE') {
      return;
    }
    const user = request.user as
      | { isGuest?: boolean; guestId?: string; id?: bigint | number }
      | undefined;
    const isGuest = user?.isGuest === true;
    let actorId: bigint | null = null;
    let actorType = 'system';
    if (isGuest) {
      actorType = 'guest';
    } else if (user?.id != null) {
      actorId = BigInt(user.id);
      actorType = 'user';
    }
    const segment = path.replace(/^\/api\/v\d+\//, '').split('/')[0] ?? '';
    const resource = segment.length > 0 ? segment : null;
    const params = (request.params ?? {}) as Record<string, string>;
    const userAgent = request.headers['user-agent'];
    void this.audit
      .record({
        actorId,
        actorType,
        action: `${method} ${path}`,
        targetType: resource,
        targetId: params.id ?? null,
        payload: {
          statusCode,
          ...(isGuest && user?.guestId ? { guestId: user.guestId } : {}),
        },
        ipAddress: ip,
        userAgent: typeof userAgent === 'string' ? userAgent : null,
      })
      .catch((err: unknown) => {
        this.logger.error({ err, action: `${method} ${path}` }, 'audit_record_failed');
      });
  }
}
