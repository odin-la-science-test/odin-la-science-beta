import { Test, type TestingModule } from '@nestjs/testing';

import { startTestPostgres, type TestPostgresHandle } from '../../../test/helpers/test-postgres';
import { PrismaService } from '../../prisma/prisma.service';
import { type UpdateProgressDto } from './dto/update-progress.dto';
import { ProgressService } from './progress.service';

// These tests exercise the partial-update / upsert path: the service merges partial input
// at runtime, but UpdateProgressDto requires all fields. Confine the type-bypass to one
// identifier cast (allowed under consistent-type-assertions objectLiteralTypeAssertions:never).
const partialUpdate = (p: Partial<UpdateProgressDto>): UpdateProgressDto => p as UpdateProgressDto;

describe('ProgressService (integration)', () => {
  let pg: TestPostgresHandle;
  let service: ProgressService;
  let prisma: PrismaService;

  let USER: bigint;
  let USER2: bigint;

  beforeAll(async () => {
    pg = await startTestPostgres();

    const module: TestingModule = await Test.createTestingModule({
      providers: [ProgressService, PrismaService],
    }).compile();

    service = module.get(ProgressService);
    prisma = module.get(PrismaService);
    await prisma.onModuleInit();

    const u1 = await prisma.user.create({
      data: { email: 'u1@test.fr', firstName: 'U', lastName: '1' },
    });
    const u2 = await prisma.user.create({
      data: { email: 'u2@test.fr', firstName: 'U', lastName: '2' },
    });
    USER = u1.id;
    USER2 = u2.id;
  }, 60_000);

  afterAll(async () => {
    await prisma?.onApplicationShutdown();
    await pg.cleanup();
  }, 60_000);

  afterEach(async () => {
    await prisma.userProgress.deleteMany();
  });

  it('get creates the profile if it does not exist', async () => {
    const progress = await service.get(USER);
    expect(progress).toBeDefined();
    expect(progress.userId).toBe(USER);
  });

  it('get returns the same profile on the 2nd read', async () => {
    const first = await service.get(USER);
    const second = await service.get(USER);
    expect(second.id).toBe(first.id);
  });

  it('get isolates by user', async () => {
    await service.get(USER);
    await service.get(USER2);
    const p1 = await prisma.userProgress.findMany({ where: { userId: USER } });
    const p2 = await prisma.userProgress.findMany({ where: { userId: USER2 } });
    expect(p1).toHaveLength(1);
    expect(p2).toHaveLength(1);
  });

  it('update updates the streak', async () => {
    await service.get(USER);
    const updated = await service.update(partialUpdate({ streak: 5 }), USER);
    expect(updated.streak).toBe(5);
  });

  it('update upsert creates if not found', async () => {
    const updated = await service.update(partialUpdate({ streak: 3, entitiesCreated: 10 }), USER);
    expect(updated.streak).toBe(3);
    expect(updated.entitiesCreated).toBe(10);
  });

  it('update preserves fields not provided', async () => {
    await service.update(partialUpdate({ streak: 5 }), USER);
    const updated2 = await service.update(partialUpdate({ entitiesCreated: 7 }), USER);
    expect(updated2.streak).toBe(5);
    expect(updated2.entitiesCreated).toBe(7);
  });
});
