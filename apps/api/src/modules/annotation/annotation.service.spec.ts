import { NotFoundException } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';

import { startTestPostgres, type TestPostgresHandle } from '../../../test/helpers/test-postgres';
import { AnnotationColor } from '../../common/enums';
import { PrismaService } from '../../prisma/prisma.service';
import { AnnotationService } from './annotation.service';

describe('AnnotationService (integration)', () => {
  let pg: TestPostgresHandle;
  let service: AnnotationService;
  let prisma: PrismaService;

  const OWNER = 1n;
  const OTHER = 2n;

  beforeAll(async () => {
    pg = await startTestPostgres();

    const module: TestingModule = await Test.createTestingModule({
      providers: [AnnotationService, PrismaService],
    }).compile();

    service = module.get(AnnotationService);
    prisma = module.get(PrismaService);
    await prisma.onModuleInit();
  }, 60_000);

  afterAll(async () => {
    await prisma?.onApplicationShutdown();
    await pg.cleanup();
  }, 60_000);

  afterEach(async () => {
    await prisma.annotation.deleteMany();
  });

  const fixture = (content = 'Annotation test') => ({
    entityType: 'contact',
    entityId: 42,
    content,
    color: AnnotationColor.YELLOW,
  });

  it('creates an annotation and retrieves it by id', async () => {
    const ann = await service.create(fixture(), OWNER);
    const found = await service.findById(ann.id, OWNER);
    expect(found.content).toBe('Annotation test');
    expect(found.color).toBe('YELLOW');
  });

  it('findById throws NotFoundException if wrong owner', async () => {
    const ann = await service.create(fixture(), OWNER);
    await expect(service.findById(ann.id, OTHER)).rejects.toThrow(NotFoundException);
  });

  it('findAllByOwner isolates by owner', async () => {
    await service.create(fixture('A1'), OWNER);
    await service.create(fixture('A2'), OTHER);
    const results = await service.findAllByOwner(OWNER);
    expect(results).toHaveLength(1);
    expect(results[0]!.content).toBe('A1');
  });

  it('findByEntity filters by entityType + entityId + owner', async () => {
    await service.create(fixture('Sur contact 42'), OWNER);
    await service.create({ ...fixture('Sur contact 99'), entityId: 99 }, OWNER);
    const results = await service.findByEntity('contact', 42n, OWNER);
    expect(results).toHaveLength(1);
    expect(results[0]!.content).toBe('Sur contact 42');
  });

  it('findPagedByOwner returns page and total', async () => {
    await service.create(fixture('A1'), OWNER);
    await service.create(fixture('A2'), OWNER);
    const result = await service.findPagedByOwner(OWNER, 0, 10);
    expect(result.totalElements).toBe(2);
    expect(result.content).toHaveLength(2);
  });

  it('update modifies the content and color', async () => {
    const ann = await service.create(fixture(), OWNER);
    const updated = await service.update(
      ann.id,
      { content: 'Modifié', color: AnnotationColor.BLUE },
      OWNER,
    );
    expect(updated.content).toBe('Modifié');
    expect(updated.color).toBe('BLUE');
  });

  it('soft delete — excludes from findAllByOwner', async () => {
    const ann = await service.create(fixture(), OWNER);
    await service.delete(ann.id, OWNER);
    const all = await service.findAllByOwner(OWNER);
    expect(all).toHaveLength(0);
  });

  it('restore — puts back into findAllByOwner', async () => {
    const ann = await service.create(fixture(), OWNER);
    await service.delete(ann.id, OWNER);
    await service.restore(ann.id, OWNER);
    const all = await service.findAllByOwner(OWNER);
    expect(all).toHaveLength(1);
  });

  it('search finds by content', async () => {
    await service.create(fixture('important'), OWNER);
    await service.create(fixture('autre'), OWNER);
    const results = await service.search(OWNER, 'import');
    expect(results).toHaveLength(1);
    expect(results[0]!.content).toBe('important');
  });

  it('searchPaged returns page and total', async () => {
    await service.create(fixture('test 1'), OWNER);
    await service.create(fixture('test 2'), OWNER);
    const result = await service.searchPaged(OWNER, 'test', 0, 10);
    expect(result.totalElements).toBe(2);
  });
});
