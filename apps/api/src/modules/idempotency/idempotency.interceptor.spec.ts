import {
  BadRequestException,
  type CallHandler,
  ConflictException,
  type ExecutionContext,
  UnprocessableEntityException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { firstValueFrom, type Observable, of, throwError } from 'rxjs';

import { IdempotencyInterceptor } from './idempotency.interceptor';
import type { IdempotencyStore } from './idempotency.store';

// AgDR-0078 — HTTP semantics of the interceptor with a mocked store: header validation,
// status-code mapping (400/409/422/replay), and the first-call capture-on-finish path.

interface MockRes {
  statusCode: number;
  writableFinished: boolean;
  status: jest.Mock;
  once: jest.Mock;
  fire: (event: string) => void;
}

function makeRes(): MockRes {
  const listeners: Record<string, () => void> = {};
  const res: MockRes = {
    statusCode: 201,
    writableFinished: false,
    status: jest.fn(function (this: MockRes, code: number) {
      this.statusCode = code;
      return this;
    }),
    once: jest.fn((event: string, cb: () => void) => {
      listeners[event] = cb;
    }),
    fire: (event: string) => {
      // Mirror Node: once the response 'finish'es, writableFinished flips true.
      if (event === 'finish') res.writableFinished = true;
      listeners[event]?.();
    },
  };
  return res;
}

function makeReq(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    method: 'POST',
    headers: { 'idempotency-key': 'key-1' },
    body: { a: 1 },
    user: { id: 42n },
    ...overrides,
  };
}

function ctx(req: unknown, res: unknown): ExecutionContext {
  return {
    getHandler: () => () => undefined,
    switchToHttp: () => ({ getRequest: () => req, getResponse: () => res }),
  } as unknown as ExecutionContext;
}

const next = (value: unknown): CallHandler => ({ handle: () => of(value) });

describe('IdempotencyInterceptor', () => {
  let store: jest.Mocked<Pick<IdempotencyStore, 'claim' | 'complete' | 'release'>>;
  let reflector: Reflector;
  let interceptor: IdempotencyInterceptor;

  beforeEach(() => {
    store = {
      claim: jest.fn(),
      complete: jest.fn().mockResolvedValue(undefined),
      release: jest.fn().mockResolvedValue(undefined),
    };
    reflector = new Reflector();
    jest.spyOn(reflector, 'get').mockReturnValue({ ttlSeconds: 3600 });
    interceptor = new IdempotencyInterceptor(store, reflector);
  });

  it('passes through when the handler is not @Idempotent', async () => {
    jest.spyOn(reflector, 'get').mockReturnValue(undefined);
    const out = await firstValueFrom(interceptor.intercept(ctx(makeReq(), makeRes()), next('ok')));
    expect(out).toBe('ok');
    expect(store.claim).not.toHaveBeenCalled();
  });

  it('throws 400 with the idempotency.key_required code when the Idempotency-Key header is missing', () => {
    let err: unknown;
    try {
      interceptor.intercept(ctx(makeReq({ headers: {} }), makeRes()), next('x'));
    } catch (e) {
      err = e;
    }
    expect(err).toBeInstanceOf(BadRequestException);
    // The discriminator must travel on `code` — GlobalExceptionFilter discards `error` (#782).
    expect((err as BadRequestException).getResponse()).toMatchObject({
      code: 'idempotency.key_required',
    });
  });

  it('replays a completed response with its stored status', async () => {
    store.claim.mockResolvedValue({
      kind: 'replay',
      status: 200,
      body: { cached: true },
    });
    const res = makeRes();
    const out = await firstValueFrom(interceptor.intercept(ctx(makeReq(), res), next('fresh')));
    expect(out).toEqual({ cached: true });
    expect(res.status).toHaveBeenCalledWith(200);
  });

  it('throws 409 with the idempotency.in_flight code when a duplicate is in flight', async () => {
    store.claim.mockResolvedValue({ kind: 'in_flight' });
    const err = await firstValueFrom(
      interceptor.intercept(ctx(makeReq(), makeRes()), next('x')),
    ).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ConflictException);
    expect((err as ConflictException).getResponse()).toMatchObject({
      code: 'idempotency.in_flight',
      retry_after_seconds: 5,
    });
  });

  it('throws 422 with the idempotency.body_mismatch code when the same key carries a different body', async () => {
    store.claim.mockResolvedValue({ kind: 'mismatch' });
    const err = await firstValueFrom(
      interceptor.intercept(ctx(makeReq(), makeRes()), next('x')),
    ).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(UnprocessableEntityException);
    expect((err as UnprocessableEntityException).getResponse()).toMatchObject({
      code: 'idempotency.body_mismatch',
    });
  });

  it('first call: runs the handler, then captures the response on finish', async () => {
    store.claim.mockResolvedValue({ kind: 'claimed' });
    const res = makeRes();
    const out = await firstValueFrom(
      interceptor.intercept(ctx(makeReq(), res), next({ created: 1 })),
    );
    expect(out).toEqual({ created: 1 });
    expect(store.complete).not.toHaveBeenCalled();
    res.fire('finish');
    expect(store.complete).toHaveBeenCalledWith({
      userId: 42n,
      key: 'key-1',
      status: 201,
      body: { created: 1 },
    });
  });

  it('first call: releases the lock if the client aborts before finish (close without finish)', async () => {
    store.claim.mockResolvedValue({ kind: 'claimed' });
    const res = makeRes();
    await firstValueFrom(interceptor.intercept(ctx(makeReq(), res), next({ created: 1 })));
    // Client disconnects mid-write: Node emits 'close' with writableFinished=false.
    res.fire('close');
    expect(store.complete).not.toHaveBeenCalled();
    expect(store.release).toHaveBeenCalledWith({ userId: 42n, key: 'key-1' });
  });

  it('first call: does NOT release on close once the response has finished', async () => {
    store.claim.mockResolvedValue({ kind: 'claimed' });
    const res = makeRes();
    await firstValueFrom(interceptor.intercept(ctx(makeReq(), res), next({ created: 1 })));
    res.fire('finish');
    res.fire('close');
    expect(store.complete).toHaveBeenCalledTimes(1);
    expect(store.release).not.toHaveBeenCalled();
  });

  it('first call: releases the lock if the handler throws', async () => {
    store.claim.mockResolvedValue({ kind: 'claimed' });
    const failing: CallHandler = {
      handle: (): Observable<unknown> => throwError(() => new Error('boom')),
    };
    await expect(
      firstValueFrom(interceptor.intercept(ctx(makeReq(), makeRes()), failing)),
    ).rejects.toThrow('boom');
    expect(store.release).toHaveBeenCalledWith({ userId: 42n, key: 'key-1' });
  });

  // #737 — a multipart/form-data request reaches the global interceptor BEFORE multer has
  // parsed it, so `req.body` is undefined. The interceptor must not throw on the body hash.
  describe('multipart/form-data body (unpopulated at interceptor time, #737)', () => {
    function multipartReq(): Record<string, unknown> {
      // What the request looks like when the global IdempotencyInterceptor runs ahead of
      // the route-scoped AnyFilesInterceptor: a valid key, a multipart content-type, no body.
      return makeReq({
        headers: { 'idempotency-key': 'key-1', 'content-type': 'multipart/form-data; boundary=x' },
        body: undefined,
      });
    }

    it('does not throw (no 500) when the multipart body is unpopulated', async () => {
      store.claim.mockResolvedValue({ kind: 'claimed' });
      const out = await firstValueFrom(
        interceptor.intercept(ctx(multipartReq(), makeRes()), next({ created: 1 })),
      );
      expect(out).toEqual({ created: 1 });
      // The request is still claimed: dedup degrades to key-scoped, it is not skipped.
      expect(store.claim).toHaveBeenCalledTimes(1);
    });

    it('hashes a stable surrogate so the same multipart key still dedupes', async () => {
      store.claim.mockResolvedValue({ kind: 'claimed' });
      await firstValueFrom(
        interceptor.intercept(ctx(multipartReq(), makeRes()), next({ created: 1 })),
      );
      const firstHash = store.claim.mock.calls[0]![0].requestHash;

      store.claim.mockClear();
      await firstValueFrom(
        interceptor.intercept(ctx(multipartReq(), makeRes()), next({ created: 1 })),
      );
      const secondHash = store.claim.mock.calls[0]![0].requestHash;

      expect(firstHash).toEqual(secondHash);
      expect(firstHash).toMatch(/^[0-9a-f]{64}$/); // a real sha256, not a thrown error
    });
  });

  // Regression for the exact crash mechanism: a JSON route whose body is somehow absent
  // must hash to a stable token rather than throw `TypeError: "data" must be a string`.
  it('does not throw when a non-multipart body is undefined', async () => {
    store.claim.mockResolvedValue({ kind: 'claimed' });
    const req = makeReq({ headers: { 'idempotency-key': 'key-1' }, body: undefined });
    const out = await firstValueFrom(interceptor.intercept(ctx(req, makeRes()), next({ ok: 1 })));
    expect(out).toEqual({ ok: 1 });
    expect(store.claim.mock.calls[0]![0].requestHash).toMatch(/^[0-9a-f]{64}$/);
  });
});
