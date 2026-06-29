import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { InventoryItem, Prisma } from '@prisma/client';

import { AuditService } from '../../common/audit/audit.service';
import { resolveOptionalBigInt, resolveOptionalDate } from '../../common/coerce-optional';
import {
  BaseCollectionService,
  type CollectionDelegate,
} from '../../common/collection/base-collection.service';
import {
  CollectionAccessResolver,
  orgOrCollectionScope,
} from '../../common/collection/collection-access.resolver';
import { PrismaService } from '../../prisma/prisma.service';
import { resolveLocationAncestry } from '../storage-location/resolve-location-ancestry';
import { CreateInventoryItemDto } from './dto/create-inventory-item.dto';
import { UpdateInventoryItemDto } from './dto/update-inventory-item.dto';
import { buildInventoryCsv } from './inventory-csv';

@Injectable()
export class InventoryService extends BaseCollectionService {
  protected readonly entityType = 'inventory-item';
  protected get delegate(): CollectionDelegate {
    return this.prisma.inventoryItem;
  }

  /** Catalogue key (module-catalogue.ts) for collection-inheritance resolution. */
  private readonly moduleKey = 'inventory';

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
  ): Promise<InventoryItem> {
    const item = await this.prisma.inventoryItem.findFirst({
      where: { id, organizationId, deletedAt: null },
    });
    if (item) return item;
    const shared = await this.prisma.inventoryItem.findFirst({
      where: { id, deletedAt: null },
    });
    if (
      shared &&
      (await this.collectionAccess.canEditCollection(shared.collectionId, userId, [organizationId]))
    ) {
      return shared;
    }
    throw new NotFoundException(`Inventory item ${id} not found`);
  }

  async findAll(organizationId: bigint, userId: bigint): Promise<InventoryItem[]> {
    const viewable = await this.collectionAccess.viewableCollectionIdsForModule(
      userId,
      [organizationId],
      this.moduleKey,
    );
    return this.prisma.inventoryItem.findMany({
      where: { deletedAt: null, AND: [orgOrCollectionScope(organizationId, viewable)] },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findPaged(
    organizationId: bigint,
    userId: bigint,
    page: number,
    size: number,
  ): Promise<{ content: InventoryItem[]; totalElements: number }> {
    const viewable = await this.collectionAccess.viewableCollectionIdsForModule(
      userId,
      [organizationId],
      this.moduleKey,
    );
    const where: Prisma.InventoryItemWhereInput = {
      deletedAt: null,
      AND: [orgOrCollectionScope(organizationId, viewable)],
    };
    const [content, totalElements] = await this.prisma.$transaction([
      this.prisma.inventoryItem.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: page * size,
        take: size,
      }),
      this.prisma.inventoryItem.count({ where }),
    ]);
    return { content, totalElements };
  }

  async findById(id: bigint, organizationId: bigint, userId: bigint): Promise<InventoryItem> {
    const item = await this.prisma.inventoryItem.findFirst({
      where: { id, organizationId, deletedAt: null },
    });
    if (item) return item;
    // AgDR-LOCAL-0023 fallback: visible when filed into a collection the caller may view.
    const shared = await this.prisma.inventoryItem.findFirst({
      where: { id, deletedAt: null },
    });
    if (
      shared &&
      (await this.collectionAccess.canViewCollection(shared.collectionId, userId, [organizationId]))
    ) {
      return shared;
    }
    throw new NotFoundException(`Inventory item ${id} not found`);
  }

  /**
   * Reject a storageLocationId / collectionId the caller may not reference — an
   * unverified id would disclose another lab's data via the resolved name/path
   * (IDOR). StorageLocation is org-owned (AgDR-LOCAL-0038): scope by the owning
   * lab and exclude soft-deleted rows (it now carries `deletedAt` since its
   * LOCAL-0032 migration, #243) — a record must not be filed into a deleted
   * location. Filing a record into a collection is a write to that collection's
   * content (AgDR-LOCAL-0023) — require EDITOR-level access on the target
   * collection via the shared resolver.
   */
  private async assertReferencesOwned(
    organizationId: bigint,
    userId: bigint,
    storageLocationId: bigint | null | undefined,
    collectionId: bigint | null | undefined,
  ): Promise<void> {
    if (storageLocationId != null) {
      const ref = await this.prisma.storageLocation.findFirst({
        where: { id: storageLocationId, organizationId, deletedAt: null },
        select: { id: true },
      });
      if (!ref) throw new BadRequestException('Invalid storage location');
    }
    if (collectionId != null) {
      const allowed = await this.collectionAccess.canEditCollection(collectionId, userId, [
        organizationId,
      ]);
      if (!allowed) throw new BadRequestException('Invalid collection');
    }
  }

  async create(
    dto: CreateInventoryItemDto,
    organizationId: bigint,
    userId: bigint,
  ): Promise<InventoryItem> {
    await this.assertReferencesOwned(
      organizationId,
      userId,
      dto.storageLocationId != null ? BigInt(dto.storageLocationId) : undefined,
      dto.collectionId != null ? BigInt(dto.collectionId) : undefined,
    );
    const item = await this.prisma.inventoryItem.create({
      data: {
        name: dto.name,
        type: dto.type,
        quantity: dto.quantity ?? 0,
        unit: dto.unit ?? null,
        minQuantity: dto.minQuantity ?? null,
        lotNumber: dto.lotNumber ?? null,
        supplier: dto.supplier ?? null,
        expirationDate: dto.expirationDate ? new Date(dto.expirationDate) : null,
        storageLocationId: dto.storageLocationId ? BigInt(dto.storageLocationId) : null,
        notes: dto.notes ?? null,
        collectionId: dto.collectionId ? BigInt(dto.collectionId) : null,
        organizationId,
        createdById: userId,
      },
    });
    await this.recordActivity('create', userId, String(item.id));
    return item;
  }

  async update(
    id: bigint,
    dto: UpdateInventoryItemDto,
    organizationId: bigint,
    userId: bigint,
  ): Promise<InventoryItem> {
    await this.findEditable(id, organizationId, userId);

    const expirationDate = resolveOptionalDate(dto.expirationDate);
    const storageLocationId = resolveOptionalBigInt(dto.storageLocationId);
    const collectionId = resolveOptionalBigInt(dto.collectionId);

    await this.assertReferencesOwned(organizationId, userId, storageLocationId, collectionId);

    const updated = await this.prisma.inventoryItem.update({
      where: { id },
      data: {
        name: dto.name,
        type: dto.type,
        quantity: dto.quantity,
        unit: dto.unit,
        minQuantity: dto.minQuantity,
        lotNumber: dto.lotNumber,
        supplier: dto.supplier,
        expirationDate,
        storageLocationId,
        notes: dto.notes,
        collectionId,
      },
    });
    await this.recordActivity('update', userId, String(id));
    return updated;
  }

  async delete(id: bigint, organizationId: bigint, userId: bigint): Promise<void> {
    await this.findEditable(id, organizationId, userId);
    await this.prisma.inventoryItem.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    await this.recordActivity('delete', userId, String(id));
  }

  /**
   * Decrement an item's stock by `amount` — the SPI a notebook MATERIAL block
   * calls when a quantity is recorded against it (user requirement: "quand la
   * quantité est ajoutée [elle] doit être enlevée de l'inventaire"). Guards
   * against over-consumption. Returns the updated item.
   */
  async consume(
    id: bigint,
    amount: number,
    organizationId: bigint,
    userId: bigint,
  ): Promise<InventoryItem> {
    if (amount <= 0) {
      throw new BadRequestException('Consumption amount must be positive');
    }
    const item = await this.findEditable(id, organizationId, userId);
    if (item.quantity < amount) {
      throw new BadRequestException(
        `Insufficient stock for "${item.name}" (available ${item.quantity}, requested ${amount})`,
      );
    }
    const updated = await this.prisma.inventoryItem.update({
      where: { id: item.id },
      data: { quantity: { decrement: amount } },
    });
    await this.recordActivity('consume', userId, String(item.id), undefined, organizationId);
    return updated;
  }

  /**
   * Increment an item's stock by `amount` — the reverse SPI of {@link consume},
   * called when a notebook MATERIAL usage is removed (correction). Best-effort:
   * a missing/soft-deleted item is silently ignored so deleting a usage never
   * fails just because the item is gone.
   */
  async restock(
    id: bigint,
    amount: number,
    organizationId: bigint,
    userId: bigint,
  ): Promise<void> {
    if (amount <= 0) return;
    const item = await this.prisma.inventoryItem.findFirst({
      where: { id, organizationId, deletedAt: null },
    });
    if (!item) return;
    await this.prisma.inventoryItem.update({
      where: { id: item.id },
      data: { quantity: { increment: amount } },
    });
    await this.recordActivity('restock', userId, String(item.id), undefined, organizationId);
  }

  async restore(id: bigint, organizationId: bigint, userId: bigint): Promise<InventoryItem> {
    const item = await this.prisma.inventoryItem.findFirst({
      where: { id, organizationId, deletedAt: { not: null } },
    });
    if (!item) {
      throw new NotFoundException(`Deleted inventory item ${id} not found`);
    }
    const restored = await this.prisma.inventoryItem.update({
      where: { id },
      data: { deletedAt: null },
    });
    await this.recordActivity('restore', userId, String(id));
    return restored;
  }

  async search(organizationId: bigint, userId: bigint, query: string): Promise<InventoryItem[]> {
    const viewable = await this.collectionAccess.viewableCollectionIdsForModule(
      userId,
      [organizationId],
      this.moduleKey,
    );
    return this.prisma.inventoryItem.findMany({
      where: {
        deletedAt: null,
        // AND-composed so the access-scope OR and the text-search OR never merge.
        AND: [
          orgOrCollectionScope(organizationId, viewable),
          {
            OR: [
              { name: { contains: query, mode: 'insensitive' } },
              { type: { contains: query, mode: 'insensitive' } },
              { lotNumber: { contains: query, mode: 'insensitive' } },
              { supplier: { contains: query, mode: 'insensitive' } },
              { notes: { contains: query, mode: 'insensitive' } },
            ],
          },
        ],
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async computeLocationFullPath(
    locationId: bigint | null,
    organizationId: bigint,
  ): Promise<string | null> {
    if (!locationId) return null;
    const chain = await resolveLocationAncestry(this.prisma, locationId, organizationId);
    return chain.length ? chain.map((c) => c.name).join(' > ') : null;
  }

  async exportCsv(organizationId: bigint): Promise<string> {
    const items = await this.prisma.inventoryItem.findMany({
      where: { organizationId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });
    return buildInventoryCsv(items);
  }
}
