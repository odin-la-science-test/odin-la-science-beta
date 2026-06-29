import { Injectable } from '@nestjs/common';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';

import { PrismaService } from '../../prisma/prisma.service';
import { EntityExistenceResolver, type ExistenceResult } from './entity-existence.resolver';

/** Per-table outcome of one vacuum pass. */
export interface VacuumTableResult {
  scanned: number;
  vacuumed: number;
  unresolvable: number;
}

/** Full outcome of one vacuum pass, per table + totals. */
export interface VacuumSummary {
  tables: Record<string, VacuumTableResult>;
  totalScanned: number;
  totalVacuumed: number;
  totalUnresolvable: number;
}

/**
 * Minimal structural view of the Prisma delegates the vacuum touches. Each of the
 * 4 metadata tables (Annotation / SignetItem / UserFavorite / ArchiveEntry) shares
 * the `(id, entityType, entityId, deletedAt)` shape, so one routine handles all —
 * the concrete delegates are cast to this interface (a structural narrowing, not
 * `any`).
 */
interface MetadataRow {
  id: bigint;
  entityType: string;
  entityId: bigint;
}

interface MetadataRefDelegate {
  findMany(args: {
    where: { deletedAt: null; id?: { gt: bigint } };
    select: { id: true; entityType: true; entityId: true };
    orderBy: { id: 'asc' };
    take: number;
  }): Promise<MetadataRow[]>;
  updateMany(args: {
    where: { id: { in: bigint[] } };
    data: { deletedAt: Date };
  }): Promise<{ count: number }>;
}

const PAGE_SIZE = 500;

/**
 * Metadata-vacuum core (#110, AgDR-LOCAL-0008 trip-wire b). The cross-module
 * metadata layer holds FK-less `(entityType, entityId)` refs; when a module
 * **hard-deletes** an entity its metadata rows dangle. Nightly, this:
 *   (i)   pages every non-deleted row of the 4 metadata tables,
 *   (ii)  resolves each `(entityType, entityId)` raw existence (cached, so each
 *         distinct entity is checked once across all tables),
 *   (iii) **soft-deletes** (`deletedAt = now`) the rows whose entity is `gone`.
 * It never hard-deletes (preserves the audit trail) and is **fail-closed**: a slug
 * with no existence checker (`unresolvable`) is counted and skipped, never deleted.
 * Idempotent + N-fold-safe (re-running re-soft-deletes nothing new), per AgDR-0071.
 */
@Injectable()
export class MetadataVacuumService {
  /** The 4 FK-less metadata tables, by display name → Prisma delegate. */
  private readonly tables: readonly { name: string; delegate: MetadataRefDelegate }[];

  constructor(
    @InjectPinoLogger(MetadataVacuumService.name)
    private readonly logger: PinoLogger,
    private readonly prisma: PrismaService,
    private readonly existence: EntityExistenceResolver,
  ) {
    const p = this.prisma;
    this.tables = [
      { name: 'annotation', delegate: p.annotation },
      { name: 'signetItem', delegate: p.signetItem },
      { name: 'userFavorite', delegate: p.userFavorite },
      { name: 'archiveEntry', delegate: p.archiveEntry },
    ];
  }

  /** Run one full vacuum pass over all metadata tables. */
  async vacuum(): Promise<VacuumSummary> {
    // Shared across tables: each distinct entity is existence-checked once.
    const cache = new Map<string, ExistenceResult>();
    const summary: VacuumSummary = {
      tables: {},
      totalScanned: 0,
      totalVacuumed: 0,
      totalUnresolvable: 0,
    };

    for (const table of this.tables) {
      const result = await this.vacuumTable(table.delegate, cache);
      summary.tables[table.name] = result;
      summary.totalScanned += result.scanned;
      summary.totalVacuumed += result.vacuumed;
      summary.totalUnresolvable += result.unresolvable;
    }

    this.logger.info(
      `metadata-vacuum: scanned=${summary.totalScanned} vacuumed=${summary.totalVacuumed} ` +
        `unresolvable=${summary.totalUnresolvable} ` +
        Object.entries(summary.tables)
          .map(([t, r]) => `${t}(${r.vacuumed}/${r.scanned})`)
          .join(' '),
    );
    return summary;
  }

  /** Cursor-page one table; soft-delete rows whose target entity is gone. */
  private async vacuumTable(
    delegate: MetadataRefDelegate,
    cache: Map<string, ExistenceResult>,
  ): Promise<VacuumTableResult> {
    const result: VacuumTableResult = { scanned: 0, vacuumed: 0, unresolvable: 0 };
    let cursor: bigint | undefined;

    for (;;) {
      const rows = await delegate.findMany({
        where: { deletedAt: null, ...(cursor === undefined ? {} : { id: { gt: cursor } }) },
        select: { id: true, entityType: true, entityId: true },
        orderBy: { id: 'asc' },
        take: PAGE_SIZE,
      });
      if (rows.length === 0) {
        break;
      }
      cursor = rows[rows.length - 1]!.id;
      result.scanned += rows.length;

      const { goneIds, unresolvable } = await this.classifyPage(rows, cache);
      result.unresolvable += unresolvable;
      if (goneIds.length > 0) {
        const { count } = await delegate.updateMany({
          where: { id: { in: goneIds } },
          data: { deletedAt: new Date() },
        });
        result.vacuumed += count;
      }

      if (rows.length < PAGE_SIZE) {
        break;
      }
    }

    return result;
  }

  /** Resolve each row's target (cached) and split into gone-ids vs unresolvable count. */
  private async classifyPage(
    rows: readonly MetadataRow[],
    cache: Map<string, ExistenceResult>,
  ): Promise<{ goneIds: bigint[]; unresolvable: number }> {
    const goneIds: bigint[] = [];
    let unresolvable = 0;
    for (const row of rows) {
      const verdict = await this.resolveCached(row.entityType, row.entityId, cache);
      if (verdict === 'gone') {
        goneIds.push(row.id);
      } else if (verdict === 'unresolvable') {
        unresolvable += 1;
      }
    }
    return { goneIds, unresolvable };
  }

  /** Raw existence check, memoised per run by `${entityType}:${entityId}`. */
  private async resolveCached(
    entityType: string,
    entityId: bigint,
    cache: Map<string, ExistenceResult>,
  ): Promise<ExistenceResult> {
    const key = `${entityType}:${entityId}`;
    const cached = cache.get(key);
    if (cached !== undefined) {
      return cached;
    }
    const verdict = await this.existence.check(entityType, entityId);
    cache.set(key, verdict);
    return verdict;
  }
}
