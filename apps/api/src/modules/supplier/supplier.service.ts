import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma, Supplier, SupplierContact } from '@prisma/client';

import { AuditService } from '../../common/audit/audit.service';
import {
  BaseCollectionService,
  type CollectionDelegate,
} from '../../common/collection/base-collection.service';
import {
  CollectionAccessResolver,
  orgOrCollectionScope,
} from '../../common/collection/collection-access.resolver';
import { escapeCsvCell } from '../../common/csv/escape-csv';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateSupplierDto } from './dto/create-supplier.dto';
import { CreateSupplierContactDto } from './dto/create-supplier-contact.dto';
import { UpdateSupplierDto } from './dto/update-supplier.dto';

@Injectable()
export class SupplierService extends BaseCollectionService {
  protected readonly entityType = 'supplier';
  protected get delegate(): CollectionDelegate {
    return this.prisma.supplier;
  }

  /** Catalogue key (module-catalogue.ts) for collection-inheritance resolution. */
  private readonly moduleKey = 'supplier';

  constructor(
    private readonly prisma: PrismaService,
    private readonly collectionAccess: CollectionAccessResolver,
    audit: AuditService,
  ) {
    super(audit);
  }

  /**
   * Org-scoped lookup with the collection-EDITOR fallback (AgDR-LOCAL-0023): a
   * non-owner-org caller may mutate a record filed into a collection they can
   * edit. One extra query only on the fallback path.
   */
  private async findEditable(
    id: bigint,
    organizationId: bigint,
    userId: bigint,
  ): Promise<Supplier> {
    const supplier = await this.prisma.supplier.findFirst({
      where: { id, organizationId, deletedAt: null },
    });
    if (supplier) return supplier;
    const shared = await this.prisma.supplier.findFirst({ where: { id, deletedAt: null } });
    if (
      shared &&
      (await this.collectionAccess.canEditCollection(shared.collectionId, userId, [organizationId]))
    ) {
      return shared;
    }
    throw new NotFoundException(`Supplier ${id} not found`);
  }

  /**
   * Filing a record into a collection is a write to that collection's content
   * (AgDR-LOCAL-0023) — require EDITOR-level access on the target collection.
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

  // ──────────────── Supplier ────────────────

  async findAll(organizationId: bigint, userId: bigint): Promise<Supplier[]> {
    const viewable = await this.collectionAccess.viewableCollectionIdsForModule(
      userId,
      [organizationId],
      this.moduleKey,
    );
    return this.prisma.supplier.findMany({
      where: { deletedAt: null, AND: [orgOrCollectionScope(organizationId, viewable)] },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findPaged(
    organizationId: bigint,
    userId: bigint,
    page: number,
    size: number,
  ): Promise<{ content: Supplier[]; totalElements: number }> {
    const viewable = await this.collectionAccess.viewableCollectionIdsForModule(
      userId,
      [organizationId],
      this.moduleKey,
    );
    const where: Prisma.SupplierWhereInput = {
      deletedAt: null,
      AND: [orgOrCollectionScope(organizationId, viewable)],
    };
    const [content, totalElements] = await this.prisma.$transaction([
      this.prisma.supplier.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: page * size,
        take: size,
      }),
      this.prisma.supplier.count({ where }),
    ]);
    return { content, totalElements };
  }

  async findById(id: bigint, organizationId: bigint, userId: bigint): Promise<Supplier> {
    const supplier = await this.prisma.supplier.findFirst({
      where: { id, organizationId, deletedAt: null },
    });
    if (supplier) return supplier;
    // AgDR-LOCAL-0023 fallback: visible when filed into a collection the caller may view.
    const shared = await this.prisma.supplier.findFirst({ where: { id, deletedAt: null } });
    if (
      shared &&
      (await this.collectionAccess.canViewCollection(shared.collectionId, userId, [organizationId]))
    ) {
      return shared;
    }
    throw new NotFoundException(`Supplier ${id} not found`);
  }

  private async buildSearchWhere(
    organizationId: bigint,
    userId: bigint,
    query: string,
  ): Promise<Prisma.SupplierWhereInput> {
    const viewable = await this.collectionAccess.viewableCollectionIdsForModule(
      userId,
      [organizationId],
      this.moduleKey,
    );
    return {
      deletedAt: null,
      // AND-composed so the access-scope OR and the text-search OR never merge.
      AND: [
        orgOrCollectionScope(organizationId, viewable),
        {
          OR: [
            { name: { contains: query, mode: 'insensitive' } },
            { notes: { contains: query, mode: 'insensitive' } },
          ],
        },
      ],
    };
  }

  async search(organizationId: bigint, userId: bigint, query: string): Promise<Supplier[]> {
    return this.prisma.supplier.findMany({
      where: await this.buildSearchWhere(organizationId, userId, query),
      orderBy: { createdAt: 'desc' },
    });
  }

  async searchPaged(
    organizationId: bigint,
    userId: bigint,
    query: string,
    page: number,
    size: number,
  ): Promise<{ content: Supplier[]; totalElements: number }> {
    const where = await this.buildSearchWhere(organizationId, userId, query);
    const [content, totalElements] = await this.prisma.$transaction([
      this.prisma.supplier.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: page * size,
        take: size,
      }),
      this.prisma.supplier.count({ where }),
    ]);
    return { content, totalElements };
  }

  async create(dto: CreateSupplierDto, organizationId: bigint, userId: bigint): Promise<Supplier> {
    await this.assertCollectionAssignable(dto.collectionId, organizationId, userId);
    const supplier = await this.prisma.supplier.create({
      data: {
        name: dto.name,
        siret: dto.siret ?? null,
        website: dto.website ?? null,
        address: dto.address ?? null,
        phone: dto.phone ?? null,
        email: dto.email ?? null,
        paymentTerms: dto.paymentTerms ?? null,
        deliveryDelay: dto.deliveryDelay ?? null,
        notes: dto.notes ?? null,
        collectionId: dto.collectionId ? BigInt(dto.collectionId) : null,
        organizationId,
        createdById: userId,
      },
    });
    await this.recordActivity('create', userId, String(supplier.id));
    return supplier;
  }

  async update(
    id: bigint,
    dto: UpdateSupplierDto,
    organizationId: bigint,
    userId: bigint,
  ): Promise<Supplier> {
    await this.findEditable(id, organizationId, userId);
    let collectionId: bigint | null | undefined;
    if (dto.collectionId !== undefined) {
      await this.assertCollectionAssignable(dto.collectionId, organizationId, userId);
      collectionId = dto.collectionId ? BigInt(dto.collectionId) : null;
    }
    const updated = await this.prisma.supplier.update({
      where: { id },
      data: {
        name: dto.name,
        siret: dto.siret,
        website: dto.website,
        address: dto.address,
        phone: dto.phone,
        email: dto.email,
        paymentTerms: dto.paymentTerms,
        deliveryDelay: dto.deliveryDelay,
        notes: dto.notes,
        collectionId,
      },
    });
    await this.recordActivity('update', userId, String(id));
    return updated;
  }

  async delete(id: bigint, organizationId: bigint, userId: bigint): Promise<void> {
    await this.findEditable(id, organizationId, userId);
    await this.prisma.supplier.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    await this.recordActivity('delete', userId, String(id));
  }

  async restore(id: bigint, organizationId: bigint, userId: bigint): Promise<Supplier> {
    const supplier = await this.prisma.supplier.findFirst({
      where: { id, organizationId, deletedAt: { not: null } },
    });
    if (!supplier) {
      throw new NotFoundException(`Deleted supplier ${id} not found`);
    }
    const restored = await this.prisma.supplier.update({
      where: { id },
      data: { deletedAt: null },
    });
    await this.recordActivity('restore', userId, String(id));
    return restored;
  }

  // ──────────────── SupplierContact ────────────────

  async verifySupplierOwnership(supplierId: bigint, organizationId: bigint): Promise<Supplier> {
    const supplier = await this.prisma.supplier.findFirst({
      where: { id: supplierId, organizationId, deletedAt: null },
    });
    if (!supplier) {
      throw new ForbiddenException(`Access to supplier ${supplierId} denied`);
    }
    return supplier;
  }

  async findAllContacts(supplierId: bigint, organizationId: bigint): Promise<SupplierContact[]> {
    await this.verifySupplierOwnership(supplierId, organizationId);
    return this.prisma.supplierContact.findMany({
      where: { supplierId },
      orderBy: { createdAt: 'asc' },
    });
  }

  async createContact(
    supplierId: bigint,
    dto: CreateSupplierContactDto,
    organizationId: bigint,
    userId: bigint,
  ): Promise<SupplierContact> {
    await this.verifySupplierOwnership(supplierId, organizationId);
    const contact = await this.prisma.supplierContact.create({
      data: {
        supplierId,
        name: dto.name ?? null,
        email: dto.email ?? null,
        phone: dto.phone ?? null,
        role: dto.role ?? null,
        organizationId,
        createdById: userId,
      },
    });
    await this.recordActivity('contact.create', userId, String(contact.id));
    return contact;
  }

  async deleteContact(
    supplierId: bigint,
    contactId: bigint,
    organizationId: bigint,
  ): Promise<void> {
    await this.verifySupplierOwnership(supplierId, organizationId);
    const contact = await this.prisma.supplierContact.findFirst({
      where: { id: contactId, supplierId },
    });
    if (!contact) {
      throw new NotFoundException(`Contact ${contactId} not found for supplier ${supplierId}`);
    }
    await this.prisma.supplierContact.delete({ where: { id: contactId } });
  }

  async exportCsv(organizationId: bigint): Promise<string> {
    const entries = await this.prisma.supplier.findMany({
      where: { organizationId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });

    const header =
      'id,name,siret,website,address,phone,email,paymentTerms,deliveryDelay,notes,createdAt,updatedAt';
    const rows = entries.map((e) =>
      [
        e.id.toString(),
        escapeCsvCell(e.name),
        escapeCsvCell(e.siret ?? ''),
        escapeCsvCell(e.website ?? ''),
        escapeCsvCell(e.address ?? ''),
        escapeCsvCell(e.phone ?? ''),
        escapeCsvCell(e.email ?? ''),
        escapeCsvCell(e.paymentTerms ?? ''),
        escapeCsvCell(e.deliveryDelay ?? ''),
        escapeCsvCell(e.notes ?? ''),
        e.createdAt.toISOString(),
        e.updatedAt.toISOString(),
      ].join(','),
    );

    return [header, ...rows].join('\n');
  }
}
