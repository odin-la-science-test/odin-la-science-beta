import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '@prisma/client';

import {
  CollectionAccessResolver,
  orgOrCollectionScopeMany,
} from '../../common/collection/collection-access.resolver';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateViralStrainDto } from './dto/create-viral-strain.dto';
import { UpdateViralStrainDto } from './dto/update-viral-strain.dto';

// Strain joined with its taxon — the shape the controller maps to the DTO.
const STRAIN_INCLUDE = { taxon: true } as const;
export type ViralStrainWithTaxon = Prisma.ViralStrainGetPayload<{ include: typeof STRAIN_INCLUDE }>;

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
 * Virology catalog service (AgDR-LOCAL-0046 Stage 1). Reads union the platform
 * reference catalog (a `system:true` collection, read-widened to every org by the
 * access resolver) with the caller org's forked rows; writes are org-scoped and
 * stamp `source='org:<orgId>'`. A REFERENCE row (`source` not `org:*`) is immutable
 * to tenants — editing happens only inside an org's fork.
 */
@Injectable()
export class VirologyService {
  /** Catalogue / collection moduleId for virology catalog collections (MUNIN_ATLAS_KEYS). */
  private readonly moduleKey = 'virology';

  constructor(
    private readonly prisma: PrismaService,
    private readonly collectionAccess: CollectionAccessResolver,
  ) {}

  /** A reference row (curated / public source) is read-only to tenants; only `org:*` rows are editable. */
  private isReferenceRow(source: string): boolean {
    return !source.startsWith('org:');
  }

  /**
   * Filing a strain into a collection is a write to that collection's content
   * (AgDR-LOCAL-0023) — require EDITOR-level access. The system catalog is never
   * editable (the resolver blocks it), so a strain can only be filed into an org's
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

  async findAll(
    orgIds: bigint[],
    userId: bigint,
    collectionId?: bigint,
  ): Promise<ViralStrainWithTaxon[]> {
    const viewable = await this.collectionAccess.viewableCollectionIdsForModule(
      userId,
      orgIds,
      this.moduleKey,
    );
    // AgDR-LOCAL-0046: when an active collection is supplied AND viewable, scope the
    // list to it (the two-state catalog view); otherwise the full viewable union.
    const where: Prisma.ViralStrainWhereInput =
      collectionId != null && viewable.includes(collectionId)
        ? { deletedAt: null, collectionId }
        : { deletedAt: null, AND: [orgOrCollectionScopeMany(orgIds, viewable)] };
    return this.prisma.viralStrain.findMany({
      where,
      include: STRAIN_INCLUDE,
      orderBy: { name: 'asc' },
    });
  }

  async findById(id: bigint, orgIds: bigint[], userId: bigint): Promise<ViralStrainWithTaxon> {
    // Own-row fast-path only when the caller has at least one org; an org-less
    // (guest) reader has no owned rows, so skip it and go straight to the shared /
    // collection-view fallback (which surfaces the read-widened reference catalog).
    if (orgIds.length > 0) {
      const owned = await this.prisma.viralStrain.findFirst({
        where: { id, organizationId: { in: orgIds }, deletedAt: null },
        include: STRAIN_INCLUDE,
      });
      if (owned) return owned;
    }
    // AgDR-LOCAL-0023 fallback: visible when filed into a collection the caller may
    // view — which, via the resolver's system-widening, includes the reference catalog.
    const shared = await this.prisma.viralStrain.findFirst({
      where: { id, deletedAt: null },
      include: STRAIN_INCLUDE,
    });
    if (
      shared &&
      (await this.collectionAccess.canViewCollection(shared.collectionId, userId, orgIds))
    ) {
      return shared;
    }
    throw new NotFoundException(`ViralStrain ${id} not found`);
  }

  async search(query: string, orgIds: bigint[], userId: bigint): Promise<ViralStrainWithTaxon[]> {
    const viewable = await this.collectionAccess.viewableCollectionIdsForModule(
      userId,
      orgIds,
      this.moduleKey,
    );
    return this.prisma.viralStrain.findMany({
      where: {
        deletedAt: null,
        // AND-composed so the access-scope OR and the text-search OR never merge.
        AND: [
          orgOrCollectionScopeMany(orgIds, viewable),
          {
            OR: [
              { name: { contains: query, mode: 'insensitive' } },
              { taxon: { scientificName: { contains: query, mode: 'insensitive' } } },
            ],
          },
        ],
      },
      include: STRAIN_INCLUDE,
      orderBy: { name: 'asc' },
    });
  }

  async create(
    dto: CreateViralStrainDto,
    organizationId: bigint,
    userId: bigint,
  ): Promise<ViralStrainWithTaxon> {
    await this.assertCollectionAssignable(dto.collectionId, organizationId, userId);
    // The taxon is shared reference data (not collection-scoped); the strain must
    // reference an existing one.
    const taxon = await this.prisma.viralTaxon.findUnique({
      where: { id: BigInt(dto.taxonId) },
      select: { id: true },
    });
    if (!taxon) {
      throw new BadRequestException('Invalid taxon');
    }
    return this.prisma.viralStrain.create({
      data: {
        // `source` is server-authoritative: an org-created strain is always an org
        // contribution, never a curated/public-source row (never client-supplied).
        source: `org:${organizationId}`,
        externalId: dto.externalId,
        name: dto.name,
        taxonId: BigInt(dto.taxonId),
        vector: dto.vector ?? null,
        segmentCount: dto.segmentCount ?? null,
        hostRange: dto.hostRange ?? [],
        genbankAccessions: dto.genbankAccessions ?? [],
        pdbStructureIds: dto.pdbStructureIds ?? [],
        uniprotAccessions: dto.uniprotAccessions ?? [],
        organizationId,
        collectionId: dto.collectionId ? BigInt(dto.collectionId) : null,
      },
      include: STRAIN_INCLUDE,
    });
  }

  async update(
    id: bigint,
    dto: UpdateViralStrainDto,
    organizationId: bigint,
    userId: bigint,
  ): Promise<ViralStrainWithTaxon> {
    const strain = await this.findEditable(id, organizationId, userId);
    // Reference rows (curated / public source) are immutable to tenants — editing is
    // only within an org's fork (AgDR-LOCAL-0046 §3). This is the in-place-edit guard;
    // the resolver already blocks system-collection edits, this blocks the row itself.
    if (this.isReferenceRow(strain.source)) {
      throw new ForbiddenException(
        'Reference catalog rows are read-only; fork the catalog to edit your own copy',
      );
    }
    if (dto.collectionId !== undefined) {
      await this.assertCollectionAssignable(dto.collectionId, organizationId, userId);
    }
    return this.prisma.viralStrain.update({
      where: { id },
      data: {
        name: dto.name,
        vector: dto.vector,
        segmentCount: dto.segmentCount,
        hostRange: dto.hostRange,
        genbankAccessions: dto.genbankAccessions,
        pdbStructureIds: dto.pdbStructureIds,
        uniprotAccessions: dto.uniprotAccessions,
        collectionId: toCollectionIdUpdate(dto.collectionId),
      },
      include: STRAIN_INCLUDE,
    });
  }

  async delete(id: bigint, organizationId: bigint, userId: bigint): Promise<void> {
    const strain = await this.findEditable(id, organizationId, userId);
    if (this.isReferenceRow(strain.source)) {
      throw new ForbiddenException(
        'Reference catalog rows are read-only; fork the catalog to edit your own copy',
      );
    }
    await this.prisma.viralStrain.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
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
  ): Promise<ViralStrainWithTaxon> {
    const owned = await this.prisma.viralStrain.findFirst({
      where: { id, organizationId, deletedAt: null },
      include: STRAIN_INCLUDE,
    });
    if (owned) return owned;
    const shared = await this.prisma.viralStrain.findFirst({
      where: { id, deletedAt: null },
      include: STRAIN_INCLUDE,
    });
    if (
      shared &&
      (await this.collectionAccess.canEditCollection(shared.collectionId, userId, [organizationId]))
    ) {
      return shared;
    }
    throw new NotFoundException(`ViralStrain ${id} not found`);
  }
}
