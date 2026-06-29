import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { toJsonSafe } from '../../common/json-bigint';
import { PrismaService } from '../../prisma/prisma.service';

/** Result of attempting to claim an (userId, key) pair for a fresh request. */
export type ClaimOutcome =
  | { kind: 'claimed' }
  | { kind: 'in_flight' }
  | { kind: 'mismatch' }
  | { kind: 'replay'; status: number; body: unknown };

/**
 * Postgres-backed idempotency store (AgDR-0078, Brandur Leach pattern). Postgres (not
 * Valkey) so the dedup record can ride the same connection as the business write and a
 * crash cannot leave a captured response without its side effect. Keys are scoped per
 * user (OLS single-tenant adaptation of the paved-road per-account scope).
 */
@Injectable()
export class IdempotencyStore {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Atomically claim (userId, key) via the unique constraint. First use → `claimed`.
   * Otherwise classify the existing row: different request body → `mismatch` (422);
   * claimed-but-unfinished → `in_flight` (409); completed within TTL → `replay`.
   * A row past its TTL is reset and treated as a fresh request (Stripe sunset pattern).
   */
  async claim(args: {
    userId: bigint;
    key: string;
    requestHash: string;
    ttlSeconds: number;
  }): Promise<ClaimOutcome> {
    const now = new Date();
    const expiresAt = new Date(now.getTime() + args.ttlSeconds * 1000);
    try {
      await this.prisma.idempotencyKey.create({
        data: {
          userId: args.userId,
          key: args.key,
          requestHash: args.requestHash,
          lockedAt: now,
          expiresAt,
        },
      });
      return { kind: 'claimed' };
    } catch (e) {
      if (!(e instanceof Prisma.PrismaClientKnownRequestError) || e.code !== 'P2002') {
        throw e;
      }
      const existing = await this.prisma.idempotencyKey.findUnique({
        where: { userId_key: { userId: args.userId, key: args.key } },
      });
      // Raced with a concurrent delete (cleanup / release) — let the caller proceed.
      if (!existing) return { kind: 'claimed' };

      if (existing.expiresAt.getTime() <= now.getTime()) {
        return this.reclaimExpired(args, now, expiresAt);
      }
      return this.classifyExisting(existing, args.requestHash);
    }
  }

  /**
   * AgDR-0078 §8 "Atomic insert with unique constraint": the fresh-claim path is
   * atomic via the unique insert; the TTL-expired reclaim must be equally atomic,
   * else two concurrent retries of the same sunset key both read expiresAt<=now
   * and both reset+execute. A conditional `updateMany` guarded by `expiresAt <=
   * now` is a single-statement compare-and-swap: exactly one request flips the
   * row (count === 1) and claims it; the loser (count === 0) re-reads and
   * classifies the now-fresh row like any in-TTL claim.
   */
  private async reclaimExpired(
    args: { userId: bigint; key: string; requestHash: string },
    now: Date,
    expiresAt: Date,
  ): Promise<ClaimOutcome> {
    const { count } = await this.prisma.idempotencyKey.updateMany({
      where: { userId: args.userId, key: args.key, expiresAt: { lte: now } },
      data: {
        requestHash: args.requestHash,
        responseStatus: null,
        responseBody: Prisma.DbNull,
        lockedAt: now,
        completedAt: null,
        expiresAt,
      },
    });
    if (count === 1) return { kind: 'claimed' };
    const fresh = await this.prisma.idempotencyKey.findUnique({
      where: { userId_key: { userId: args.userId, key: args.key } },
    });
    if (!fresh) return { kind: 'claimed' };
    return this.classifyExisting(fresh, args.requestHash);
  }

  /** Classify an in-TTL existing row against the incoming request hash. */
  private classifyExisting(
    row: {
      requestHash: string;
      completedAt: Date | null;
      responseStatus: number | null;
      responseBody: unknown;
    },
    requestHash: string,
  ): ClaimOutcome {
    if (row.requestHash !== requestHash) return { kind: 'mismatch' };
    if (row.completedAt === null) return { kind: 'in_flight' };
    return {
      kind: 'replay',
      status: row.responseStatus ?? 200,
      body: row.responseBody,
    };
  }

  /** Persist the captured response so future duplicates replay it. */
  async complete(args: {
    userId: bigint;
    key: string;
    status: number;
    body: unknown;
  }): Promise<void> {
    // BigInt ids → lossless strings via the shared toJsonSafe (matching how the API
    // serializes ids on a fresh response, so a replay is byte-equivalent). A `undefined`
    // body (e.g. a 204) is stored as DB NULL.
    const responseBody: Prisma.InputJsonValue | typeof Prisma.DbNull =
      args.body === undefined ? Prisma.DbNull : (toJsonSafe(args.body) as Prisma.InputJsonValue);
    await this.prisma.idempotencyKey.update({
      where: { userId_key: { userId: args.userId, key: args.key } },
      data: {
        responseStatus: args.status,
        responseBody,
        completedAt: new Date(),
      },
    });
  }

  /** Release a claimed-but-unfinished key (the handler threw) so a retry can re-run. */
  async release(args: { userId: bigint; key: string }): Promise<void> {
    await this.prisma.idempotencyKey.deleteMany({
      where: { userId: args.userId, key: args.key, completedAt: null },
    });
  }

  /** Delete expired keys. Driven by the nightly cleanup scheduler. */
  async purgeExpired(now: Date = new Date()): Promise<number> {
    const { count } = await this.prisma.idempotencyKey.deleteMany({
      where: { expiresAt: { lt: now } },
    });
    return count;
  }
}
