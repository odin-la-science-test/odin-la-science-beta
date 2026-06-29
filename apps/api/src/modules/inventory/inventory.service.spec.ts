import { NotFoundException } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';

import { startTestPostgres, type TestPostgresHandle } from '../../../test/helpers/test-postgres';
import { AuditService } from '../../common/audit/audit.service';
import { CollectionAccessResolver } from '../../common/collection/collection-access.resolver';
import { PrismaService } from '../../prisma/prisma.service';
import { InventoryService } from './inventory.service';

describe('InventoryService (integration)', () => {
  let pg: TestPostgresHandle;
  let service: InventoryService;
  let prisma: PrismaService;

  const OWNER = 1n;
  const OTHER = 2n;
  const USER = 1n;
  const OTHER_USER = 99n;

  beforeAll(async () => {
    pg = await startTestPostgres();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        InventoryService,
        PrismaService,
        // Real resolver against the test DB — exercises the AgDR-LOCAL-0023
        // collection-inheritance wiring end to end, not a stub.
        CollectionAccessResolver,
        { provide: AuditService, useValue: { record: jest.fn() } },
      ],
    }).compile();

    service = module.get(InventoryService);
    prisma = module.get(PrismaService);
    await prisma.onModuleInit();
  }, 60_000);

  afterAll(async () => {
    await prisma?.onApplicationShutdown();
    await pg.cleanup();
  }, 60_000);

  afterEach(async () => {
    await prisma.inventoryItem.deleteMany();
    await prisma.storageLocation.deleteMany();
    await prisma.collectionMembership.deleteMany();
    await prisma.collection.deleteMany();
  });

  const fixture = (name = 'Éthanol 95%', extra: Record<string, unknown> = {}) => ({
    name,
    type: 'REACTIF',
    quantity: 5,
    unit: 'L',
    minQuantity: 1,
    lotNumber: 'LOT001',
    supplier: 'Sigma-Aldrich',
    ...extra,
  });

  it('creates an item and retrieves it by id', async () => {
    const item = await service.create(fixture(), OWNER, USER);
    const found = await service.findById(item.id, OWNER, USER);
    expect(found.name).toBe('Éthanol 95%');
    expect(found.quantity).toBe(5);
  });

  it('findById throws NotFoundException if wrong owner', async () => {
    const item = await service.create(fixture(), OWNER, USER);
    await expect(service.findById(item.id, OTHER, OTHER_USER)).rejects.toThrow(NotFoundException);
  });

  it('findAll isolates by owner', async () => {
    await service.create(fixture('Éthanol'), OWNER, USER);
    await service.create(fixture('Méthanol'), OTHER, USER);
    const results = await service.findAll(OWNER, USER);
    expect(results).toHaveLength(1);
    expect(results[0]!.name).toBe('Éthanol');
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
    // OWNER's org owns the item and files it into one of its collections;
    // OTHER_USER belongs to org OTHER but holds a VIEWER membership on that
    // collection — the record must be reachable through the module endpoint.
    const collection = await prisma.collection.create({
      data: {
        name: 'Shared stock',
        moduleId: 'inventory',
        organizationId: OWNER,
        createdById: USER,
      },
    });
    await prisma.collectionMembership.create({
      data: { collectionId: collection.id, userId: OTHER_USER, role: 'VIEWER' },
    });
    const item = await service.create(
      fixture('Shared reagent', { collectionId: Number(collection.id) }),
      OWNER,
      USER,
    );

    const found = await service.findById(item.id, OTHER, OTHER_USER);
    expect(found.id).toBe(item.id);
    expect(found.name).toBe('Shared reagent');

    // Control: without the membership the same cross-org read stays NotFound.
    await prisma.collectionMembership.deleteMany();
    await expect(service.findById(item.id, OTHER, OTHER_USER)).rejects.toThrow(NotFoundException);
  });

  it('update modifies the quantity', async () => {
    const item = await service.create(fixture(), OWNER, USER);
    const updated = await service.update(item.id, { quantity: 10 }, OWNER, USER);
    expect(updated.quantity).toBe(10);
  });

  it('soft delete — excludes from findAll', async () => {
    const item = await service.create(fixture(), OWNER, USER);
    await service.delete(item.id, OWNER, USER);
    const all = await service.findAll(OWNER, USER);
    expect(all).toHaveLength(0);
  });

  it('restore — puts back into findAll', async () => {
    const item = await service.create(fixture(), OWNER, USER);
    await service.delete(item.id, OWNER, USER);
    await service.restore(item.id, OWNER, USER);
    const all = await service.findAll(OWNER, USER);
    expect(all).toHaveLength(1);
  });

  it('search finds by name', async () => {
    await service.create(fixture('Éthanol 95%'), OWNER, USER);
    await service.create(fixture('NaCl 0.9%'), OWNER, USER);
    const results = await service.search(OWNER, USER, 'éthanol');
    expect(results).toHaveLength(1);
    expect(results[0]!.name).toBe('Éthanol 95%');
  });

  it('computeLocationFullPath returns null if locationId is null', async () => {
    const path = await service.computeLocationFullPath(null, OWNER);
    expect(path).toBeNull();
  });

  it('computeLocationFullPath returns the full path', async () => {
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
    const path = await service.computeLocationFullPath(child.id, OWNER);
    expect(path).toBe('Labo A > Étagère 1');
  });
});
