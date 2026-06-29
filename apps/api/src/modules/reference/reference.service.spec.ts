import { NotFoundException } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';

import { startTestPostgres, type TestPostgresHandle } from '../../../test/helpers/test-postgres';
import { AuditService } from '../../common/audit/audit.service';
import { CollectionAccessResolver } from '../../common/collection/collection-access.resolver';
import { PrismaService } from '../../prisma/prisma.service';
import { ReferenceService } from './reference.service';

describe('ReferenceService (integration)', () => {
  let pg: TestPostgresHandle;
  let service: ReferenceService;
  let prisma: PrismaService;

  const OWNER = 1n;
  const OTHER = 2n;

  beforeAll(async () => {
    pg = await startTestPostgres();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ReferenceService,
        PrismaService,
        // Real resolver against the test DB — exercises the AgDR-LOCAL-0023
        // collection-inheritance wiring end to end, not a stub.
        CollectionAccessResolver,
        { provide: AuditService, useValue: { record: jest.fn() } },
      ],
    }).compile();

    service = module.get(ReferenceService);
    prisma = module.get(PrismaService);
    await prisma.onModuleInit();

    // Safety fallback: prisma migrate deploy may exit 0 without applying every
    // migration in some environments. Apply the soft-delete DDL directly.
    await prisma.$executeRaw`ALTER TABLE "reference_collections" ADD COLUMN IF NOT EXISTS "deletedAt" TIMESTAMPTZ`;
    await prisma.$executeRaw`ALTER TABLE "budget_expenses" ADD COLUMN IF NOT EXISTS "deletedAt" TIMESTAMPTZ`;
  }, 60_000);

  afterAll(async () => {
    await prisma?.onApplicationShutdown();
    await pg.cleanup();
  }, 60_000);

  afterEach(async () => {
    await prisma.referenceCollectionItem.deleteMany();
    await prisma.referenceCollection.deleteMany();
    await prisma.biblioReference.deleteMany();
  });

  const refFixture = (title = 'Test ref') => ({
    title,
    authors: 'Smith J.',
    year: 2024,
  });

  // ── BiblioReference CRUD ──

  it('creates a reference and retrieves it by id', async () => {
    const ref = await service.create(refFixture(), OWNER, []);
    const found = await service.findById(ref.id, OWNER, []);
    expect(found.title).toBe('Test ref');
    expect(found.ownerId).toBe(OWNER);
  });

  it('findById throws NotFoundException if wrong owner', async () => {
    const ref = await service.create(refFixture(), OWNER, []);
    await expect(service.findById(ref.id, OTHER, [])).rejects.toThrow(NotFoundException);
  });

  it('findAll isolates by owner', async () => {
    await service.create(refFixture('A'), OWNER, []);
    await service.create(refFixture('B'), OTHER, []);
    const results = await service.findAll(OWNER, []);
    expect(results).toHaveLength(1);
    expect(results[0]!.title).toBe('A');
  });

  it('search filters by title', async () => {
    await service.create(refFixture('Prisma guide'), OWNER, []);
    await service.create(refFixture('NestJS docs'), OWNER, []);
    const results = await service.search(OWNER, [], 'prisma');
    expect(results).toHaveLength(1);
    expect(results[0]!.title).toBe('Prisma guide');
  });

  it('soft delete — excludes the reference from findAll', async () => {
    const ref = await service.create(refFixture(), OWNER, []);
    await service.delete(ref.id, OWNER, []);
    const all = await service.findAll(OWNER, []);
    expect(all).toHaveLength(0);
  });

  it('restore — puts the reference back into findAll', async () => {
    const ref = await service.create(refFixture(), OWNER, []);
    await service.delete(ref.id, OWNER, []);
    await service.restore(ref.id, OWNER);
    const all = await service.findAll(OWNER, []);
    expect(all).toHaveLength(1);
  });

  // ── ReferenceCollection CRUD ──

  it('creates a collection and retrieves it by id', async () => {
    const col = await service.createCollection({ name: 'My col' }, OWNER);
    const found = await service.findCollectionById(col.id, OWNER);
    expect(found.name).toBe('My col');
  });

  it('findCollectionById throws NotFoundException if wrong owner', async () => {
    const col = await service.createCollection({ name: 'Col' }, OWNER);
    await expect(service.findCollectionById(col.id, OTHER)).rejects.toThrow(NotFoundException);
  });

  it('updateCollection changes the name', async () => {
    const col = await service.createCollection({ name: 'Old' }, OWNER);
    const updated = await service.updateCollection(col.id, { name: 'New' }, OWNER);
    expect(updated.name).toBe('New');
  });

  it('deleteCollection deletes the collection', async () => {
    const col = await service.createCollection({ name: 'Temp' }, OWNER);
    await service.deleteCollection(col.id, OWNER);
    const all = await service.findAllCollections(OWNER);
    expect(all).toHaveLength(0);
  });

  it('addItemToCollection + getCollectionItems', async () => {
    const col = await service.createCollection({ name: 'Refs' }, OWNER);
    const ref = await service.create(refFixture(), OWNER, []);
    await service.addItemToCollection(col.id, ref.id, OWNER);
    const items = await service.getCollectionItems(col.id, OWNER);
    expect(items).toHaveLength(1);
    expect(items[0]!.id).toEqual(ref.id);
  });

  it('removeItemFromCollectionByReferenceId removes the item', async () => {
    const col = await service.createCollection({ name: 'Refs' }, OWNER);
    const ref = await service.create(refFixture(), OWNER, []);
    await service.addItemToCollection(col.id, ref.id, OWNER);
    await service.removeItemFromCollectionByReferenceId(col.id, ref.id, OWNER);
    const items = await service.getCollectionItems(col.id, OWNER);
    expect(items).toHaveLength(0);
  });
});
