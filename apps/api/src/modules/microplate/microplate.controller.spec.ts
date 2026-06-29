import { Test, type TestingModule } from '@nestjs/testing';

import { RequiresProTierGuard } from '../../auth/requires-pro-tier.guard';
import { MicroplateController } from './microplate.controller';
import { MicroplateService } from './microplate.service';

const mockUser = {
  id: '1',
  email: 'u@ols.fr',
  role: 'USER',
  isGuest: false,
} as any;

const mockPlateModel = {
  id: 10n,
  name: 'Plaque PCR 96',
  format: '96',
  description: 'Plaque pour PCR',
  collectionId: null,
  organizationId: 1n,
  createdById: 1n,
  deletedAt: null,
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-02'),
  _count: { wells: 1 },
};

const mockWellModel = {
  id: 5n,
  plateId: 10n,
  row: 'A',
  column: 1,
  sampleType: 'SAMPLE',
  sampleId: 'S-001',
  content: 'Bactérie X',
  concentration: 1.5,
  volume: 100,
  notes: 'Puits de contrôle',
  organizationId: 1n,
  createdById: 1n,
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-02'),
  contents: [],
  results: [],
};

const mockService = {
  findAll: jest.fn(),
  findPaged: jest.fn(),
  search: jest.fn(),
  searchPaged: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  restore: jest.fn(),
  findAllWells: jest.fn(),
  createWell: jest.fn(),
  findWellById: jest.fn(),
  updateWell: jest.fn(),
  deleteWell: jest.fn(),
};

async function buildController(): Promise<MicroplateController> {
  const module: TestingModule = await Test.createTestingModule({
    controllers: [MicroplateController],
    providers: [{ provide: MicroplateService, useValue: mockService }],
  })
    .overrideGuard(RequiresProTierGuard)
    .useValue({ canActivate: () => true })
    .compile();
  return module.get(MicroplateController);
}

describe('MicroplateController', () => {
  let controller: MicroplateController;

  beforeEach(async () => {
    jest.clearAllMocks();
    controller = await buildController();
  });

  describe('findAll', () => {
    it('returns an array of MicroPlateDto mapped from the service', async () => {
      mockService.findAll.mockResolvedValue([mockPlateModel]);

      const result = await controller.findAll(1n, mockUser);

      expect(mockService.findAll).toHaveBeenCalledWith(1n, BigInt(mockUser.id));
      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
      expect(result.data[0]!.id).toBe(10);
      expect(result.data[0]!.name).toBe('Plaque PCR 96');
      expect(result.data[0]!.organizationId).toBe(1);
      expect(result.data[0]!.createdById).toBe(1);
      expect(result.data[0]!.collectionId).toBeNull();
    });
  });

  describe('findPaged', () => {
    it('returns a page with content, totalElements, page and size', async () => {
      mockService.findPaged.mockResolvedValue({
        content: [mockPlateModel],
        totalElements: 5,
      });

      const result = await controller.findPaged(0, 10, 1n, mockUser);

      expect(mockService.findPaged).toHaveBeenCalledWith(1n, BigInt(mockUser.id), 0, 10);
      expect(result.data).toHaveLength(1);
      expect(result.meta.totalElements).toBe(5);
      expect(result.meta.page).toBe(0);
      expect(result.meta.size).toBe(10);
    });
  });

  describe('findById', () => {
    it('returns a MicroPlateDto for a given ID', async () => {
      mockService.findById.mockResolvedValue(mockPlateModel);

      const result = await controller.findById(10, 1n, mockUser);

      expect(mockService.findById).toHaveBeenCalledWith(10n, 1n, BigInt(mockUser.id));
      expect(result.id).toBe(10);
      expect(result.format).toBe('96');
    });
  });

  describe('create', () => {
    it('creates a microplate and returns the DTO', async () => {
      const dto = { name: 'Nouvelle plaque', format: '384' } as any;
      mockService.create.mockResolvedValue({
        ...mockPlateModel,
        name: 'Nouvelle plaque',
        format: '384',
      });

      const result = await controller.create(dto, 1n, mockUser);

      expect(mockService.create).toHaveBeenCalledWith(dto, 1n, BigInt(mockUser.id));
      expect(result.name).toBe('Nouvelle plaque');
      expect(result.format).toBe('384');
    });
  });

  describe('delete', () => {
    it('calls microplateService.delete with the correct arguments (void)', async () => {
      mockService.delete.mockResolvedValue(undefined);

      const result = await controller.delete(10, 1n, mockUser);

      expect(mockService.delete).toHaveBeenCalledWith(10n, 1n, BigInt(mockUser.id));
      expect(result).toBeUndefined();
    });
  });

  describe('restore', () => {
    it('calls microplateService.restore with id, org and acting user (#179) and maps the DTO', async () => {
      mockService.restore.mockResolvedValue(mockPlateModel);

      const result = await controller.restore(10, 1n, mockUser);

      expect(mockService.restore).toHaveBeenCalledWith(10n, 1n, BigInt(mockUser.id));
      expect(result.id).toBe(10);
      expect(result.deletedAt).toBeNull();
    });
  });

  describe('findAllWells', () => {
    it('returns the list of wells for a microplate', async () => {
      mockService.findAllWells.mockResolvedValue([mockWellModel]);

      const result = await controller.findAllWells(10, 1n);

      expect(mockService.findAllWells).toHaveBeenCalledWith(10n, 1n);
      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
      expect(result.data[0]!.id).toBe(5);
      expect(result.data[0]!.row).toBe('A');
      expect(result.data[0]!.column).toBe(1);
    });
  });
});
