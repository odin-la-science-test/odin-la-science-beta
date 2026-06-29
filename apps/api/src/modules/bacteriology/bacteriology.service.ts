import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Bacterium } from '@prisma/client';
import { Prisma } from '@prisma/client';

import {
  CollectionAccessResolver,
  orgOrCollectionScopeMany,
} from '../../common/collection/collection-access.resolver';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateBacteriumDto } from './dto/create-bacterium.dto';
import { IdentifyBacteriumDto } from './dto/identify-bacterium.dto';
import { UpdateBacteriumDto } from './dto/update-bacterium.dto';

interface ScoredBacterium {
  bacterium: Bacterium;
  score: number;
}

/**
 * Resolve an update DTO's `collectionId` into a Prisma data value: `undefined`
 * (field omitted → leave unchanged), `null` (explicitly cleared), or the bigint.
 * Extracted from the `update` data literal to keep it a flat object (no inline
 * nested ternary).
 */
function toCollectionIdUpdate(collectionId: number | null | undefined): bigint | null | undefined {
  if (collectionId === undefined) return undefined;
  return collectionId ? BigInt(collectionId) : null;
}

/**
 * Bacteriology catalog service (AgDR-LOCAL-0046 Stage 1). Reads union the platform
 * reference catalog (a `system:true` collection, read-widened to every org by the
 * access resolver) with the caller org's forked rows; writes are org-scoped and stamp
 * `source='org:<orgId>'`. A REFERENCE row (`source` not `org:*`) is immutable to
 * tenants — editing happens only inside an org's fork. Identification (profile + API
 * code) is scoped to the same viewable set so one org's contributed rows never leak to
 * another org via the identify endpoints.
 */
@Injectable()
export class BacteriologyService {
  /** Catalogue / collection moduleId for bacteriology catalog collections. */
  private readonly moduleKey = 'bacteriology';

  constructor(
    private readonly prisma: PrismaService,
    private readonly collectionAccess: CollectionAccessResolver,
  ) {}

  /** A reference row (curated / public source) is read-only to tenants; only `org:*` rows are editable. */
  private isReferenceRow(source: string): boolean {
    return !source.startsWith('org:');
  }

  /**
   * Filing a bacterium into a collection is a write to that collection's content
   * (AgDR-LOCAL-0023) — require EDITOR-level access. The system catalog is never
   * editable (the resolver blocks it), so a bacterium can only be filed into an org's
   * own fork / collection, never the platform catalog.
   */
  private async assertCollectionAssignable(
    collectionId: number | null | undefined,
    organizationId: bigint,
    userId: bigint,
  ): Promise<void> {
    if (!collectionId) return;
    const allowed = await this.collectionAccess.canEditCollection(BigInt(collectionId), userId, [
      organizationId,
    ]);
    if (!allowed) {
      throw new BadRequestException('Invalid collection');
    }
  }

  async findAll(orgIds: bigint[], userId: bigint, collectionId?: bigint): Promise<Bacterium[]> {
    const viewable = await this.collectionAccess.viewableCollectionIdsForModule(
      userId,
      orgIds,
      this.moduleKey,
    );
    // AgDR-LOCAL-0046: when an active collection is supplied AND viewable, scope the
    // list to it (the two-state catalog view); otherwise the full viewable union.
    const where: Prisma.BacteriumWhereInput =
      collectionId != null && viewable.includes(collectionId)
        ? { deletedAt: null, collectionId }
        : { deletedAt: null, AND: [orgOrCollectionScopeMany(orgIds, viewable)] };
    return this.prisma.bacterium.findMany({
      where,
      orderBy: { species: 'asc' },
    });
  }

  async findById(id: bigint, orgIds: bigint[], userId: bigint): Promise<Bacterium> {
    // Own-row fast-path only when the caller has at least one org; an org-less
    // (guest) reader has no owned rows, so skip it and fall straight to the shared /
    // collection-view fallback (which surfaces the read-widened reference catalog).
    if (orgIds.length > 0) {
      const owned = await this.prisma.bacterium.findFirst({
        where: { id, organizationId: { in: orgIds }, deletedAt: null },
      });
      if (owned) return owned;
    }
    // AgDR-LOCAL-0023 fallback: visible when filed into a collection the caller may
    // view — which, via the resolver's system-widening, includes the reference catalog.
    const shared = await this.prisma.bacterium.findFirst({
      where: { id, deletedAt: null },
    });
    if (
      shared &&
      (await this.collectionAccess.canViewCollection(shared.collectionId, userId, orgIds))
    ) {
      return shared;
    }
    throw new NotFoundException(`Bacterium ${id} not found`);
  }

  async search(query: string, orgIds: bigint[], userId: bigint): Promise<Bacterium[]> {
    const viewable = await this.collectionAccess.viewableCollectionIdsForModule(
      userId,
      orgIds,
      this.moduleKey,
    );
    return this.prisma.bacterium.findMany({
      where: {
        deletedAt: null,
        // AND-composed so the access-scope OR and the text-search filter never merge.
        AND: [
          orgOrCollectionScopeMany(orgIds, viewable),
          { species: { contains: query, mode: 'insensitive' } },
        ],
      },
      orderBy: { species: 'asc' },
    });
  }

  async create(
    dto: CreateBacteriumDto,
    organizationId: bigint,
    userId: bigint,
  ): Promise<Bacterium> {
    await this.assertCollectionAssignable(dto.collectionId, organizationId, userId);
    // Nullable scalar columns are passed straight through: an omitted DTO field is
    // `undefined`, which Prisma stores as NULL for a nullable no-default column — so no
    // per-field `?? null` is needed (and avoids inflating cyclomatic complexity). Only
    // the scalar-list columns (no DB default) need an explicit `[]` fallback.
    return this.prisma.bacterium.create({
      data: {
        // `source` is server-authoritative: an org-created bacterium is always an org
        // contribution, never a curated/public-source row (never client-supplied).
        source: `org:${organizationId}`,
        species: dto.species,
        strain: dto.strain,
        gram: dto.gram,
        morpho: dto.morpho,
        genomeSize: dto.genomeSize,
        mlst: dto.mlst,
        pathogenicity: dto.pathogenicity,
        habitat: dto.habitat,
        maldiProfile: dto.maldiProfile,
        catalase: dto.catalase,
        oxydase: dto.oxydase,
        coagulase: dto.coagulase,
        lactose: dto.lactose,
        indole: dto.indole,
        mannitol: dto.mannitol,
        mobilite: dto.mobilite,
        hemolyse: dto.hemolyse,
        plasmids: dto.plasmids ?? [],
        snpSignature: dto.snpSignature ?? [],
        resistanceGenes: dto.resistanceGenes ?? [],
        virulenceFactors: dto.virulenceFactors ?? [],
        organizationId,
        collectionId: dto.collectionId ? BigInt(dto.collectionId) : null,
      },
    });
  }

  async update(
    id: bigint,
    dto: UpdateBacteriumDto,
    organizationId: bigint,
    userId: bigint,
  ): Promise<Bacterium> {
    const bacterium = await this.findEditable(id, organizationId, userId);
    // Reference rows (curated / public source) are immutable to tenants — editing is
    // only within an org's fork (AgDR-LOCAL-0046 §3).
    if (this.isReferenceRow(bacterium.source)) {
      throw new ForbiddenException(
        'Reference catalog rows are read-only; fork the catalog to edit your own copy',
      );
    }
    if (dto.collectionId !== undefined) {
      await this.assertCollectionAssignable(dto.collectionId, organizationId, userId);
    }
    return this.prisma.bacterium.update({
      where: { id },
      data: {
        species: dto.species,
        strain: dto.strain,
        gram: dto.gram,
        morpho: dto.morpho,
        genomeSize: dto.genomeSize,
        mlst: dto.mlst,
        pathogenicity: dto.pathogenicity,
        habitat: dto.habitat,
        maldiProfile: dto.maldiProfile,
        catalase: dto.catalase,
        oxydase: dto.oxydase,
        coagulase: dto.coagulase,
        lactose: dto.lactose,
        indole: dto.indole,
        mannitol: dto.mannitol,
        mobilite: dto.mobilite,
        hemolyse: dto.hemolyse,
        plasmids: dto.plasmids,
        snpSignature: dto.snpSignature,
        resistanceGenes: dto.resistanceGenes,
        virulenceFactors: dto.virulenceFactors,
        collectionId: toCollectionIdUpdate(dto.collectionId),
      },
    });
  }

  async delete(id: bigint, organizationId: bigint, userId: bigint): Promise<void> {
    const bacterium = await this.findEditable(id, organizationId, userId);
    if (this.isReferenceRow(bacterium.source)) {
      throw new ForbiddenException(
        'Reference catalog rows are read-only; fork the catalog to edit your own copy',
      );
    }
    await this.prisma.bacterium.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  /** The bacterium columns an identification profile can match on. */
  private static readonly PROFILE_KEYS = [
    'catalase',
    'oxydase',
    'coagulase',
    'lactose',
    'indole',
    'mannitol',
    'mobilite',
    'gram',
    'morpho',
    'hemolyse',
  ] as const satisfies readonly (keyof IdentifyBacteriumDto)[];

  async identifyByProfile(
    dto: IdentifyBacteriumDto,
    orgIds: bigint[],
    userId: bigint,
  ): Promise<ScoredBacterium[]> {
    // Data-driven so adding a discriminant is a one-line array edit, not another
    // ternary (keeps cyclomatic complexity flat).
    const orClauses = BacteriologyService.PROFILE_KEYS.flatMap((key) =>
      dto[key] === undefined ? [] : [{ [key]: dto[key] }],
    );

    if (orClauses.length === 0) return [];

    const viewable = await this.collectionAccess.viewableCollectionIdsForModule(
      userId,
      orgIds,
      this.moduleKey,
    );
    const bacteria = await this.prisma.bacterium.findMany({
      where: {
        deletedAt: null,
        // AND-composed so an org's contributed rows never leak to another org via
        // identification: the access-scope OR and the profile-match OR never merge.
        AND: [orgOrCollectionScopeMany(orgIds, viewable), { OR: orClauses }],
      },
    });

    return bacteria
      .map((bacterium) => ({
        bacterium,
        score: this.scoreAgainstProfile(bacterium, dto),
      }))
      .filter((s) => s.score > 0)
      .sort((a, b) => b.score - a.score);
  }

  private scoreAgainstProfile(bacterium: Bacterium, dto: IdentifyBacteriumDto): number {
    const checks: [unknown, unknown][] = [
      [dto.catalase, bacterium.catalase],
      [dto.oxydase, bacterium.oxydase],
      [dto.coagulase, bacterium.coagulase],
      [dto.lactose, bacterium.lactose],
      [dto.indole, bacterium.indole],
      [dto.mannitol, bacterium.mannitol],
      [dto.mobilite, bacterium.mobilite],
      [dto.gram, bacterium.gram],
      [dto.morpho, bacterium.morpho],
      [dto.hemolyse, bacterium.hemolyse],
    ];
    return checks.filter(([dtoVal, bVal]) => dtoVal !== undefined && bVal === dtoVal).length;
  }

  async identifyByApiCode(code: string, orgIds: bigint[], userId: bigint): Promise<Bacterium[]> {
    const viewable = await this.collectionAccess.viewableCollectionIdsForModule(
      userId,
      orgIds,
      this.moduleKey,
    );
    // apiCodes is JSONB[] — Prisma ORM cannot filter inside a jsonb array, so we fetch
    // matching IDs via raw SQL then use findMany for proper typing. The org/collection
    // predicate is pushed into the SQL (parameterized — `Prisma.sql`/`Prisma.join`, never
    // string-concatenated values) so identification is scoped to the caller's viewable set
    // exactly like the ORM read paths — an org's contributed rows never leak to another org.
    //
    // Empty-array edge: `Prisma.join([])` THROWS, so each `IN (...)` branch is emitted only
    // when its array is non-empty. With orgIds present → org branch; viewable present →
    // collection branch; both present → either. When BOTH are empty (a guest of a module
    // with no system catalog) there is nothing to scope to → return [] without querying,
    // matching the safe-deny semantics of `orgOrCollectionScopeMany`.
    const orgBranch =
      orgIds.length > 0 ? Prisma.sql`"organizationId" IN (${Prisma.join(orgIds)})` : undefined;
    const collectionBranch =
      viewable.length > 0 ? Prisma.sql`"collectionId" IN (${Prisma.join(viewable)})` : undefined;
    const branches = [orgBranch, collectionBranch].filter((b): b is Prisma.Sql => b !== undefined);
    if (branches.length === 0) return [];
    const accessScope = Prisma.sql`(${Prisma.join(branches, ' OR ')})`;
    const rows = await this.prisma.$queryRaw<{ id: string }[]>`
      SELECT id::text FROM bacteria
      WHERE ${accessScope}
        AND "deletedAt" IS NULL
        AND EXISTS (
          SELECT 1 FROM unnest("apiCodes") AS ac
          WHERE ac @> ${JSON.stringify({ code })}::jsonb
        )
    `;
    if (rows.length === 0) return [];
    const ids = rows.map((r) => BigInt(r.id));
    // ids are already scoped + non-deleted by the raw SQL above; keep the deletedAt
    // filter explicit so the live read path satisfies the AgDR-0067 §6 no-leak invariant.
    return this.prisma.bacterium.findMany({ where: { id: { in: ids }, deletedAt: null } });
  }

  /**
   * Org-scoped lookup with the collection-EDITOR fallback (AgDR-LOCAL-0023): the
   * caller's own-org row, else a row filed into a collection they can EDIT. Used by
   * the write paths before the reference-row immutability check.
   */
  private async findEditable(
    id: bigint,
    organizationId: bigint,
    userId: bigint,
  ): Promise<Bacterium> {
    const owned = await this.prisma.bacterium.findFirst({
      where: { id, organizationId, deletedAt: null },
    });
    if (owned) return owned;
    const shared = await this.prisma.bacterium.findFirst({
      where: { id, deletedAt: null },
    });
    if (
      shared &&
      (await this.collectionAccess.canEditCollection(shared.collectionId, userId, [organizationId]))
    ) {
      return shared;
    }
    throw new NotFoundException(`Bacterium ${id} not found`);
  }
}
