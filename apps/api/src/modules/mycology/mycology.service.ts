import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Fungus } from '@prisma/client';
import { Prisma } from '@prisma/client';

import {
  CollectionAccessResolver,
  orgOrCollectionScopeMany,
} from '../../common/collection/collection-access.resolver';
import { isRecord } from '../../common/type-guards';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateFungusDto } from './dto/create-fungus.dto';
import { IdentifyFungusDto } from './dto/identify-fungus.dto';
import { UpdateFungusDto } from './dto/update-fungus.dto';

interface ScoredFungus {
  fungus: Fungus;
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
 * Mycology catalog service (AgDR-LOCAL-0046 Stage 1). Reads union the platform
 * reference catalog (a `system:true` collection, read-widened to every org by the
 * access resolver) with the caller org's forked rows; writes are org-scoped and stamp
 * `source='org:<orgId>'`. A REFERENCE row (`source` not `org:*`) is immutable to
 * tenants — editing happens only inside an org's fork. Identification (profile + API
 * code) is scoped to the same viewable set so one org's contributed rows never leak to
 * another org via the identify endpoints.
 */
@Injectable()
export class MycologyService {
  /** Catalogue / collection moduleId for mycology catalog collections. */
  private readonly moduleKey = 'mycology';

  constructor(
    private readonly prisma: PrismaService,
    private readonly collectionAccess: CollectionAccessResolver,
  ) {}

  /** A reference row (curated / public source) is read-only to tenants; only `org:*` rows are editable. */
  private isReferenceRow(source: string): boolean {
    return !source.startsWith('org:');
  }

  /**
   * Filing a fungus into a collection is a write to that collection's content
   * (AgDR-LOCAL-0023) — require EDITOR-level access. The system catalog is never
   * editable (the resolver blocks it), so a fungus can only be filed into an org's own
   * fork / collection, never the platform catalog.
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

  async findAll(orgIds: bigint[], userId: bigint, collectionId?: bigint): Promise<Fungus[]> {
    const viewable = await this.collectionAccess.viewableCollectionIdsForModule(
      userId,
      orgIds,
      this.moduleKey,
    );
    // AgDR-LOCAL-0046: when an active collection is supplied AND viewable, scope the
    // list to it (the two-state catalog view); otherwise the full viewable union.
    const where: Prisma.FungusWhereInput =
      collectionId != null && viewable.includes(collectionId)
        ? { deletedAt: null, collectionId }
        : { deletedAt: null, AND: [orgOrCollectionScopeMany(orgIds, viewable)] };
    return this.prisma.fungus.findMany({
      where,
      orderBy: { species: 'asc' },
    });
  }

  async findById(id: bigint, orgIds: bigint[], userId: bigint): Promise<Fungus> {
    // Own-row fast-path only when the caller has at least one org; an org-less
    // (guest) reader has no owned rows, so skip it and fall straight to the shared /
    // collection-view fallback (which surfaces the read-widened reference catalog).
    if (orgIds.length > 0) {
      const owned = await this.prisma.fungus.findFirst({
        where: { id, organizationId: { in: orgIds }, deletedAt: null },
      });
      if (owned) return owned;
    }
    // AgDR-LOCAL-0023 fallback: visible when filed into a collection the caller may
    // view — which, via the resolver's system-widening, includes the reference catalog.
    const shared = await this.prisma.fungus.findFirst({
      where: { id, deletedAt: null },
    });
    if (
      shared &&
      (await this.collectionAccess.canViewCollection(shared.collectionId, userId, orgIds))
    ) {
      return shared;
    }
    throw new NotFoundException(`Fungus ${id} not found`);
  }

  async search(query: string, orgIds: bigint[], userId: bigint): Promise<Fungus[]> {
    const viewable = await this.collectionAccess.viewableCollectionIdsForModule(
      userId,
      orgIds,
      this.moduleKey,
    );
    return this.prisma.fungus.findMany({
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

  async create(dto: CreateFungusDto, organizationId: bigint, userId: bigint): Promise<Fungus> {
    await this.assertCollectionAssignable(dto.collectionId, organizationId, userId);
    // Nullable scalar columns are passed straight through: an omitted DTO field is
    // `undefined`, which Prisma stores as NULL for a nullable no-default column — so no
    // per-field `?? null` is needed (and avoids inflating cyclomatic complexity). Only
    // the scalar-list columns (no DB default) need an explicit `[]` fallback.
    return this.prisma.fungus.create({
      data: {
        // `source` is server-authoritative: an org-created fungus is always an org
        // contribution, never a curated/public-source row (never client-supplied).
        source: `org:${organizationId}`,
        species: dto.species,
        type: dto.type,
        category: dto.category,
        description: dto.description,
        habitat: dto.habitat,
        morphology: dto.morphology,
        optimalTemperature: dto.optimalTemperature,
        maximalTemperature: dto.maximalTemperature,
        applications: dto.applications,
        metabolism: dto.metabolism,
        pathogenicity: dto.pathogenicity,
        cultureMedium: dto.cultureMedium,
        aerobic: dto.aerobic,
        dimorphic: dto.dimorphic,
        encapsulated: dto.encapsulated,
        melaninProducer: dto.melaninProducer,
        reproduction: dto.reproduction,
        toxins: dto.toxins,
        allergens: dto.allergens,
        secondaryMetabolites: dto.secondaryMetabolites ?? [],
        enzymes: dto.enzymes ?? [],
        degradableSubstrates: dto.degradableSubstrates ?? [],
        hosts: dto.hosts ?? [],
        organizationId,
        collectionId: dto.collectionId ? BigInt(dto.collectionId) : null,
      },
    });
  }

  async update(
    id: bigint,
    dto: UpdateFungusDto,
    organizationId: bigint,
    userId: bigint,
  ): Promise<Fungus> {
    const fungus = await this.findEditable(id, organizationId, userId);
    // Reference rows (curated / public source) are immutable to tenants — editing is
    // only within an org's fork (AgDR-LOCAL-0046 §3).
    if (this.isReferenceRow(fungus.source)) {
      throw new ForbiddenException(
        'Reference catalog rows are read-only; fork the catalog to edit your own copy',
      );
    }
    if (dto.collectionId !== undefined) {
      await this.assertCollectionAssignable(dto.collectionId, organizationId, userId);
    }
    return this.prisma.fungus.update({
      where: { id },
      data: {
        species: dto.species,
        type: dto.type,
        category: dto.category,
        description: dto.description,
        habitat: dto.habitat,
        morphology: dto.morphology,
        optimalTemperature: dto.optimalTemperature,
        maximalTemperature: dto.maximalTemperature,
        applications: dto.applications,
        metabolism: dto.metabolism,
        pathogenicity: dto.pathogenicity,
        cultureMedium: dto.cultureMedium,
        aerobic: dto.aerobic,
        dimorphic: dto.dimorphic,
        encapsulated: dto.encapsulated,
        melaninProducer: dto.melaninProducer,
        reproduction: dto.reproduction,
        toxins: dto.toxins,
        allergens: dto.allergens,
        secondaryMetabolites: dto.secondaryMetabolites,
        enzymes: dto.enzymes,
        degradableSubstrates: dto.degradableSubstrates,
        hosts: dto.hosts,
        collectionId: toCollectionIdUpdate(dto.collectionId),
      },
    });
  }

  async delete(id: bigint, organizationId: bigint, userId: bigint): Promise<void> {
    const fungus = await this.findEditable(id, organizationId, userId);
    if (this.isReferenceRow(fungus.source)) {
      throw new ForbiddenException(
        'Reference catalog rows are read-only; fork the catalog to edit your own copy',
      );
    }
    await this.prisma.fungus.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  async identifyByProfile(
    dto: IdentifyFungusDto,
    orgIds: bigint[],
    userId: bigint,
  ): Promise<ScoredFungus[]> {
    const viewable = await this.collectionAccess.viewableCollectionIdsForModule(
      userId,
      orgIds,
      this.moduleKey,
    );
    // Scope to the caller's viewable set so an org's contributed rows never leak to
    // another org via identification (AgDR-LOCAL-0046 §3).
    const candidates = await this.prisma.fungus.findMany({
      where: { deletedAt: null, AND: [orgOrCollectionScopeMany(orgIds, viewable)] },
      take: 500,
    });
    return candidates
      .map((fungus) => ({ fungus, score: this.scoreProfile(fungus, dto) }))
      .filter((s) => s.score > 0)
      .sort((a, b) => b.score - a.score);
  }

  private scoreProfile(fungus: Fungus, dto: IdentifyFungusDto): number {
    const criteria: [unknown, unknown][] = [
      [dto.type, fungus.type],
      [dto.category, fungus.category],
      [dto.aerobic, fungus.aerobic],
      [dto.dimorphic, fungus.dimorphic],
      [dto.encapsulated, fungus.encapsulated],
      [dto.melaninProducer, fungus.melaninProducer],
    ];
    return criteria.reduce(
      (acc, [wanted, actual]) => (wanted !== undefined && actual === wanted ? acc + 1 : acc),
      0,
    );
  }

  async identifyByApiCode(code: string, orgIds: bigint[], userId: bigint): Promise<Fungus[]> {
    const viewable = await this.collectionAccess.viewableCollectionIdsForModule(
      userId,
      orgIds,
      this.moduleKey,
    );
    // apiCodes is JSONB[] — Prisma ORM cannot filter inside a jsonb array, so the org/
    // collection scope is pushed into the query and the code match is applied in memory.
    // The access predicate ensures an org's contributed rows never leak to another org.
    const candidates = await this.prisma.fungus.findMany({
      where: { deletedAt: null, AND: [orgOrCollectionScopeMany(orgIds, viewable)] },
      take: 500,
    });
    return candidates.filter((f) => {
      if (!Array.isArray(f.apiCodes)) return false;
      return f.apiCodes.some((ac) => isRecord(ac) && ac.code === code);
    });
  }

  /**
   * Org-scoped lookup with the collection-EDITOR fallback (AgDR-LOCAL-0023): the
   * caller's own-org row, else a row filed into a collection they can EDIT. Used by
   * the write paths before the reference-row immutability check.
   */
  private async findEditable(id: bigint, organizationId: bigint, userId: bigint): Promise<Fungus> {
    const owned = await this.prisma.fungus.findFirst({
      where: { id, organizationId, deletedAt: null },
    });
    if (owned) return owned;
    const shared = await this.prisma.fungus.findFirst({
      where: { id, deletedAt: null },
    });
    if (
      shared &&
      (await this.collectionAccess.canEditCollection(shared.collectionId, userId, [organizationId]))
    ) {
      return shared;
    }
    throw new NotFoundException(`Fungus ${id} not found`);
  }
}
