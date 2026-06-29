import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { Contact, Prisma } from '@prisma/client';

import { AuditService } from '../../common/audit/audit.service';
import {
  BaseCollectionService,
  type CollectionDelegate,
} from '../../common/collection/base-collection.service';
import {
  CollectionAccessResolver,
  ownerOrCollectionScope,
} from '../../common/collection/collection-access.resolver';
import { escapeCsvCell } from '../../common/csv/escape-csv';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateContactDto } from './dto/create-contact.dto';
import { UpdateContactDto } from './dto/update-contact.dto';

@Injectable()
export class ContactService extends BaseCollectionService {
  protected readonly entityType = 'contact';
  // Personal module (AgDR-LOCAL-0038): the model is owner-scoped, not org-owned,
  // so the base bulk operations scope by `ownerId`.
  protected readonly orgField = 'ownerId';
  protected get delegate(): CollectionDelegate {
    return this.prisma.contact;
  }

  /** Catalogue key (module-catalogue.ts) for collection-inheritance resolution. */
  private readonly moduleKey = 'contact';

  constructor(
    private readonly prisma: PrismaService,
    private readonly collectionAccess: CollectionAccessResolver,
    audit: AuditService,
  ) {
    super(audit);
  }

  /** Owner-only lookup — for the mutations that stay strictly owner-scoped. */
  private async findOwned(id: bigint, ownerId: bigint): Promise<Contact> {
    const entry = await this.prisma.contact.findFirst({
      where: { id, ownerId, deletedAt: null },
    });
    if (!entry) {
      throw new NotFoundException(`Contact ${id} not found`);
    }
    return entry;
  }

  /**
   * Owner-scoped lookup with the collection-EDITOR fallback (AgDR-LOCAL-0023): a
   * non-owner caller may mutate a record filed into a collection they can edit.
   * One extra query only on the fallback path.
   */
  private async findEditable(id: bigint, ownerId: bigint, orgIds: bigint[]): Promise<Contact> {
    const entry = await this.prisma.contact.findFirst({
      where: { id, ownerId, deletedAt: null },
    });
    if (entry) return entry;
    const shared = await this.prisma.contact.findFirst({
      where: { id, deletedAt: null },
    });
    if (
      shared &&
      (await this.collectionAccess.canEditCollection(shared.collectionId, ownerId, orgIds))
    ) {
      return shared;
    }
    throw new NotFoundException(`Contact ${id} not found`);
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

  async findAllByOwner(ownerId: bigint, orgIds: bigint[]): Promise<Contact[]> {
    const viewable = await this.collectionAccess.viewableCollectionIdsForModule(
      ownerId,
      orgIds,
      this.moduleKey,
    );
    return this.prisma.contact.findMany({
      where: { deletedAt: null, AND: [ownerOrCollectionScope(ownerId, viewable)] },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findPagedByOwner(
    ownerId: bigint,
    orgIds: bigint[],
    page: number,
    size: number,
  ): Promise<{ content: Contact[]; totalElements: number }> {
    const viewable = await this.collectionAccess.viewableCollectionIdsForModule(
      ownerId,
      orgIds,
      this.moduleKey,
    );
    const where: Prisma.ContactWhereInput = {
      deletedAt: null,
      AND: [ownerOrCollectionScope(ownerId, viewable)],
    };
    const [content, totalElements] = await this.prisma.$transaction([
      this.prisma.contact.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: page * size,
        take: size,
      }),
      this.prisma.contact.count({ where }),
    ]);
    return { content, totalElements };
  }

  async findById(id: bigint, ownerId: bigint, orgIds: bigint[]): Promise<Contact> {
    const entry = await this.prisma.contact.findFirst({
      where: { id, ownerId, deletedAt: null },
    });
    if (entry) return entry;
    // AgDR-LOCAL-0023 fallback: visible when filed into a collection the caller may view.
    const shared = await this.prisma.contact.findFirst({
      where: { id, deletedAt: null },
    });
    if (
      shared &&
      (await this.collectionAccess.canViewCollection(shared.collectionId, ownerId, orgIds))
    ) {
      return shared;
    }
    throw new NotFoundException(`Contact ${id} not found`);
  }

  async create(dto: CreateContactDto, ownerId: bigint, orgIds: bigint[]): Promise<Contact> {
    await this.assertCollectionAssignable(dto.collectionId, ownerId, orgIds);
    const created = await this.prisma.contact.create({
      data: {
        firstName: dto.firstName ?? null,
        lastName: dto.lastName ?? null,
        email: dto.email ?? null,
        phone: dto.phone ?? null,
        organization: dto.organization ?? null,
        jobTitle: dto.jobTitle ?? null,
        notes: dto.notes ?? null,
        favorite: dto.favorite ?? false,
        collectionId: dto.collectionId ? BigInt(dto.collectionId) : null,
        ownerId,
      },
    });
    await this.recordActivity('create', ownerId, String(created.id));
    return created;
  }

  async update(
    id: bigint,
    dto: UpdateContactDto,
    ownerId: bigint,
    orgIds: bigint[],
  ): Promise<Contact> {
    await this.findEditable(id, ownerId, orgIds);
    let collectionId: bigint | null | undefined;
    if (dto.collectionId !== undefined) {
      await this.assertCollectionAssignable(dto.collectionId, ownerId, orgIds);
      collectionId = dto.collectionId ? BigInt(dto.collectionId) : null;
    }
    const updated = await this.prisma.contact.update({
      where: { id },
      data: {
        firstName: dto.firstName,
        lastName: dto.lastName,
        email: dto.email,
        phone: dto.phone,
        organization: dto.organization,
        jobTitle: dto.jobTitle,
        notes: dto.notes,
        favorite: dto.favorite,
        collectionId,
      },
    });
    await this.recordActivity('update', ownerId, String(id));
    return updated;
  }

  async toggleFavorite(id: bigint, ownerId: bigint): Promise<Contact> {
    const entry = await this.findOwned(id, ownerId);
    const updated = await this.prisma.contact.update({
      where: { id },
      data: { favorite: !entry.favorite },
    });
    await this.recordActivity('update', ownerId, String(id));
    return updated;
  }

  async delete(id: bigint, ownerId: bigint, orgIds: bigint[]): Promise<void> {
    await this.findEditable(id, ownerId, orgIds);
    await this.prisma.contact.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    await this.recordActivity('delete', ownerId, String(id));
  }

  async restore(id: bigint, ownerId: bigint): Promise<Contact> {
    const entry = await this.prisma.contact.findFirst({
      where: { id, ownerId, deletedAt: { not: null } },
    });
    if (!entry) {
      throw new NotFoundException(`Contact ${id} not found`);
    }
    const restored = await this.prisma.contact.update({
      where: { id },
      data: { deletedAt: null },
    });
    await this.recordActivity('restore', ownerId, String(id));
    return restored;
  }

  async search(ownerId: bigint, orgIds: bigint[], query: string): Promise<Contact[]> {
    const where = await this.buildSearchWhere(ownerId, orgIds, query);
    return this.prisma.contact.findMany({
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
  ): Promise<{ content: Contact[]; totalElements: number }> {
    const where = await this.buildSearchWhere(ownerId, orgIds, query);
    const [content, totalElements] = await this.prisma.$transaction([
      this.prisma.contact.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: page * size,
        take: size,
      }),
      this.prisma.contact.count({ where }),
    ]);
    return { content, totalElements };
  }

  private async buildSearchWhere(
    ownerId: bigint,
    orgIds: bigint[],
    query: string,
  ): Promise<Prisma.ContactWhereInput> {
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
            { firstName: { contains: query, mode: 'insensitive' } },
            { lastName: { contains: query, mode: 'insensitive' } },
            { email: { contains: query, mode: 'insensitive' } },
            { organization: { contains: query, mode: 'insensitive' } },
            { jobTitle: { contains: query, mode: 'insensitive' } },
            { notes: { contains: query, mode: 'insensitive' } },
          ],
        },
      ],
    };
  }

  async exportCsv(ownerId: bigint): Promise<string> {
    const entries = await this.prisma.contact.findMany({
      where: { ownerId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });

    const header =
      'id,firstName,lastName,email,phone,organization,jobTitle,favorite,notes,createdAt,updatedAt';
    const rows = entries.map((e) =>
      [
        e.id.toString(),
        escapeCsvCell(e.firstName ?? ''),
        escapeCsvCell(e.lastName ?? ''),
        escapeCsvCell(e.email ?? ''),
        escapeCsvCell(e.phone ?? ''),
        escapeCsvCell(e.organization ?? ''),
        escapeCsvCell(e.jobTitle ?? ''),
        e.favorite ? 'true' : 'false',
        escapeCsvCell(e.notes ?? ''),
        e.createdAt.toISOString(),
        e.updatedAt.toISOString(),
      ].join(','),
    );

    return [header, ...rows].join('\n');
  }
}
