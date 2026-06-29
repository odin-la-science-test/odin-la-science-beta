import { Test, type TestingModule } from '@nestjs/testing';

import { startTestPostgres, type TestPostgresHandle } from '../../../test/helpers/test-postgres';
import { PrismaService } from '../../prisma/prisma.service';
import { ArchiveService } from './archive.service';

describe('ArchiveService (integration)', () => {
  let pg: TestPostgresHandle;
  let service: ArchiveService;
  let prisma: PrismaService;

  const OWNER_ID = 1n;

  beforeAll(async () => {
    pg = await startTestPostgres();

    const module: TestingModule = await Test.createTestingModule({
      providers: [ArchiveService, PrismaService],
    }).compile();

    service = module.get(ArchiveService);
    prisma = module.get(PrismaService);
    await prisma.onModuleInit();
  }, 60_000);

  afterAll(async () => {
    await prisma?.onApplicationShutdown();
    await pg.cleanup();
  }, 60_000);

  afterEach(async () => {
    await prisma.archiveEntry.deleteMany();
  });

  const fixture = (entityId = 42) => ({
    sourceModule: 'contacts',
    entityId,
    entityType: 'Contact',
    entitySnapshot: '{}',
  });

  it('creates an archive and retrieves it by id', async () => {
    const created = await service.create(fixture(), OWNER_ID);
    const found = await service.findById(created.id, OWNER_ID);
    expect(found.sourceModule).toBe('contacts');
    expect(found.entityType).toBe('Contact');
  });

  it('findAllByOwner returns only archives belonging to the owner', async () => {
    await service.create(fixture(1), OWNER_ID);
    await service.create(fixture(2), 999n);

    const results = await service.findAllByOwner(OWNER_ID);
    expect(results).toHaveLength(1);
    expect(results[0]!.ownerId).toBe(OWNER_ID);
  });

  it('findById throws NotFoundException if wrong owner', async () => {
    const created = await service.create(fixture(), OWNER_ID);
    await expect(service.findById(created.id, 999n)).rejects.toThrow();
  });

  it('delete removes the entry', async () => {
    const created = await service.create(fixture(), OWNER_ID);
    await service.delete(created.id, OWNER_ID);
    const all = await service.findAllByOwner(OWNER_ID);
    expect(all).toHaveLength(0);
  });
});
