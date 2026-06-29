import { NotFoundException } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';

import { startTestPostgres, type TestPostgresHandle } from '../../../test/helpers/test-postgres';
import { AuditService } from '../../common/audit/audit.service';
import { CollectionAccessResolver } from '../../common/collection/collection-access.resolver';
import { EquipmentStatus } from '../../common/enums';
import { PrismaService } from '../../prisma/prisma.service';
import { EquipmentService } from './equipment.service';

describe('EquipmentService (integration)', () => {
  let pg: TestPostgresHandle;
  let service: EquipmentService;
  let prisma: PrismaService;

  const OWNER = 1n;
  const OTHER = 2n;
  const USER = 10n;
  const OTHER_USER = 20n;

  beforeAll(async () => {
    pg = await startTestPostgres();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EquipmentService,
        PrismaService,
        // Real resolver against the test DB — exercises the AgDR-LOCAL-0023
        // collection-inheritance wiring end to end, not a stub.
        CollectionAccessResolver,
        { provide: AuditService, useValue: { record: jest.fn() } },
      ],
    }).compile();

    service = module.get(EquipmentService);
    prisma = module.get(PrismaService);
    await prisma.onModuleInit();
  }, 60_000);

  afterAll(async () => {
    await prisma?.onApplicationShutdown();
    await pg.cleanup();
  }, 60_000);

  afterEach(async () => {
    await prisma.equipment.deleteMany();
    await prisma.storageLocation.deleteMany();
    await prisma.collectionMembership.deleteMany();
    await prisma.collection.deleteMany();
  });

  const fixture = (name = 'Centrifugeuse', extra: Record<string, unknown> = {}) => ({
    name,
    type: 'Centrifugation',
    brand: 'Eppendorf',
    model: '5810R',
    serialNumber: 'SN001',
    status: EquipmentStatus.OPERATIONAL,
    ...extra,
  });

  it('creates equipment and retrieves it by id', async () => {
    const eq = await service.create(fixture(), OWNER, USER);
    const found = await service.findById(eq.id, OWNER, USER);
    expect(found.name).toBe('Centrifugeuse');
    expect(found.brand).toBe('Eppendorf');
  });

  it('findById throws NotFoundException if wrong owner', async () => {
    const eq = await service.create(fixture(), OWNER, USER);
    await expect(service.findById(eq.id, OTHER, OTHER_USER)).rejects.toThrow(NotFoundException);
  });

  it('findAll isolates by owner', async () => {
    await service.create(fixture('PCR machine'), OWNER, USER);
    await service.create(fixture('Microscope'), OTHER, USER);
    const results = await service.findAll(OWNER, USER);
    expect(results).toHaveLength(1);
    expect(results[0]!.name).toBe('PCR machine');
  });

  it('findPaged returns page and total', async () => {
    await service.create(fixture('A'), OWNER, USER);
    await service.create(fixture('B'), OWNER, USER);
    const result = await service.findPaged(OWNER, USER, 0, 10);
    expect(result.totalElements).toBe(2);
    expect(result.content).toHaveLength(2);
  });

  // --- AgDR-LOCAL-0023: records inherit the access of the collection they are filed into ---

  it('findById falls back to collection-inherited access for a non-owner-org collection member', async () => {
    // OWNER's org owns the equipment and files it into one of its collections;
    // OTHER_USER belongs to org OTHER but holds a VIEWER membership on that
    // collection — the record must be reachable through the module endpoint.
    const collection = await prisma.collection.create({
      data: {
        name: 'Shared rigs',
        moduleId: 'equipment',
        organizationId: OWNER,
        createdById: USER,
      },
    });
    await prisma.collectionMembership.create({
      data: { collectionId: collection.id, userId: OTHER_USER, role: 'VIEWER' },
    });
    const eq = await service.create(
      fixture('Shared centrifuge', { collectionId: Number(collection.id) }),
      OWNER,
      USER,
    );

    const found = await service.findById(eq.id, OTHER, OTHER_USER);
    expect(found.id).toBe(eq.id);
    expect(found.name).toBe('Shared centrifuge');

    // Control: without the membership the same cross-org read stays NotFound.
    await prisma.collectionMembership.deleteMany();
    await expect(service.findById(eq.id, OTHER, OTHER_USER)).rejects.toThrow(NotFoundException);
  });

  it('update modifies the status', async () => {
    const eq = await service.create(fixture(), OWNER, USER);
    const updated = await service.update(
      eq.id,
      { status: EquipmentStatus.MAINTENANCE },
      OWNER,
      USER,
    );
    expect(updated.status).toBe(EquipmentStatus.MAINTENANCE);
  });

  it('soft delete — excludes from findAll', async () => {
    const eq = await service.create(fixture(), OWNER, USER);
    await service.delete(eq.id, OWNER, USER);
    const all = await service.findAll(OWNER, USER);
    expect(all).toHaveLength(0);
  });

  it('restore — puts back into findAll', async () => {
    const eq = await service.create(fixture(), OWNER, USER);
    await service.delete(eq.id, OWNER, USER);
    await service.restore(eq.id, OWNER, USER);
    const all = await service.findAll(OWNER, USER);
    expect(all).toHaveLength(1);
  });

  it('search finds by name', async () => {
    await service.create(fixture('Centrifugeuse Eppendorf'), OWNER, USER);
    await service.create(
      fixture('Spectrophotomètre UV', {
        type: 'Spectroscopie',
        brand: 'Shimadzu',
        model: 'UV-1280',
      }),
      OWNER,
      USER,
    );
    const results = await service.search(OWNER, USER, 'centri');
    expect(results).toHaveLength(1);
    expect(results[0]!.name).toBe('Centrifugeuse Eppendorf');
  });

  it('computeLocationFullPath returns nulls if locationId is null', async () => {
    const result = await service.computeLocationFullPath(null, OWNER);
    expect(result.fullPath).toBeNull();
    expect(result.fullPathNames).toBeNull();
  });

  it('computeLocationFullPath returns the hierarchical path', async () => {
    const parent = await prisma.storageLocation.create({
      data: { name: 'Labo A', code: 'LA', type: 'ROOM', organizationId: OWNER },
    });
    const child = await prisma.storageLocation.create({
      data: {
        name: 'Étagère 1',
        code: 'ET1',
        type: 'SHELF',
        organizationId: OWNER,
        parentLocationId: parent.id,
      },
    });
    const result = await service.computeLocationFullPath(child.id, OWNER);
    expect(result.fullPath).toBe('LA > ET1');
    expect(result.fullPathNames).toBe('Labo A > Étagère 1');
  });
});
