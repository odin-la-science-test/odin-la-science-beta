import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';

import { startTestPostgres, type TestPostgresHandle } from '../../../test/helpers/test-postgres';
import { PrismaService } from '../../prisma/prisma.service';
import { LabelService } from './label.service';

describe('LabelService (integration)', () => {
  let pg: TestPostgresHandle;
  let service: LabelService;
  let prisma: PrismaService;

  let OWNER: bigint;
  let OTHER: bigint;

  const MODULE = 'mycology';
  const CATEGORY = 'type';

  beforeAll(async () => {
    pg = await startTestPostgres();

    const module: TestingModule = await Test.createTestingModule({
      providers: [LabelService, PrismaService],
    }).compile();

    service = module.get(LabelService);
    prisma = module.get(PrismaService);
    await prisma.onModuleInit();

    const u1 = await prisma.user.create({
      data: { email: 'owner@test.fr', firstName: 'O', lastName: '1' },
    });
    const u2 = await prisma.user.create({
      data: { email: 'other@test.fr', firstName: 'O', lastName: '2' },
    });
    OWNER = u1.id;
    OTHER = u2.id;
  }, 60_000);

  afterAll(async () => {
    await prisma?.onApplicationShutdown();
    await pg.cleanup();
  }, 60_000);

  afterEach(async () => {
    await prisma.label.deleteMany();
  });

  describe('getLabels / createLabel input validation (ASVS 5.1.3, AgDR-0204)', () => {
    it('rejects an unknown module key with BadRequestException', async () => {
      await expect(service.getLabels('not-a-real-module', CATEGORY, OWNER)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('rejects an oversize category (> 100 chars) with BadRequestException', async () => {
      await expect(
        service.createLabel(MODULE, 'c'.repeat(101), OWNER, { value: 'x' }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('createLabel uniqueness (AgDR-0204, #228)', () => {
    it("rejects a duplicate of the user's own label in the same namespace", async () => {
      await service.createLabel(MODULE, CATEGORY, OWNER, { value: 'Dup' });
      await expect(service.createLabel(MODULE, CATEGORY, OWNER, { value: 'Dup' })).rejects.toThrow(
        ConflictException,
      );
    });

    it('rejects a user label duplicating seeded system vocabulary', async () => {
      await prisma.label.create({
        data: {
          module: MODULE,
          category: CATEGORY,
          value: 'Sys',
          isSystem: true,
          ownerId: null,
          sortOrder: 0,
        },
      });
      await expect(service.createLabel(MODULE, CATEGORY, OWNER, { value: 'Sys' })).rejects.toThrow(
        ConflictException,
      );
    });

    it('allows two different users to use the same value (ownerId is part of the key)', async () => {
      await service.createLabel(MODULE, CATEGORY, OWNER, { value: 'Shared' });
      const other = await service.createLabel(MODULE, CATEGORY, OTHER, { value: 'Shared' });
      expect(other.value).toBe('Shared');
    });
  });

  describe('deleteLabel authorization', () => {
    it('throws NotFoundException for an unknown label id', async () => {
      await expect(service.deleteLabel(999_999n, OWNER)).rejects.toThrow(NotFoundException);
    });

    it('throws ForbiddenException when the label is a system label', async () => {
      const system = await prisma.label.create({
        data: {
          module: MODULE,
          category: CATEGORY,
          value: 'System',
          isSystem: true,
          ownerId: null,
          sortOrder: 0,
        },
      });
      await expect(service.deleteLabel(system.id, OWNER)).rejects.toThrow(ForbiddenException);
    });

    it('throws ForbiddenException when the label belongs to another user', async () => {
      const foreign = await service.createLabel(MODULE, CATEGORY, OTHER, {
        value: 'Theirs',
      });
      await expect(service.deleteLabel(foreign.id, OWNER)).rejects.toThrow(ForbiddenException);
    });

    it('deletes a user-owned label', async () => {
      const own = await service.createLabel(MODULE, CATEGORY, OWNER, {
        value: 'Mine',
      });
      await service.deleteLabel(own.id, OWNER);
      const remaining = await service.getLabels(MODULE, CATEGORY, OWNER);
      expect(remaining).toHaveLength(0);
    });
  });
});
