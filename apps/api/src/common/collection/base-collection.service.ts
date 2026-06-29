import { Logger, NotFoundException } from '@nestjs/common';

import { type AuditService } from '../audit/audit.service';

/**
 * Minimal Prisma model-delegate surface the lifecycle operations use. Any Prisma
 * delegate whose model carries the `deletedAt` soft-delete column + the owning-org
 * column satisfies it structurally — a subclass binds it directly
 * (`get delegate() { return this.prisma.<model>; }`).
 */
export interface CollectionDelegate {
  findFirst(args: { where: Record<string, unknown> }): Promise<{ id: bigint } | null>;
  updateMany(args: {
    where: Record<string, unknown>;
    data: { deletedAt: Date | null };
  }): Promise<{ count: number }>;
}

/**
 * AgDR-LOCAL-0032 / AgDR-0225 — shared CRUD-lifecycle base for `kind:'product'`
 * modules (GoF Template Method over the AgDR-0067 service layer).
 *
 * Per AgDR-LOCAL-0038, lab/compliance records are **organisation-owned**: bulk
 * lifecycle operations scope by the OWNING lab ({@link orgField} = `organizationId`),
 * NOT by the individual author — so a record survives the author leaving and is
 * visible to the whole lab (ALCOA+ Enduring/Available). The acting **user** is still
 * recorded as the audit actor (Attributable) and stamped as `createdById` by the
 * subclass on create. Isolation is CASL + org-scoped `where` (AgDR-0135; tenant-RLS
 * is N/A for OLS), never a flat owner filter.
 *
 * A subclass binds its Prisma delegate ({@link delegate}) and its morph-map entity
 * slug ({@link entityType}, LOCAL-0008) and gets org-scoped bulk soft-delete /
 * restore for free. Per-item `create`/`update`/`delete`/`restore` stay in the
 * subclass; they call {@link recordActivity} to contribute the entity-grained trail.
 */
export abstract class BaseCollectionService {
  /** The Prisma model delegate, e.g. `this.prisma.note`. */
  protected abstract readonly delegate: CollectionDelegate;
  /** Morph-map entity slug (LOCAL-0008), e.g. `'note'` — the audit `targetType`. */
  protected abstract readonly entityType: string;
  /** Owning-org scoping column (override only when it is not `organizationId`). */
  protected readonly orgField: string = 'organizationId';

  private readonly auditLogger = new Logger(BaseCollectionService.name);

  protected constructor(protected readonly audit: AuditService) {}

  /**
   * Record one audit entry (AgDR-0136). The actor is the acting **user**
   * (Attributable), even though the record is owned by the org. Per-entity ops
   * pass the entity id as `targetId`; bulk ops pass `targetId = null` and put the
   * id set in the structured `payload` (#196) — never a comma-joined targetId.
   *
   * Fire-and-forget-safe (#197): a failed audit write must never break the
   * mutation that already committed — it is logged, not thrown.
   */
  protected async recordActivity(
    action: string,
    actorUserId: bigint,
    targetId: string | null,
    payload?: Record<string, unknown>,
    // Owning lab for the AgDR-LOCAL-0040 org-scoped audit-review (#478). Optional
    // during the incremental retrofit — base delete/restore paths pass it now.
    organizationId?: bigint,
  ): Promise<void> {
    try {
      await this.audit.record({
        actorId: actorUserId,
        actorType: 'user',
        action: `${this.entityType}.${action}`,
        targetType: this.entityType,
        targetId,
        payload,
        organizationId: organizationId ?? null,
      });
    } catch (err) {
      this.auditLogger.warn(
        `audit write failed for ${this.entityType}.${action}: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  /** Bulk soft-delete (org-scoped). Returns the affected count. */
  async batchDelete(ids: bigint[], organizationId: bigint, actorUserId: bigint): Promise<number> {
    const { count } = await this.delegate.updateMany({
      where: { id: { in: ids }, [this.orgField]: organizationId, deletedAt: null },
      data: { deletedAt: new Date() },
    });
    // One audit row for the batch, with the id set in a structured payload (#196).
    if (count > 0) {
      await this.recordActivity(
        'batchDelete',
        actorUserId,
        null,
        { ids: ids.map(String), affected: count },
        organizationId,
      );
    }
    return count;
  }

  /** Bulk restore of soft-deleted rows (org-scoped). Returns the affected count. */
  async batchRestore(ids: bigint[], organizationId: bigint, actorUserId: bigint): Promise<number> {
    const { count } = await this.delegate.updateMany({
      where: {
        id: { in: ids },
        [this.orgField]: organizationId,
        deletedAt: { not: null },
      },
      data: { deletedAt: null },
    });
    if (count > 0) {
      await this.recordActivity(
        'batchRestore',
        actorUserId,
        null,
        { ids: ids.map(String), affected: count },
        organizationId,
      );
    }
    return count;
  }

  /** Org-scoped single soft-delete helper (subclasses may use it for `delete`). */
  protected async softDeleteOne(
    id: bigint,
    organizationId: bigint,
    actorUserId: bigint,
  ): Promise<void> {
    const found = await this.delegate.findFirst({
      where: { id, [this.orgField]: organizationId, deletedAt: null },
    });
    if (!found) throw new NotFoundException(`${this.entityType} ${id} not found`);
    await this.delegate.updateMany({
      where: { id, [this.orgField]: organizationId, deletedAt: null },
      data: { deletedAt: new Date() },
    });
    await this.recordActivity('delete', actorUserId, String(id), undefined, organizationId);
  }
}
