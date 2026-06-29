import { Injectable } from '@nestjs/common';
import type { AuditLog } from '@prisma/client';

import { PrismaService } from '../../prisma/prisma.service';

/**
 * AgDR-LOCAL-0032 / AgDR-0225 — the Activity (audit-trail) overlay: a read-model
 * projection over the immutable AuditLog (AgDR-0136), keyed on the LOCAL-0008
 * `(entityType, entityId)` morph reference. Owns no write-model. The entity-grained
 * rows are written by `BaseCollectionService.recordActivity` at mutation time.
 */
@Injectable()
export class ActivityService {
  constructor(private readonly prisma: PrismaService) {}

  /** The audit trail of one entity, scoped to the requesting user's own actions. */
  async findForEntity(entityType: string, entityId: string, actorId: bigint): Promise<AuditLog[]> {
    // PREFER the canonical entity-grained trail (`BaseCollectionService.recordActivity`,
    // `<slug>.<verb>`). Only when a module has NOT adopted the base yet (no entity-grained
    // rows) fall back to the request-grained `AuditLogInterceptor` entries (plural route
    // segment). So a migrated module shows a clean trail with NO duplicate raw-HTTP rows,
    // while an un-migrated module still shows something — the LOCAL-0032 incremental
    // migration: each module auto-cleans the moment it records entity-grained activity.
    const entityGrained = await this.prisma.auditLog.findMany({
      where: { targetType: entityType, targetId: entityId, actorId },
      orderBy: { occurredAt: 'desc' },
      take: 100,
    });
    if (entityGrained.length > 0) return entityGrained;

    return this.prisma.auditLog.findMany({
      where: {
        targetType: this.pluralizeSlug(entityType),
        targetId: entityId,
        actorId,
      },
      orderBy: { occurredAt: 'desc' },
      take: 100,
    });
  }

  /** Best-effort English pluralisation of an entity slug → its route segment. */
  private pluralizeSlug(slug: string): string {
    if (slug.endsWith('s')) return slug;
    if (slug.endsWith('y')) return `${slug.slice(0, -1)}ies`;
    return `${slug}s`;
  }
}
