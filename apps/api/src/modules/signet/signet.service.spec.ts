import { NotFoundException } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';

import { startTestPostgres, type TestPostgresHandle } from '../../../test/helpers/test-postgres';
import { PrismaService } from '../../prisma/prisma.service';
import { SignetService } from './signet.service';

describe('SignetService (integration)', () => {
  let pg: TestPostgresHandle;
  let service: SignetService;
  let prisma: PrismaService;

  const OWNER = 1n;
  const OTHER = 2n;

  beforeAll(async () => {
    pg = await startTestPostgres();

    const module: TestingModule = await Test.createTestingModule({
      providers: [SignetService, PrismaService],
    }).compile();

    service = module.get(SignetService);
    prisma = module.get(PrismaService);
    await prisma.onModuleInit();
  }, 60_000);

  afterAll(async () => {
    await prisma?.onApplicationShutdown();
    await pg.cleanup();
  }, 60_000);

  afterEach(async () => {
    await prisma.signetItem.deleteMany();
    await prisma.signet.deleteMany();
  });

  const fixture = (name = 'Mon signet') => ({
    name,
    description: 'Description test',
  });

  it('creates a signet and retrieves it by id', async () => {
    const s = await service.create(fixture(), OWNER);
    const found = await service.findById(s.id, OWNER);
    expect(found.name).toBe('Mon signet');
    expect(found.description).toBe('Description test');
  });

  it('findById throws NotFoundException if wrong owner', async () => {
    const s = await service.create(fixture(), OWNER);
    await expect(service.findById(s.id, OTHER)).rejects.toThrow(NotFoundException);
  });

  it('findAllByOwner isolates by owner', async () => {
    await service.create(fixture('Signet A'), OWNER);
    await service.create(fixture('Signet B'), OTHER);
    const results = await service.findAllByOwner(OWNER);
    expect(results).toHaveLength(1);
    expect(results[0]!.name).toBe('Signet A');
  });

  it('findPagedByOwner returns page and total', async () => {
    await service.create(fixture('S1'), OWNER);
    await service.create(fixture('S2'), OWNER);
    const result = await service.findPagedByOwner(OWNER, 0, 10);
    expect(result.totalElements).toBe(2);
    expect(result.content).toHaveLength(2);
  });

  it('update modifies the name', async () => {
    const s = await service.create(fixture(), OWNER);
    const updated = await service.update(s.id, { name: 'Renommé' }, OWNER);
    expect(updated.name).toBe('Renommé');
  });

  it('soft delete — excludes from findAllByOwner', async () => {
    const s = await service.create(fixture(), OWNER);
    await service.delete(s.id, OWNER);
    const all = await service.findAllByOwner(OWNER);
    expect(all).toHaveLength(0);
  });

  it('restore — puts back into findAllByOwner', async () => {
    const s = await service.create(fixture(), OWNER);
    await service.delete(s.id, OWNER);
    await service.restore(s.id, OWNER);
    const all = await service.findAllByOwner(OWNER);
    expect(all).toHaveLength(1);
  });

  // AgDR-LOCAL-0008 — entityType fixtures use the canonical lowercase-kebab
  // morph slugs ('contact', 'note'); the PascalCase model-name form is rejected.
  it('addItem adds an item to the signet', async () => {
    const s = await service.create(fixture(), OWNER);
    const item = await service.addItem(s.id, { entityType: 'contact', entityId: 42 }, OWNER);
    expect(item.entityType).toBe('contact');
    expect(item.signetId).toBe(s.id);
  });

  it('findItems returns the items of the signet', async () => {
    const s = await service.create(fixture(), OWNER);
    await service.addItem(s.id, { entityType: 'contact', entityId: 1 }, OWNER);
    await service.addItem(s.id, { entityType: 'note', entityId: 2 }, OWNER);
    const items = await service.findItems(s.id, OWNER);
    expect(items).toHaveLength(2);
  });

  it('removeItem deletes an item', async () => {
    const s = await service.create(fixture(), OWNER);
    const item = await service.addItem(s.id, { entityType: 'contact', entityId: 1 }, OWNER);
    await service.removeItem(s.id, item.id, OWNER);
    const items = await service.findItems(s.id, OWNER);
    expect(items).toHaveLength(0);
  });

  it('removeItem throws NotFoundException if item not found', async () => {
    const s = await service.create(fixture(), OWNER);
    await expect(service.removeItem(s.id, 99999n, OWNER)).rejects.toThrow(NotFoundException);
  });
});
