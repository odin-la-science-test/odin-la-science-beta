import { BadRequestException } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';

import { ArchiveController } from './archive.controller';
import { ArchiveService } from './archive.service';

const mockUser = {
  id: '1',
  email: 'u@ols.fr',
  role: 'STUDENT',
  isGuest: false,
} as any;

function makeEntry(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: BigInt(1),
    sourceModule: 'mycology',
    entityId: BigInt(42),
    entityType: 'MycoObservation',
    entitySnapshot: '{}',
    tags: null,
    notes: null,
    archivedAt: new Date('2024-01-01'),
    createdAt: new Date('2024-01-01'),
    ...overrides,
  };
}

async function buildController() {
  const mockService = {
    findAllByOwner: jest.fn(),
    findPagedByOwner: jest.fn(),
    search: jest.fn(),
    searchPaged: jest.fn(),
    exportCsv: jest.fn(),
    findById: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    batchDelete: jest.fn(),
    delete: jest.fn(),
  };

  const module: TestingModule = await Test.createTestingModule({
    controllers: [ArchiveController],
    providers: [{ provide: ArchiveService, useValue: mockService }],
  }).compile();

  return {
    controller: module.get<ArchiveController>(ArchiveController),
    service: mockService,
  };
}

describe('ArchiveController', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('findAll', () => {
    it('returns all archives for the user', async () => {
      const { controller, service } = await buildController();
      service.findAllByOwner.mockResolvedValue([makeEntry()]);

      const result = await controller.findAll(mockUser);

      expect(service.findAllByOwner).toHaveBeenCalledWith(BigInt('1'));
      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
      expect(result.data[0]!.sourceModule).toBe('mycology');
      expect(result.data[0]!.entityId).toBe(42);
    });
  });

  describe('findPaged', () => {
    it('returns the requested page with pagination metadata', async () => {
      const { controller, service } = await buildController();
      service.findPagedByOwner.mockResolvedValue({
        content: [makeEntry()],
        totalElements: 5,
      });

      const result = await controller.findPaged(0, 20, mockUser);

      expect(service.findPagedByOwner).toHaveBeenCalledWith(BigInt('1'), 0, 20);
      expect(result.meta.totalElements).toBe(5);
      expect(result.meta.page).toBe(0);
      expect(result.meta.size).toBe(20);
      expect(result.data).toHaveLength(1);
    });
  });

  describe('search', () => {
    it('searches archives and returns matching results', async () => {
      const { controller, service } = await buildController();
      service.search.mockResolvedValue([makeEntry({ sourceModule: 'bacteriology' })]);

      const result = await controller.search('bacterio', mockUser);

      expect(service.search).toHaveBeenCalledWith(BigInt('1'), 'bacterio');
      expect(result.data[0]!.sourceModule).toBe('bacteriology');
    });
  });

  describe('findById', () => {
    it('returns the archive matching the ID', async () => {
      const { controller, service } = await buildController();
      service.findById.mockResolvedValue(makeEntry({ id: BigInt(7) }));

      const result = await controller.findById(7, mockUser);

      expect(service.findById).toHaveBeenCalledWith(BigInt(7), BigInt('1'));
      expect(result.id).toBe(7);
    });
  });

  describe('create', () => {
    it('creates an archive and returns the created DTO', async () => {
      const { controller, service } = await buildController();
      service.create.mockResolvedValue(makeEntry({ sourceModule: 'lab' }));
      const dto = {
        sourceModule: 'lab',
        entityId: 42,
        entityType: 'Sample',
        entitySnapshot: '{}',
      } as any;

      const result = await controller.create(dto, mockUser);

      expect(service.create).toHaveBeenCalledWith(dto, BigInt('1'));
      expect(result.sourceModule).toBe('lab');
    });
  });

  describe('batchDelete', () => {
    it('deletes multiple archives in batch (204 No Content)', async () => {
      const { controller, service } = await buildController();
      service.batchDelete.mockResolvedValue(3);

      const result = await controller.batchDelete('1,2,3', mockUser);

      expect(service.batchDelete).toHaveBeenCalledWith(
        [BigInt(1), BigInt(2), BigInt(3)],
        BigInt('1'),
      );
      expect(result).toBeUndefined();
    });

    // #730 — an omitted/empty `ids` param previously reached `ids.split(',')` as
    // undefined → TypeError → HTTP 500. It must now be a 400, before any service call.
    it('rejects an omitted ids param with 400, not a 500 (#730)', async () => {
      const { controller, service } = await buildController();

      await expect(controller.batchDelete(undefined, mockUser)).rejects.toBeInstanceOf(
        BadRequestException,
      );
      expect(service.batchDelete).not.toHaveBeenCalled();
    });

    it('rejects an empty ids param with 400 (#730)', async () => {
      const { controller, service } = await buildController();

      await expect(controller.batchDelete('   ', mockUser)).rejects.toBeInstanceOf(
        BadRequestException,
      );
      expect(service.batchDelete).not.toHaveBeenCalled();
    });

    it('rejects a non-numeric id token with 400 (#730)', async () => {
      const { controller, service } = await buildController();

      await expect(controller.batchDelete('1,abc,3', mockUser)).rejects.toBeInstanceOf(
        BadRequestException,
      );
      expect(service.batchDelete).not.toHaveBeenCalled();
    });
  });
});
