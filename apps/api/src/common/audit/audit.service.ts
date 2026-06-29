import { createHash } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

/**
 * AgDR-0136 — immutable, tamper-evident audit log.
 *
 * Each row is chained: `row_hash = sha256(prev_hash || canonical(row))`, where
 * the canonical form is a stable JSON of the row's content. The previous row's
 * `row_hash` becomes this row's `prev_hash`, so deleting or modifying any row
 * breaks the chain at the next row — detectable by {@link verifyChain}. The
 * table itself is append-only (a DB trigger rejects UPDATE/DELETE).
 *
 * Writes are serialized with a transaction-scoped advisory lock so concurrent
 * records cannot read the same tail and fork the chain.
 */
export interface AuditEntry {
  actorId: bigint | null;
  actorType: string; // 'user' | 'guest' | 'system' | 'AI' (AgDR-LOCAL-0043; HUMAN/SYSTEM enum widening deferred — it rewrites hashed rows, needs a DB reset)
  action: string;
  targetType?: string | null;
  targetId?: string | null;
  payload?: Record<string, unknown>;
  ipAddress?: string | null;
  userAgent?: string | null;
  // Owning lab for the org-scoped inspection audit-review (AgDR-LOCAL-0040).
  // PROJECTION metadata, not part of the hash-chain canonical() (see schema).
  organizationId?: bigint | null;
}

// Genesis prev_hash for the first row (64 hex zeros).
const GENESIS_HASH = '0'.repeat(64);
// Constant advisory-lock key scoping the audit chain (arbitrary, stable).
const AUDIT_LOCK_KEY = 0x4f4c5341; // "OLSA"

// Deterministic JSON with recursively sorted object keys. Required because
// Postgres JSONB does NOT preserve key insertion order: a payload hashed at
// write time with plain JSON.stringify would re-serialize differently after a
// JSONB round-trip, breaking verifyChain on any multi-key payload.
function stableStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) {
    return `[${value.map((v) => stableStringify(v)).join(',')}]`;
  }
  const entries = Object.keys(value as Record<string, unknown>)
    // Deterministic code-unit order (NOT localeCompare, which is
    // locale-dependent and would make the hash environment-specific).
    .sort((a, b) => {
      if (a < b) return -1;
      if (a > b) return 1;
      return 0;
    })
    .map((k) => `${JSON.stringify(k)}:${stableStringify((value as Record<string, unknown>)[k])}`);
  return `{${entries.join(',')}}`;
}

/**
 * The field names hashed into each audit row's canonical form — the single source of
 * the AgDR-0136 hash-chain canonical contract. The sealed inspection-evidence bundle
 * (AgDR-LOCAL-0040) imports this to publish the offline rowHash recipe; `canonical()`
 * below is type-checked against it, so adding/removing a hashed field in one place
 * without the other fails compilation instead of silently shipping a wrong formula.
 */
export const CANONICAL_AUDIT_FIELDS = [
  'occurredAt',
  'actorId',
  'actorType',
  'action',
  'targetType',
  'targetId',
  'payload',
  'ipAddress',
  'userAgent',
] as const;

function canonical(occurredAt: Date, entry: AuditEntry): string {
  // Keys are pinned to CANONICAL_AUDIT_FIELDS via the Record type — a drift fails tsc.
  // (Order here is irrelevant: stableStringify sorts keys; output stays byte-identical.)
  const projection: Record<(typeof CANONICAL_AUDIT_FIELDS)[number], unknown> = {
    occurredAt: occurredAt.toISOString(),
    actorId: entry.actorId === null ? null : entry.actorId.toString(),
    actorType: entry.actorType,
    action: entry.action,
    targetType: entry.targetType ?? null,
    targetId: entry.targetId ?? null,
    payload: entry.payload ?? {},
    ipAddress: entry.ipAddress ?? null,
    userAgent: entry.userAgent ?? null,
  };
  return stableStringify(projection);
}

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Append an entry to the immutable audit log, extending the hash chain.
   * Serialized via a transaction-scoped advisory lock.
   */
  async record(entry: AuditEntry): Promise<void> {
    const occurredAt = new Date();
    await this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(${AUDIT_LOCK_KEY})`;
      const last = await tx.auditLog.findFirst({
        orderBy: { id: 'desc' },
        select: { rowHash: true },
      });
      const prevHash = last?.rowHash ?? GENESIS_HASH;
      const rowHash = createHash('sha256')
        .update(`${prevHash}:${canonical(occurredAt, entry)}`)
        .digest('hex');
      await tx.auditLog.create({
        data: {
          occurredAt,
          actorId: entry.actorId,
          actorType: entry.actorType,
          action: entry.action,
          targetType: entry.targetType ?? null,
          targetId: entry.targetId ?? null,
          payload: (entry.payload ?? {}) as Prisma.InputJsonValue,
          ipAddress: entry.ipAddress ?? null,
          userAgent: entry.userAgent ?? null,
          // Scoping metadata only — deliberately NOT fed into canonical()/rowHash.
          organizationId: entry.organizationId ?? null,
          prevHash,
          rowHash,
        },
      });
    });
  }

  /**
   * Walk the chain oldest→newest and recompute each hash. Returns the id of the
   * first row whose hash is inconsistent (tampered / out of order), or null if
   * the whole chain verifies.
   */
  async verifyChain(): Promise<bigint | null> {
    const rows = await this.prisma.auditLog.findMany({
      orderBy: { id: 'asc' },
    });
    let prevHash = GENESIS_HASH;
    for (const row of rows) {
      const expected = createHash('sha256')
        .update(
          `${prevHash}:${canonical(row.occurredAt, {
            actorId: row.actorId,
            actorType: row.actorType,
            action: row.action,
            targetType: row.targetType,
            targetId: row.targetId,
            payload: (row.payload ?? {}) as Record<string, unknown>,
            ipAddress: row.ipAddress,
            userAgent: row.userAgent,
          })}`,
        )
        .digest('hex');
      if (expected !== row.rowHash || row.prevHash !== prevHash) {
        return row.id;
      }
      prevHash = row.rowHash;
    }
    return null;
  }
}
