import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';

import { startTestPostgres, type TestPostgresHandle } from '../../../test/helpers/test-postgres';
import { PrismaService } from '../../prisma/prisma.service';
import { FavoritesService } from './favorites.service';

describe('FavoritesService (integration)', () => {
  let pg: TestPostgresHandle;
  let service: FavoritesService;
  let prisma: PrismaService;

  let USER: bigint;
  let OTHER: bigint;

  beforeAll(async () => {
    pg = await startTestPostgres();

    const module: TestingModule = await Test.createTestingModule({
      providers: [FavoritesService, PrismaService],
    }).compile();

    service = module.get(FavoritesService);
    prisma = module.get(PrismaService);
    await prisma.onModuleInit();

    const u1 = await prisma.user.create({
      data: { email: 'u1@test.fr', firstName: 'U', lastName: '1' },
    });
    const u2 = await prisma.user.create({
      data: { email: 'u2@test.fr', firstName: 'U', lastName: '2' },
    });
    USER = u1.id;
    OTHER = u2.id;
  }, 60_000);

  afterAll(async () => {
    await prisma?.onApplicationShutdown();
    await pg.cleanup();
  }, 60_000);

  afterEach(async () => {
    await prisma.userFavorite.deleteMany();
  });

  const dto = (entityId = 42) => ({
    entityType: 'contact',
    entityId,
  });

  it('adds a favorite and retrieves it in findAll', async () => {
    await service.add(dto(), USER);
    const favs = await service.findAll(USER);
    expect(favs).toHaveLength(1);
    expect(favs[0]!.entityType).toBe('contact');
  });

  it('findAll isolates by user', async () => {
    await service.add(dto(1), USER);
    await service.add(dto(2), OTHER);
    const favs = await service.findAll(USER);
    expect(favs).toHaveLength(1);
  });

  it('findAll excludes favorites tombstoned by the metadata-vacuum (#110)', async () => {
    const live = await service.add(dto(1), USER);
    const dangling = await service.add(dto(2), USER);
    // Simulate the vacuum soft-deleting a dangling ref.
    await prisma.userFavorite.update({
      where: { id: dangling.id },
      data: { deletedAt: new Date() },
    });
    const favs = await service.findAll(USER);
    expect(favs).toHaveLength(1);
    expect(favs[0]!.id).toBe(live.id);
  });

  it('add throws ConflictException on duplicate', async () => {
    await service.add(dto(), USER);
    await expect(service.add(dto(), USER)).rejects.toThrow(ConflictException);
  });

  it('remove deletes the favorite', async () => {
    await service.add(dto(10), USER);
    await service.remove('contact', 10, USER);
    const favs = await service.findAll(USER);
    expect(favs).toHaveLength(0);
  });

  it('remove throws NotFoundException if not found', async () => {
    await expect(service.remove('contact', 999, USER)).rejects.toThrow(NotFoundException);
  });

  it("remove isolates by user — cannot delete another user's favorite", async () => {
    await service.add(dto(5), OTHER);
    await expect(service.remove('contact', 5, USER)).rejects.toThrow(NotFoundException);
  });
});
