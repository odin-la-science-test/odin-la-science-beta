import { Test, type TestingModule } from '@nestjs/testing';

import { startTestPostgres, type TestPostgresHandle } from '../../../test/helpers/test-postgres';
import { PrismaService } from '../../prisma/prisma.service';
import { IdempotencyStore } from './idempotency.store';

// AgDR-0078 — exercises the Postgres-backed claim/complete/release/replay logic against
// a real database (the unique-constraint race is the load-bearing behaviour, untestable
// with a mock). Mirrors the testcontainers harness used by the other *.service.spec.ts.

describe('IdempotencyStore (integration)', () => {
  let pg: TestPostgresHandle;
  let store: IdempotencyStore;
  let prisma: PrismaService;

  const userId = 42n;
  const key = 'idem-key-1';
  const hashA = 'a'.repeat(64);
  const hashB = 'b'.repeat(64);

  beforeAll(async () => {
    pg = await startTestPostgres();

    const module: TestingModule = await Test.createTestingModule({
      providers: [IdempotencyStore, PrismaService],
    }).compile();
    store = module.get(IdempotencyStore);
    prisma = module.get(PrismaService);
    await prisma.onModuleInit();
  }, 120_000);

  afterAll(async () => {
    await prisma?.onApplicationShutdown();
    await pg.cleanup();
  }, 60_000);

  afterEach(async () => {
    await prisma.idempotencyKey.deleteMany();
  });

  it('claims a fresh key', async () => {
    await expect(
      store.claim({ userId, key, requestHash: hashA, ttlSeconds: 3600 }),
    ).resolves.toEqual({ kind: 'claimed' });
  });

  it('returns in_flight for a claimed-but-unfinished duplicate (same body)', async () => {
    await store.claim({ userId, key, requestHash: hashA, ttlSeconds: 3600 });
    await expect(
      store.claim({ userId, key, requestHash: hashA, ttlSeconds: 3600 }),
    ).resolves.toEqual({ kind: 'in_flight' });
  });

  it('returns mismatch for the same key with a different body', async () => {
    await store.claim({ userId, key, requestHash: hashA, ttlSeconds: 3600 });
    await expect(
      store.claim({ userId, key, requestHash: hashB, ttlSeconds: 3600 }),
    ).resolves.toEqual({ kind: 'mismatch' });
  });

  it('replays a completed response with its status', async () => {
    await store.claim({ userId, key, requestHash: hashA, ttlSeconds: 3600 });
    await store.complete({
      userId,
      key,
      status: 201,
      body: { id: '7', name: 'x' },
    });
    await expect(
      store.claim({ userId, key, requestHash: hashA, ttlSeconds: 3600 }),
    ).resolves.toEqual({
      kind: 'replay',
      status: 201,
      body: { id: '7', name: 'x' },
    });
  });

  it('reclaims an expired key (sunset → fresh request)', async () => {
    await store.claim({ userId, key, requestHash: hashA, ttlSeconds: -1 });
    await expect(
      store.claim({ userId, key, requestHash: hashB, ttlSeconds: 3600 }),
    ).resolves.toEqual({ kind: 'claimed' });
  });

  it('release lets a retry re-claim an unfinished key', async () => {
    await store.claim({ userId, key, requestHash: hashA, ttlSeconds: 3600 });
    await store.release({ userId, key });
    await expect(
      store.claim({ userId, key, requestHash: hashA, ttlSeconds: 3600 }),
    ).resolves.toEqual({ kind: 'claimed' });
  });

  it('release does NOT delete a completed key (replay survives)', async () => {
    await store.claim({ userId, key, requestHash: hashA, ttlSeconds: 3600 });
    await store.complete({ userId, key, status: 200, body: { ok: true } });
    await store.release({ userId, key });
    await expect(
      store.claim({ userId, key, requestHash: hashA, ttlSeconds: 3600 }),
    ).resolves.toMatchObject({ kind: 'replay' });
  });

  it('purgeExpired deletes only expired rows', async () => {
    await store.claim({
      userId,
      key: 'old',
      requestHash: hashA,
      ttlSeconds: -1,
    });
    await store.claim({
      userId,
      key: 'fresh',
      requestHash: hashA,
      ttlSeconds: 3600,
    });
    await expect(store.purgeExpired()).resolves.toBe(1);
    await expect(
      prisma.idempotencyKey.findUnique({
        where: { userId_key: { userId, key: 'fresh' } },
      }),
    ).resolves.not.toBeNull();
  });

  it('stores BigInt response ids as strings so replay is byte-equivalent', async () => {
    await store.claim({ userId, key, requestHash: hashA, ttlSeconds: 3600 });
    await store.complete({
      userId,
      key,
      status: 201,
      body: { id: 9n, nested: { ref: 5n } },
    });
    await expect(
      store.claim({ userId, key, requestHash: hashA, ttlSeconds: 3600 }),
    ).resolves.toEqual({
      kind: 'replay',
      status: 201,
      body: { id: '9', nested: { ref: '5' } },
    });
  });
});
