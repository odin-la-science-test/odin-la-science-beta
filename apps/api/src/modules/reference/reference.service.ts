import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { BiblioReference, Prisma, ReferenceCollectionItem } from '@prisma/client';

import { AuditService } from '../../common/audit/audit.service';
import {
  BaseCollectionService,
  type CollectionDelegate,
} from '../../common/collection/base-collection.service';
import {
  CollectionAccessResolver,
  ownerOrCollectionScope,
} from '../../common/collection/collection-access.resolver';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateReferenceDto } from './dto/create-reference.dto';
import { CreateReferenceCollectionDto } from './dto/create-reference-collection.dto';
import { UpdateReferenceDto } from './dto/update-reference.dto';

// Collection reads carry the item count so the DTO can report `itemCount`.
const collectionInclude = {
  _count: { select: { items: true } },
} satisfies Prisma.ReferenceCollectionInclude;

export type ReferenceCollectionWithCount = Prisma.ReferenceCollectionGetPayload<{
  include: typeof collectionInclude;
}>;

@Injectable()
export class ReferenceService extends BaseCollectionService {
  protected readonly entityType = 'reference';
  // Personal module (AgDR-LOCAL-0038): the model is owner-scoped, not org-owned,
  // so the base bulk operations scope by `ownerId`.
  protected readonly orgField = 'ownerId';
  protected get delegate(): CollectionDelegate {
    return this.prisma.biblioReference;
  }

  /** Catalogue key (module-catalogue.ts) for collection-inheritance resolution. */
  private readonly moduleKey = 'reference';

  constructor(
    private readonly prisma: PrismaService,
    private readonly collectionAccess: CollectionAccessResolver,
    audit: AuditService,
  ) {
    super(audit);
  }

  // ──────────────── BiblioReference ────────────────

  /** Owner-only lookup — for the paths that stay strictly owner-scoped. */
  private async findOwned(id: bigint, ownerId: bigint): Promise<BiblioReference> {
    const ref = await this.prisma.biblioReference.findFirst({
      where: { id, ownerId, deletedAt: null },
    });
    if (!ref) {
      throw new NotFoundException(`Reference ${id} not found`);
    }
    return ref;
  }

  /**
   * Owner-scoped lookup with the collection-EDITOR fallback (AgDR-LOCAL-0023): a
   * non-owner caller may mutate a record filed into a collection they can edit.
   * One extra query only on the fallback path.
   */
  private async findEditable(
    id: bigint,
    ownerId: bigint,
    orgIds: bigint[],
  ): Promise<BiblioReference> {
    const ref = await this.prisma.biblioReference.findFirst({
      where: { id, ownerId, deletedAt: null },
    });
    if (ref) return ref;
    const shared = await this.prisma.biblioReference.findFirst({
      where: { id, deletedAt: null },
    });
    if (
      shared &&
      (await this.collectionAccess.canEditCollection(shared.collectionId, ownerId, orgIds))
    ) {
      return shared;
    }
    throw new NotFoundException(`Reference ${id} not found`);
  }

  /**
   * Filing a record into a collection is a write to that collection's content
   * (AgDR-LOCAL-0023) — require EDITOR-level access on the target collection.
   */
  private async assertCollectionAssignable(
    collectionId: number | null | undefined,
    userId: bigint,
    orgIds: bigint[],
  ): Promise<void> {
    if (!collectionId) return;
    const allowed = await this.collectionAccess.canEditCollection(
      BigInt(collectionId),
      userId,
      orgIds,
    );
    if (!allowed) {
      throw new BadRequestException('Invalid collection');
    }
  }

  async findAll(ownerId: bigint, orgIds: bigint[]): Promise<BiblioReference[]> {
    const viewable = await this.collectionAccess.viewableCollectionIdsForModule(
      ownerId,
      orgIds,
      this.moduleKey,
    );
    return this.prisma.biblioReference.findMany({
      where: { deletedAt: null, AND: [ownerOrCollectionScope(ownerId, viewable)] },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findPaged(
    ownerId: bigint,
    orgIds: bigint[],
    page: number,
    size: number,
  ): Promise<{ content: BiblioReference[]; totalElements: number }> {
    const viewable = await this.collectionAccess.viewableCollectionIdsForModule(
      ownerId,
      orgIds,
      this.moduleKey,
    );
    const where: Prisma.BiblioReferenceWhereInput = {
      deletedAt: null,
      AND: [ownerOrCollectionScope(ownerId, viewable)],
    };
    const [content, totalElements] = await this.prisma.$transaction([
      this.prisma.biblioReference.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: page * size,
        take: size,
      }),
      this.prisma.biblioReference.count({ where }),
    ]);
    return { content, totalElements };
  }

  async findById(id: bigint, ownerId: bigint, orgIds: bigint[]): Promise<BiblioReference> {
    const ref = await this.prisma.biblioReference.findFirst({
      where: { id, ownerId, deletedAt: null },
    });
    if (ref) return ref;
    // AgDR-LOCAL-0023 fallback: visible when filed into a collection the caller may view.
    const shared = await this.prisma.biblioReference.findFirst({
      where: { id, deletedAt: null },
    });
    if (
      shared &&
      (await this.collectionAccess.canViewCollection(shared.collectionId, ownerId, orgIds))
    ) {
      return shared;
    }
    throw new NotFoundException(`Reference ${id} not found`);
  }

  async search(ownerId: bigint, orgIds: bigint[], query: string): Promise<BiblioReference[]> {
    const where = await this.buildSearchWhere(ownerId, orgIds, query);
    return this.prisma.biblioReference.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
  }

  async searchPaged(
    ownerId: bigint,
    orgIds: bigint[],
    query: string,
    page: number,
    size: number,
  ): Promise<{ content: BiblioReference[]; totalElements: number }> {
    const where = await this.buildSearchWhere(ownerId, orgIds, query);
    const [content, totalElements] = await this.prisma.$transaction([
      this.prisma.biblioReference.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: page * size,
        take: size,
      }),
      this.prisma.biblioReference.count({ where }),
    ]);
    return { content, totalElements };
  }

  private async buildSearchWhere(
    ownerId: bigint,
    orgIds: bigint[],
    query: string,
  ): Promise<Prisma.BiblioReferenceWhereInput> {
    const viewable = await this.collectionAccess.viewableCollectionIdsForModule(
      ownerId,
      orgIds,
      this.moduleKey,
    );
    return {
      deletedAt: null,
      // AND-composed so the access-scope OR and the text-search OR never merge.
      AND: [
        ownerOrCollectionScope(ownerId, viewable),
        {
          OR: [
            { title: { contains: query, mode: 'insensitive' } },
            { authors: { contains: query, mode: 'insensitive' } },
            { tags: { contains: query, mode: 'insensitive' } },
          ],
        },
      ],
    };
  }

  async create(
    dto: CreateReferenceDto,
    ownerId: bigint,
    orgIds: bigint[],
  ): Promise<BiblioReference> {
    await this.assertCollectionAssignable(dto.collectionId, ownerId, orgIds);
    const reference = await this.prisma.biblioReference.create({
      data: {
        title: dto.title,
        authors: dto.authors ?? null,
        journal: dto.journal ?? null,
        year: dto.year ?? null,
        doi: dto.doi ?? null,
        abstractText: dto.abstractText ?? null,
        type: dto.type ?? null,
        tags: dto.tags ?? null,
        pdfUrl: dto.pdfUrl ?? null,
        notes: dto.notes ?? null,
        collectionId: dto.collectionId ? BigInt(dto.collectionId) : null,
        ownerId,
      },
    });
    await this.recordActivity('create', ownerId, String(reference.id));
    return reference;
  }

  async update(
    id: bigint,
    dto: UpdateReferenceDto,
    ownerId: bigint,
    orgIds: bigint[],
  ): Promise<BiblioReference> {
    await this.findEditable(id, ownerId, orgIds);
    let collectionId: bigint | null | undefined;
    if (dto.collectionId !== undefined) {
      await this.assertCollectionAssignable(dto.collectionId, ownerId, orgIds);
      collectionId = dto.collectionId ? BigInt(dto.collectionId) : null;
    }
    const updated = await this.prisma.biblioReference.update({
      where: { id },
      data: {
        title: dto.title,
        authors: dto.authors,
        journal: dto.journal,
        year: dto.year,
        doi: dto.doi,
        abstractText: dto.abstractText,
        type: dto.type,
        tags: dto.tags,
        pdfUrl: dto.pdfUrl,
        notes: dto.notes,
        collectionId,
      },
    });
    await this.recordActivity('update', ownerId, String(id));
    return updated;
  }

  async delete(id: bigint, ownerId: bigint, orgIds: bigint[]): Promise<void> {
    await this.findEditable(id, ownerId, orgIds);
    await this.prisma.biblioReference.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    await this.recordActivity('delete', ownerId, String(id));
  }

  async restore(id: bigint, ownerId: bigint): Promise<BiblioReference> {
    const ref = await this.prisma.biblioReference.findFirst({
      where: { id, ownerId, deletedAt: { not: null } },
    });
    if (!ref) {
      throw new NotFoundException(`Deleted reference ${id} not found`);
    }
    const restored = await this.prisma.biblioReference.update({
      where: { id },
      data: { deletedAt: null },
    });
    await this.recordActivity('restore', ownerId, String(id));
    return restored;
  }

  // ──────────────── ReferenceCollection ────────────────

  async findAllCollections(ownerId: bigint): Promise<ReferenceCollectionWithCount[]> {
    return this.prisma.referenceCollection.findMany({
      where: { ownerId, deletedAt: null },
      orderBy: { id: 'desc' },
      include: collectionInclude,
    });
  }

  async findCollectionById(id: bigint, ownerId: bigint): Promise<ReferenceCollectionWithCount> {
    const col = await this.prisma.referenceCollection.findFirst({
      where: { id, ownerId, deletedAt: null },
      include: collectionInclude,
    });
    if (!col) throw new NotFoundException(`Collection ${id} not found`);
    return col;
  }

  async searchCollections(ownerId: bigint, query: string): Promise<ReferenceCollectionWithCount[]> {
    return this.prisma.referenceCollection.findMany({
      where: {
        ownerId,
        deletedAt: null,
        name: { contains: query, mode: 'insensitive' },
      },
      orderBy: { id: 'desc' },
      include: collectionInclude,
    });
  }

  async createCollection(
    dto: CreateReferenceCollectionDto,
    ownerId: bigint,
  ): Promise<ReferenceCollectionWithCount> {
    return this.prisma.referenceCollection.create({
      data: { name: dto.name, ownerId },
      include: collectionInclude,
    });
  }

  async updateCollection(
    id: bigint,
    dto: CreateReferenceCollectionDto,
    ownerId: bigint,
  ): Promise<ReferenceCollectionWithCount> {
    await this.findCollectionById(id, ownerId);
    return this.prisma.referenceCollection.update({
      where: { id },
      data: { name: dto.name },
      include: collectionInclude,
    });
  }

  async deleteCollection(id: bigint, ownerId: bigint): Promise<void> {
    await this.findCollectionById(id, ownerId);
    // Soft delete per CONVENTIONS.md (api) §Services + AgDR-LOCAL-0032 §1: the
    // schema carries `deletedAt` (indexed), so reads filter it and deletes stamp
    // it rather than cascading the items away irrecoverably.
    await this.prisma.referenceCollection.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  async getCollectionItems(collectionId: bigint, ownerId: bigint): Promise<BiblioReference[]> {
    await this.findCollectionById(collectionId, ownerId);
    // Exclude soft-deleted references (the user's trash) from the listing, like
    // every other read path of the module (CONVENTIONS.md §Services).
    const items = await this.prisma.referenceCollectionItem.findMany({
      where: { collectionId, reference: { deletedAt: null } },
      include: { reference: true },
    });
    return items.map((i) => i.reference);
  }

  async addItemToCollection(
    collectionId: bigint,
    referenceId: bigint,
    ownerId: bigint,
  ): Promise<ReferenceCollectionItem> {
    await this.findCollectionById(collectionId, ownerId);
    await this.findOwned(referenceId, ownerId);
    return this.prisma.referenceCollectionItem.create({
      data: { collectionId, referenceId },
    });
  }

  async removeItemFromCollectionByReferenceId(
    collectionId: bigint,
    referenceId: bigint,
    ownerId: bigint,
  ): Promise<void> {
    await this.findCollectionById(collectionId, ownerId);
    const item = await this.prisma.referenceCollectionItem.findFirst({
      where: { collectionId, referenceId },
    });
    if (!item)
      throw new NotFoundException(
        `Reference ${referenceId} absent from collection ${collectionId}`,
      );
    await this.prisma.referenceCollectionItem.delete({
      where: { id: item.id },
    });
  }

  async removeItemFromCollection(
    collectionId: bigint,
    itemId: bigint,
    ownerId: bigint,
  ): Promise<void> {
    await this.findCollectionById(collectionId, ownerId);
    const item = await this.prisma.referenceCollectionItem.findFirst({
      where: { id: itemId, collectionId },
    });
    if (!item)
      throw new NotFoundException(`Item ${itemId} not found in collection ${collectionId}`);
    await this.prisma.referenceCollectionItem.delete({ where: { id: itemId } });
  }
}
