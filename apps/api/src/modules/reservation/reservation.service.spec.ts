import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';

import { startTestPostgres, type TestPostgresHandle } from '../../../test/helpers/test-postgres';
import { AuditService } from '../../common/audit/audit.service';
import { CollectionAccessResolver } from '../../common/collection/collection-access.resolver';
import { PrismaService } from '../../prisma/prisma.service';
import type { CreateReservationDto } from './dto/create-reservation.dto';
import { ReservationService } from './reservation.service';

describe('ReservationService (integration)', () => {
  let pg: TestPostgresHandle;
  let service: ReservationService;
  let prisma: PrismaService;
  let audit: { record: jest.Mock };

  const OWNER = 1n;
  const OTHER = 2n;
  // AgDR-LOCAL-0038: equipment is ORG-owned. ORG is the caller's active lab;
  // ORG_OTHER is a different lab — the cross-org BOPLA negative case targets it.
  const ORG = 10n;
  const ORG_OTHER = 20n;

  beforeAll(async () => {
    pg = await startTestPostgres();
    audit = { record: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ReservationService,
        PrismaService,
        // Real resolver against the test DB — exercises the AgDR-LOCAL-0023
        // collection-inheritance wiring end to end, not a stub.
        CollectionAccessResolver,
        { provide: AuditService, useValue: audit },
      ],
    }).compile();

    service = module.get(ReservationService);
    prisma = module.get(PrismaService);
    await prisma.onModuleInit();
  }, 60_000);

  afterAll(async () => {
    await prisma?.onApplicationShutdown();
    await pg.cleanup();
  }, 60_000);

  afterEach(async () => {
    audit.record.mockClear();
    await prisma.reservation.deleteMany();
    await prisma.equipment.deleteMany();
    await prisma.collection.deleteMany();
  });

  /** Create an org-owned equipment row and return its id (reservation FK target). */
  const makeEquipment = async (organizationId = ORG, name = 'Centrifuge'): Promise<bigint> => {
    const eq = await prisma.equipment.create({ data: { name, organizationId } });
    return eq.id;
  };

  const dto = (
    equipmentId: bigint,
    extra: Partial<CreateReservationDto> = {},
  ): CreateReservationDto => {
    const base: CreateReservationDto = {
      equipmentId: Number(equipmentId),
      startDate: '2026-07-01T09:00:00.000Z',
      endDate: '2026-07-01T11:00:00.000Z',
      purpose: 'PCR run',
    };
    return { ...base, ...extra };
  };

  it('creates a reservation (PENDING), records a create activity, and enriches the equipment name', async () => {
    const equipmentId = await makeEquipment(ORG, 'Thermocycler');
    const created = await service.create(dto(equipmentId), OWNER, [ORG]);

    expect(created.status).toBe('PENDING');
    expect(created.equipmentName).toBe('Thermocycler');
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'reservation.create',
        targetType: 'reservation',
        targetId: String(created.id),
      }),
    );
  });

  it('create rejects an equipmentId the caller does not own (BOPLA guard)', async () => {
    const foreignEquipment = await makeEquipment(ORG_OTHER);
    await expect(service.create(dto(foreignEquipment), OWNER, [ORG])).rejects.toThrow(
      BadRequestException,
    );
  });

  it('create rejects a collectionId the caller cannot edit', async () => {
    const equipmentId = await makeEquipment(ORG);
    // Org-owned collection (AgDR-LOCAL-0023) of ANOTHER lab, created by OTHER,
    // default OWNER_ONLY edit policy — the caller has no edit grant on it.
    const foreignCollection = await prisma.collection.create({
      data: {
        name: 'Theirs',
        moduleId: 'reservation',
        organizationId: ORG_OTHER,
        createdById: OTHER,
      },
    });
    await expect(
      service.create(dto(equipmentId, { collectionId: Number(foreignCollection.id) }), OWNER, [
        ORG,
      ]),
    ).rejects.toThrow(BadRequestException);
  });

  it('create rejects an overlapping reservation on the same equipment (double-booking guard)', async () => {
    const equipmentId = await makeEquipment(ORG);
    await service.create(dto(equipmentId), OWNER, [ORG]);
    // Same window → overlaps → must conflict.
    await expect(service.create(dto(equipmentId), OWNER, [ORG])).rejects.toThrow(ConflictException);
  });

  it('create rejects a partially-overlapping window on the same equipment', async () => {
    const equipmentId = await makeEquipment(ORG);
    await service.create(dto(equipmentId), OWNER, [ORG]); // 09:00–11:00
    await expect(
      service.create(
        dto(equipmentId, {
          startDate: '2026-07-01T10:00:00.000Z',
          endDate: '2026-07-01T12:00:00.000Z',
        }),
        OWNER,
        [ORG],
      ),
    ).rejects.toThrow(ConflictException);
  });

  it('create allows an adjacent (non-overlapping) window on the same equipment', async () => {
    const equipmentId = await makeEquipment(ORG);
    await service.create(dto(equipmentId), OWNER, [ORG]); // 09:00–11:00
    // Starts exactly when the first ends — half-open [start, end), no overlap.
    const second = await service.create(
      dto(equipmentId, {
        startDate: '2026-07-01T11:00:00.000Z',
        endDate: '2026-07-01T13:00:00.000Z',
      }),
      OWNER,
      [ORG],
    );
    expect(second.status).toBe('PENDING');
  });

  it('update rejects moving a reservation into a slot that overlaps another', async () => {
    const equipmentId = await makeEquipment(ORG);
    await service.create(dto(equipmentId), OWNER, [ORG]); // 09:00–11:00
    const second = await service.create(
      dto(equipmentId, {
        startDate: '2026-07-01T13:00:00.000Z',
        endDate: '2026-07-01T15:00:00.000Z',
      }),
      OWNER,
      [ORG],
    );
    // Move `second` back onto the first reservation's window → conflict.
    await expect(
      service.update(
        second.id,
        { startDate: '2026-07-01T09:30:00.000Z', endDate: '2026-07-01T10:30:00.000Z' },
        OWNER,
        [ORG],
      ),
    ).rejects.toThrow(ConflictException);
  });

  it('update allows editing a reservation in place (does not conflict with itself)', async () => {
    const equipmentId = await makeEquipment(ORG);
    const created = await service.create(dto(equipmentId), OWNER, [ORG]);
    const updated = await service.update(created.id, { purpose: 'Updated purpose' }, OWNER, [ORG]);
    expect(updated.purpose).toBe('Updated purpose');
  });

  it('findById throws NotFoundException for the wrong owner', async () => {
    const equipmentId = await makeEquipment(ORG);
    const created = await service.create(dto(equipmentId), OWNER, [ORG]);
    await expect(service.findById(created.id, OTHER, [])).rejects.toThrow(NotFoundException);
  });

  it('confirm flips PENDING → CONFIRMED', async () => {
    const equipmentId = await makeEquipment(ORG);
    const created = await service.create(dto(equipmentId), OWNER, [ORG]);
    const confirmed = await service.confirm(created.id, OWNER);
    expect(confirmed.status).toBe('CONFIRMED');
  });

  it('confirm rejects a non-PENDING reservation', async () => {
    const equipmentId = await makeEquipment(ORG);
    const created = await service.create(dto(equipmentId), OWNER, [ORG]);
    await service.confirm(created.id, OWNER);
    await expect(service.confirm(created.id, OWNER)).rejects.toThrow(BadRequestException);
  });

  it('cancel flips status to CANCELLED, then rejects a second cancel', async () => {
    const equipmentId = await makeEquipment(ORG);
    const created = await service.create(dto(equipmentId), OWNER, [ORG]);
    const cancelled = await service.cancel(created.id, OWNER);
    expect(cancelled.status).toBe('CANCELLED');
    await expect(service.cancel(created.id, OWNER)).rejects.toThrow(BadRequestException);
  });

  it('soft delete excludes the reservation, restore brings it back', async () => {
    const equipmentId = await makeEquipment(ORG);
    const created = await service.create(dto(equipmentId), OWNER, [ORG]);

    await service.delete(created.id, OWNER, []);
    expect(await service.findAllByOwner(OWNER, [])).toHaveLength(0);

    const restored = await service.restore(created.id, OWNER);
    expect(restored.id).toBe(created.id);
    expect(await service.findAllByOwner(OWNER, [])).toHaveLength(1);
  });

  it('findAllByOwner isolates by owner', async () => {
    const mine = await makeEquipment(ORG);
    const theirs = await makeEquipment(ORG_OTHER);
    await service.create(dto(mine), OWNER, [ORG]);
    await service.create(dto(theirs), OTHER, [ORG_OTHER]);

    const results = await service.findAllByOwner(OWNER, []);
    expect(results).toHaveLength(1);
  });
});
