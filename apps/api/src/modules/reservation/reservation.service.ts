import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma, Reservation } from '@prisma/client';
import { ReservationStatus } from '@prisma/client';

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
import { CreateReservationDto } from './dto/create-reservation.dto';
import { UpdateReservationDto } from './dto/update-reservation.dto';

// The Reservation model holds a raw `equipmentId` FK (no Prisma relation), so the
// equipment name is resolved with a single batched lookup and attached for the
// DTO mapping — the frontend needs it for every reservation view.
export type ReservationWithEquipmentName = Reservation & {
  equipmentName: string | null;
};

@Injectable()
export class ReservationService extends BaseCollectionService {
  // AgDR-LOCAL-0032 — record entity-grained audit (`reservation.<verb>`) so the
  // Activity panel shows a clean trail, not the request-grained `PUT /api/v1/...`.
  protected readonly entityType = 'reservation';
  // Personal module (AgDR-LOCAL-0038): the model is owner-scoped, not org-owned,
  // so the base bulk operations scope by `ownerId`.
  protected readonly orgField = 'ownerId';
  protected get delegate(): CollectionDelegate {
    return this.prisma.reservation;
  }

  /** Catalogue key (module-catalogue.ts) for collection-inheritance resolution. */
  private readonly moduleKey = 'reservation';

  constructor(
    private readonly prisma: PrismaService,
    private readonly collectionAccess: CollectionAccessResolver,
    audit: AuditService,
  ) {
    super(audit);
  }

  /** Attach the equipment name to a batch of reservations (one extra query). */
  private async withEquipmentNames(
    reservations: Reservation[],
  ): Promise<ReservationWithEquipmentName[]> {
    if (reservations.length === 0) return [];
    const equipmentIds = [...new Set(reservations.map((r) => r.equipmentId))];
    // Equipment is ORG-owned (AgDR-LOCAL-0038) while reservations stay owner-scoped;
    // the stored equipmentId FK was validated against the caller's active org at
    // write time (assertRefsOwned), so the name lookup needs no ownership filter.
    const equipments = await this.prisma.equipment.findMany({
      where: { id: { in: equipmentIds }, deletedAt: null },
      select: { id: true, name: true },
    });
    const nameById = new Map(equipments.map((e) => [e.id, e.name]));
    return reservations.map((r) => ({
      ...r,
      equipmentName: nameById.get(r.equipmentId) ?? null,
    }));
  }

  private async withEquipmentName(reservation: Reservation): Promise<ReservationWithEquipmentName> {
    const equipment = await this.prisma.equipment.findFirst({
      where: { id: reservation.equipmentId, deletedAt: null },
      select: { name: true },
    });
    return { ...reservation, equipmentName: equipment?.name ?? null };
  }

  /** Owner-only lookup — for the mutations that stay strictly owner-scoped. */
  private async findOwned(id: bigint, ownerId: bigint): Promise<Reservation> {
    const entry = await this.prisma.reservation.findFirst({
      where: { id, ownerId, deletedAt: null },
    });
    if (!entry) {
      throw new NotFoundException(`Reservation ${id} not found`);
    }
    return entry;
  }

  /**
   * Owner-scoped lookup with the collection-EDITOR fallback (AgDR-LOCAL-0023): a
   * non-owner caller may mutate a record filed into a collection they can edit.
   * One extra query only on the fallback path.
   */
  private async findEditable(id: bigint, ownerId: bigint, orgIds: bigint[]): Promise<Reservation> {
    const entry = await this.prisma.reservation.findFirst({
      where: { id, ownerId, deletedAt: null },
    });
    if (entry) return entry;
    const shared = await this.prisma.reservation.findFirst({
      where: { id, deletedAt: null },
    });
    if (
      shared &&
      (await this.collectionAccess.canEditCollection(shared.collectionId, ownerId, orgIds))
    ) {
      return shared;
    }
    throw new NotFoundException(`Reservation ${id} not found`);
  }

  async findAllByOwner(ownerId: bigint, orgIds: bigint[]): Promise<ReservationWithEquipmentName[]> {
    const viewable = await this.collectionAccess.viewableCollectionIdsForModule(
      ownerId,
      orgIds,
      this.moduleKey,
    );
    const reservations = await this.prisma.reservation.findMany({
      where: { deletedAt: null, AND: [ownerOrCollectionScope(ownerId, viewable)] },
      orderBy: { startDate: 'desc' },
    });
    return this.withEquipmentNames(reservations);
  }

  async findPagedByOwner(
    ownerId: bigint,
    orgIds: bigint[],
    page: number,
    size: number,
  ): Promise<{
    content: ReservationWithEquipmentName[];
    totalElements: number;
  }> {
    const viewable = await this.collectionAccess.viewableCollectionIdsForModule(
      ownerId,
      orgIds,
      this.moduleKey,
    );
    const where: Prisma.ReservationWhereInput = {
      deletedAt: null,
      AND: [ownerOrCollectionScope(ownerId, viewable)],
    };
    const [content, totalElements] = await this.prisma.$transaction([
      this.prisma.reservation.findMany({
        where,
        orderBy: { startDate: 'desc' },
        skip: page * size,
        take: size,
      }),
      this.prisma.reservation.count({ where }),
    ]);
    return { content: await this.withEquipmentNames(content), totalElements };
  }

  async findById(
    id: bigint,
    ownerId: bigint,
    orgIds: bigint[],
  ): Promise<ReservationWithEquipmentName> {
    const entry = await this.prisma.reservation.findFirst({
      where: { id, ownerId, deletedAt: null },
    });
    if (entry) return this.withEquipmentName(entry);
    // AgDR-LOCAL-0023 fallback: visible when filed into a collection the caller may view.
    const shared = await this.prisma.reservation.findFirst({
      where: { id, deletedAt: null },
    });
    if (
      shared &&
      (await this.collectionAccess.canViewCollection(shared.collectionId, ownerId, orgIds))
    ) {
      return this.withEquipmentName(shared);
    }
    throw new NotFoundException(`Reservation ${id} not found`);
  }

  /**
   * Reject an equipmentId / collectionId the caller may not use — an unvalidated
   * cross-tenant id is a BOPLA vector (OWASP API3:2023, pentest #464). Equipment is
   * ORG-owned (AgDR-LOCAL-0038), so it is checked against the caller's ACTIVE
   * ORGANISATION(s); a collection is assignable when the caller has EDITOR-level
   * access on it (AgDR-LOCAL-0023 — creator, TEAM edit policy, or EDITOR membership).
   */
  private async assertRefsOwned(
    ownerId: bigint,
    orgIds: bigint[],
    equipmentId: bigint | null | undefined,
    collectionId: bigint | null | undefined,
  ): Promise<void> {
    if (equipmentId != null) {
      const eq = await this.prisma.equipment.findFirst({
        where: { id: equipmentId, organizationId: { in: orgIds }, deletedAt: null },
        select: { id: true },
      });
      if (!eq) throw new BadRequestException('Invalid equipment');
    }
    if (collectionId != null) {
      const allowed = await this.collectionAccess.canEditCollection(collectionId, ownerId, orgIds);
      if (!allowed) throw new BadRequestException('Invalid collection');
    }
  }

  /**
   * Server-side double-booking guard: equipment is a SHARED resource, so the
   * conflict check spans ALL owners (not owner-scoped). Two reservations on the
   * same equipment conflict when their half-open windows overlap:
   * `existing.startDate < requested.end AND existing.endDate > requested.start`.
   * On update, `excludeId` skips the reservation being edited against itself.
   */
  private async assertNoOverlap(
    equipmentId: bigint,
    start: Date,
    end: Date,
    excludeId?: bigint,
  ): Promise<void> {
    const conflict = await this.prisma.reservation.findFirst({
      where: {
        equipmentId,
        deletedAt: null,
        startDate: { lt: end },
        endDate: { gt: start },
        ...(excludeId != null ? { id: { not: excludeId } } : {}),
      },
      select: { id: true },
    });
    if (conflict) {
      throw new ConflictException('Equipment already reserved for this time slot');
    }
  }

  async create(
    dto: CreateReservationDto,
    ownerId: bigint,
    orgIds: bigint[],
  ): Promise<ReservationWithEquipmentName> {
    await this.assertRefsOwned(
      ownerId,
      orgIds,
      dto.equipmentId != null ? BigInt(dto.equipmentId) : undefined,
      dto.collectionId != null ? BigInt(dto.collectionId) : undefined,
    );
    const startDate = new Date(dto.startDate);
    const endDate = new Date(dto.endDate);
    await this.assertNoOverlap(BigInt(dto.equipmentId), startDate, endDate);
    const entry = await this.prisma.reservation.create({
      data: {
        equipmentId: BigInt(dto.equipmentId),
        startDate,
        endDate,
        status: ReservationStatus.PENDING,
        purpose: dto.purpose ?? null,
        notes: dto.notes ?? null,
        collectionId: dto.collectionId ? BigInt(dto.collectionId) : null,
        ownerId,
      },
    });
    await this.recordActivity('create', ownerId, String(entry.id));
    return this.withEquipmentName(entry);
  }

  async update(
    id: bigint,
    dto: UpdateReservationDto,
    ownerId: bigint,
    orgIds: bigint[],
  ): Promise<ReservationWithEquipmentName> {
    const current = await this.findEditable(id, ownerId, orgIds);
    let collectionId: bigint | null | undefined;
    if (dto.collectionId !== undefined) {
      collectionId = dto.collectionId ? BigInt(dto.collectionId) : null;
    }
    await this.assertRefsOwned(
      ownerId,
      orgIds,
      dto.equipmentId != null ? BigInt(dto.equipmentId) : undefined,
      collectionId,
    );
    // Re-check for double-booking against the effective (post-update) window and
    // equipment, excluding this reservation itself.
    const effectiveEquipmentId =
      dto.equipmentId === undefined ? current.equipmentId : BigInt(dto.equipmentId);
    const effectiveStart = dto.startDate ? new Date(dto.startDate) : current.startDate;
    const effectiveEnd = dto.endDate ? new Date(dto.endDate) : current.endDate;
    await this.assertNoOverlap(effectiveEquipmentId, effectiveStart, effectiveEnd, id);
    const entry = await this.prisma.reservation.update({
      where: { id },
      data: {
        equipmentId: dto.equipmentId === undefined ? undefined : BigInt(dto.equipmentId),
        startDate: dto.startDate ? new Date(dto.startDate) : undefined,
        endDate: dto.endDate ? new Date(dto.endDate) : undefined,
        purpose: dto.purpose,
        notes: dto.notes,
        collectionId,
      },
    });
    await this.recordActivity('update', ownerId, String(id));
    return this.withEquipmentName(entry);
  }

  async confirm(id: bigint, ownerId: bigint): Promise<ReservationWithEquipmentName> {
    const entry = await this.findOwned(id, ownerId);
    if (entry.status !== ReservationStatus.PENDING) {
      throw new BadRequestException(
        `Cannot confirm: current status is ${entry.status}, must be PENDING`,
      );
    }
    const updated = await this.prisma.reservation.update({
      where: { id },
      data: { status: ReservationStatus.CONFIRMED },
    });
    await this.recordActivity('update', ownerId, String(id));
    return this.withEquipmentName(updated);
  }

  async cancel(id: bigint, ownerId: bigint): Promise<ReservationWithEquipmentName> {
    const entry = await this.findOwned(id, ownerId);
    if (entry.status === ReservationStatus.CANCELLED) {
      throw new BadRequestException('Reservation is already cancelled');
    }
    const updated = await this.prisma.reservation.update({
      where: { id },
      data: { status: ReservationStatus.CANCELLED },
    });
    await this.recordActivity('update', ownerId, String(id));
    return this.withEquipmentName(updated);
  }

  async delete(id: bigint, ownerId: bigint, orgIds: bigint[]): Promise<void> {
    await this.findEditable(id, ownerId, orgIds);
    await this.prisma.reservation.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    await this.recordActivity('delete', ownerId, String(id));
  }

  // batchDelete is inherited from BaseCollectionService (owner-scoped soft-delete
  // + entity-grained `reservation.batchDelete` audit) — AgDR-LOCAL-0032 §3.

  async restore(id: bigint, ownerId: bigint): Promise<ReservationWithEquipmentName> {
    const entry = await this.prisma.reservation.findFirst({
      where: { id, ownerId, deletedAt: { not: null } },
    });
    if (!entry) {
      throw new NotFoundException(`Reservation ${id} not found`);
    }
    const restored = await this.prisma.reservation.update({
      where: { id },
      data: { deletedAt: null },
    });
    await this.recordActivity('restore', ownerId, String(id));
    return this.withEquipmentName(restored);
  }

  async search(
    ownerId: bigint,
    orgIds: bigint[],
    query: string,
  ): Promise<ReservationWithEquipmentName[]> {
    const where = await this.buildSearchWhere(ownerId, orgIds, query);
    const reservations = await this.prisma.reservation.findMany({
      where,
      orderBy: { startDate: 'desc' },
    });
    return this.withEquipmentNames(reservations);
  }

  async searchPaged(
    ownerId: bigint,
    orgIds: bigint[],
    query: string,
    page: number,
    size: number,
  ): Promise<{
    content: ReservationWithEquipmentName[];
    totalElements: number;
  }> {
    const where = await this.buildSearchWhere(ownerId, orgIds, query);
    const [content, totalElements] = await this.prisma.$transaction([
      this.prisma.reservation.findMany({
        where,
        orderBy: { startDate: 'desc' },
        skip: page * size,
        take: size,
      }),
      this.prisma.reservation.count({ where }),
    ]);
    return { content: await this.withEquipmentNames(content), totalElements };
  }

  private async buildSearchWhere(
    ownerId: bigint,
    orgIds: bigint[],
    query: string,
  ): Promise<Prisma.ReservationWhereInput> {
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
            { purpose: { contains: query, mode: 'insensitive' } },
            { notes: { contains: query, mode: 'insensitive' } },
          ],
        },
      ],
    };
  }

  async exportCsv(ownerId: bigint): Promise<string> {
    const entries = await this.prisma.reservation.findMany({
      where: { ownerId, deletedAt: null },
      orderBy: { startDate: 'desc' },
    });

    const header = 'id,equipmentId,startDate,endDate,status,purpose,notes,createdAt,updatedAt';
    const rows = entries.map((e) =>
      [
        e.id.toString(),
        e.equipmentId.toString(),
        e.startDate.toISOString(),
        e.endDate.toISOString(),
        escapeCsvCell(e.status),
        escapeCsvCell(e.purpose ?? ''),
        escapeCsvCell(e.notes ?? ''),
        e.createdAt.toISOString(),
        e.updatedAt.toISOString(),
      ].join(','),
    );

    return [header, ...rows].join('\n');
  }
}
