import { createHash } from 'node:crypto';

import {
  BadRequestException,
  type CallHandler,
  ConflictException,
  type ExecutionContext,
  Injectable,
  type NestInterceptor,
  UnprocessableEntityException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request, Response } from 'express';
import { catchError, from, type Observable, of, switchMap, tap, throwError } from 'rxjs';

import type { AuthUser } from '../../auth/jwt.strategy';
import { type ClaimOutcome, IdempotencyStore } from './idempotency.store';
import { IDEMPOTENT_KEY, type IdempotentMeta } from './idempotent.decorator';

const MAX_KEY_LENGTH = 255;

/**
 * Enforces `Idempotency-Key` semantics on handlers annotated with `@Idempotent` (AgDR-0078).
 * Registered globally but a no-op on undecorated routes. Missing key → 400; same key+body
 * in flight → 409; same key, different body → 422; completed → replay the stored status+body;
 * first call → execute, then capture the response on `finish` (the point Nest has set the
 * final status code, e.g. 201 for POST).
 */
@Injectable()
export class IdempotencyInterceptor implements NestInterceptor {
  constructor(
    private readonly store: IdempotencyStore,
    private readonly reflector: Reflector,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const meta = this.reflector.get<IdempotentMeta | undefined>(
      IDEMPOTENT_KEY,
      context.getHandler(),
    );
    if (!meta) return next.handle();

    const req = context.switchToHttp().getRequest<Request & { user?: AuthUser }>();
    const res = context.switchToHttp().getResponse<Response>();

    const rawKey = req.headers['idempotency-key'];
    const key = Array.isArray(rawKey) ? rawKey[0] : rawKey;
    if (!key || key.length === 0 || key.length > MAX_KEY_LENGTH) {
      throw new BadRequestException({ code: 'idempotency.key_required' });
    }
    // Decorated routes are auth-guarded; without a user the key cannot be scoped.
    if (!req.user) return next.handle();
    const userId = req.user.id;
    const requestHash = createHash('sha256').update(fingerprintBody(req)).digest('hex');

    return from(
      this.store.claim({
        userId,
        key,
        requestHash,
        ttlSeconds: meta.ttlSeconds,
      }),
    ).pipe(switchMap((outcome) => this.dispatch(outcome, next, res, userId, key)));
  }

  /** Map a claim outcome to its HTTP behaviour. */
  private dispatch(
    outcome: ClaimOutcome,
    next: CallHandler,
    res: Response,
    userId: bigint,
    key: string,
  ): Observable<unknown> {
    switch (outcome.kind) {
      case 'mismatch':
        return throwError(
          () =>
            new UnprocessableEntityException({
              code: 'idempotency.body_mismatch',
            }),
        );
      case 'in_flight':
        return throwError(
          () =>
            new ConflictException({
              code: 'idempotency.in_flight',
              retry_after_seconds: 5,
            }),
        );
      case 'replay':
        res.status(outcome.status);
        return of(outcome.body);
      case 'claimed':
        return this.runAndCapture(next, res, userId, key);
    }
  }

  /** First call: run the handler, capture its response on `finish`, release on error. */
  private runAndCapture(
    next: CallHandler,
    res: Response,
    userId: bigint,
    key: string,
  ): Observable<unknown> {
    return next.handle().pipe(
      tap((body: unknown) => {
        res.once('finish', () => this.persist(userId, key, res, body));
        // AgDR-0078: if the client aborts before the response finishes writing,
        // Node emits 'close' WITHOUT 'finish', so persist() never runs and the
        // key would stay claimed-with-completedAt-null for the full TTL (every
        // retry → 409 in_flight forever). Release the unfinished claim on close
        // so a retry can re-run. `release` is a no-op once completedAt is set
        // (it deletes only completedAt:null rows), so the happy path is unaffected.
        res.once('close', () => {
          if (!res.writableFinished) {
            void this.store.release({ userId, key });
          }
        });
      }),
      catchError((err: unknown) =>
        from(this.store.release({ userId, key })).pipe(switchMap(() => throwError(() => err))),
      ),
    );
  }

  private persist(userId: bigint, key: string, res: Response, body: unknown): void {
    // Captured here because only on `finish` has Nest set the final status (e.g. 201).
    void this.store.complete({ userId, key, status: res.statusCode, body });
  }
}

/**
 * Body fingerprint for the AgDR-0078 dedup hash (§5: SHA-256 of the canonicalized body).
 *
 * The IdempotencyInterceptor is global, so it runs BEFORE a route-scoped
 * `AnyFilesInterceptor`/multer has parsed a `multipart/form-data` request — at that
 * point `req.body` is still `undefined`. `canonicalize(undefined)` returns the JS value
 * `undefined` (since `JSON.stringify(undefined) === undefined`), and
 * `createHash().update(undefined)` throws a `TypeError`, which the global filter surfaces
 * as a 500 on EVERY multipart send/reply (#737). Multipart fields are not visible here,
 * so body-fingerprinting cannot apply: dedup degrades to key-scoped (per-user
 * `Idempotency-Key`), which is the safe, IETF-draft-aligned behaviour for a body the
 * server cannot yet read. A stable content-type surrogate keeps the hash deterministic so
 * a genuine retry of the same key still replays/conflicts as designed.
 */
function fingerprintBody(req: Request): string {
  const contentType = req.headers['content-type'] ?? '';
  if (contentType.includes('multipart/form-data')) {
    return 'multipart/form-data';
  }
  return canonicalize(req.body);
}

/** Stable JSON for body fingerprinting: object keys sorted recursively, no whitespace. */
function canonicalize(value: unknown): string {
  // `JSON.stringify(undefined)` is `undefined` (not a string); coerce to a stable token so
  // the hash input is always a string and `createHash().update(...)` never throws (#737).
  return JSON.stringify(sortKeys(value)) ?? 'null';
}

function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value !== null && typeof value === 'object') {
    const source = value as Record<string, unknown>;
    return Object.keys(source)
      .sort((a, b) => a.localeCompare(b))
      .reduce<Record<string, unknown>>((acc, k) => {
        acc[k] = sortKeys(source[k]);
        return acc;
      }, {});
  }
  return value;
}
