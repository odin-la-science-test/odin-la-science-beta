import { Test, type TestingModule } from '@nestjs/testing';

import { RequiresProTierGuard } from '../../auth/requires-pro-tier.guard';
import { CellCountController } from './cell-count.controller';
import { CellCountService } from './cell-count.service';

const mockUser = {
  id: '1',
  email: 'u@ols.fr',
  role: 'USER',
  isGuest: false,
} as any;

function makeCellCount(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: BigInt(1),
    date: new Date('2024-03-15'),
    sampleId: 'SAMPLE-001',
    totalWbc: 7500,
    neutrophils: 60,
    eosinophils: 3,
    basophils: 1,
    monocytes: 6,
    lymphocytes: 30,
    erythrocytes: BigInt(4500000),
    platelets: BigInt(250000),
    concentration: null,
    volume: null,
    dilutionFactor: null,
    erythrocyteAnomalies: [],
    leukocyteAnomalies: [],
    notes: null,
    createdAt: new Date('2024-03-15'),
    updatedAt: new Date('2024-03-15'),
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
    batchRestore: jest.fn(),
    delete: jest.fn(),
    restore: jest.fn(),
  };

  const module: TestingModule = await Test.createTestingModule({
    controllers: [CellCountController],
    providers: [{ provide: CellCountService, useValue: mockService }],
  })
    .overrideGuard(RequiresProTierGuard)
    .useValue({ canActivate: () => true })
    .compile();

  return {
    controller: module.get<CellCountController>(CellCountController),
    service: mockService,
  };
}

describe('CellCountController', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('findAll', () => {
    it('returns all cell counts for the user', async () => {
      const { controller, service } = await buildController();
      service.findAllByOwner.mockResolvedValue([makeCellCount()]);

      const result = await controller.findAll(1n);

      expect(service.findAllByOwner).toHaveBeenCalledWith(1n);
      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
      expect(result.data[0]!.sampleId).toBe('SAMPLE-001');
      expect(result.data[0]!.totalWbc).toBe(7500);
    });
  });

  describe('findPaged', () => {
    it('returns the requested page with pagination metadata', async () => {
      const { controller, service } = await buildController();
      service.findPagedByOwner.mockResolvedValue({
        content: [makeCellCount()],
        totalElements: 10,
      });

      const result = await controller.findPaged(1, 5, 1n);

      expect(service.findPagedByOwner).toHaveBeenCalledWith(1n, 1, 5);
      expect(result.meta.totalElements).toBe(10);
      expect(result.meta.page).toBe(1);
      expect(result.meta.size).toBe(5);
    });
  });

  describe('findById', () => {
    it('returns the cell count matching the ID', async () => {
      const { controller, service } = await buildController();
      service.findById.mockResolvedValue(makeCellCount({ id: BigInt(9), sampleId: 'SAMPLE-009' }));

      const result = await controller.findById(9, 1n);

      expect(service.findById).toHaveBeenCalledWith(BigInt(9), 1n);
      expect(result.id).toBe(9);
      expect(result.sampleId).toBe('SAMPLE-009');
    });
  });

  describe('create', () => {
    it('creates a cell count and returns the created DTO', async () => {
      const { controller, service } = await buildController();
      service.create.mockResolvedValue(makeCellCount({ sampleId: 'SAMPLE-NEW' }));
      const dto = {
        sampleId: 'SAMPLE-NEW',
        date: new Date(),
        totalWbc: 6000,
      } as any;

      const result = await controller.create(dto, 1n, mockUser);

      expect(service.create).toHaveBeenCalledWith(dto, 1n, BigInt('1'));
      expect(result.sampleId).toBe('SAMPLE-NEW');
    });
  });

  describe('batchDelete', () => {
    it('deletes multiple counts in batch and returns the count', async () => {
      const { controller, service } = await buildController();
      service.batchDelete.mockResolvedValue(2);

      const result = await controller.batchDelete({ ids: [10, 11] }, 1n, mockUser);

      expect(service.batchDelete).toHaveBeenCalledWith([BigInt(10), BigInt(11)], 1n, BigInt('1'));
      expect(result).toEqual({ deleted: 2 });
    });
  });

  describe('batchRestore', () => {
    it('restores multiple counts in batch and returns the count', async () => {
      const { controller, service } = await buildController();
      service.batchRestore.mockResolvedValue(2);

      const result = await controller.batchRestore({ ids: [10, 11] }, 1n, mockUser);

      expect(service.batchRestore).toHaveBeenCalledWith([BigInt(10), BigInt(11)], 1n, BigInt('1'));
      expect(result).toEqual({ restored: 2 });
    });
  });

  describe('restore', () => {
    it('restores a deleted count and returns the restored DTO', async () => {
      const { controller, service } = await buildController();
      service.restore.mockResolvedValue(makeCellCount({ id: BigInt(6) }));

      const result = await controller.restore(6, 1n, mockUser);

      expect(service.restore).toHaveBeenCalledWith(BigInt(6), 1n, BigInt('1'));
      expect(result.id).toBe(6);
    });
  });
});
