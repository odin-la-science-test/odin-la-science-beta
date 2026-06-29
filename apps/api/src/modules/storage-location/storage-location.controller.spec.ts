import { Test, type TestingModule } from '@nestjs/testing';

import { RequiresProTierGuard } from '../../auth/requires-pro-tier.guard';
import { StorageLocationController } from './storage-location.controller';
import { StorageLocationService } from './storage-location.service';

const mockUser = {
  id: '1',
  email: 'u@ols.fr',
  role: 'USER',
  isGuest: false,
} as any;

const ORG = 1n;

const mockLocationModel = {
  id: 7n,
  name: 'Congélateur A',
  code: 'CONG-A',
  type: 'FREEZER',
  parentLocationId: null,
  temperature: -80,
  description: 'Congélateur principal',
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-02'),
};

const mockService = {
  findAllByOwner: jest.fn(),
  findPagedByOwner: jest.fn(),
  search: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  computeFullPath: jest.fn(),
};

async function buildController(): Promise<StorageLocationController> {
  const module: TestingModule = await Test.createTestingModule({
    controllers: [StorageLocationController],
    providers: [{ provide: StorageLocationService, useValue: mockService }],
  })
    .overrideGuard(RequiresProTierGuard)
    .useValue({ canActivate: () => true })
    .compile();
  return module.get(StorageLocationController);
}

describe('StorageLocationController', () => {
  let controller: StorageLocationController;

  beforeEach(async () => {
    jest.clearAllMocks();
    mockService.computeFullPath.mockResolvedValue('Salle B > Congélateur A');
    controller = await buildController();
  });

  describe('findAll', () => {
    it('returns an array of StorageLocationDto mapped from the service', async () => {
      mockService.findAllByOwner.mockResolvedValue([mockLocationModel]);

      const result = await controller.findAll(ORG);

      expect(mockService.findAllByOwner).toHaveBeenCalledWith(ORG);
      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
      expect(result.data[0]!.id).toBe(7);
      expect(result.data[0]!.name).toBe('Congélateur A');
      expect(result.data[0]!.temperature).toBe(-80);
      expect(result.data[0]!.fullPath).toBe('Salle B > Congélateur A');
    });
  });

  describe('findPaged', () => {
    it('returns a page with content, totalElements, page and size', async () => {
      mockService.findPagedByOwner.mockResolvedValue({
        content: [mockLocationModel],
        totalElements: 3,
      });

      const result = await controller.findPaged(ORG, 0, 20);

      expect(mockService.findPagedByOwner).toHaveBeenCalledWith(ORG, 0, 20);
      expect(result.data).toHaveLength(1);
      expect(result.meta.totalElements).toBe(3);
      expect(result.meta.page).toBe(0);
      expect(result.meta.size).toBe(20);
    });
  });

  describe('search', () => {
    it('delegates to the service and returns matching DTOs', async () => {
      mockService.search.mockResolvedValue([mockLocationModel]);

      const result = await controller.search('congéla', ORG);

      expect(mockService.search).toHaveBeenCalledWith(ORG, 'congéla');
      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
      expect(result.data[0]!.code).toBe('CONG-A');
    });
  });

  describe('findById', () => {
    it('returns a StorageLocationDto for a given ID', async () => {
      mockService.findById.mockResolvedValue(mockLocationModel);

      const result = await controller.findById(7, ORG);

      expect(mockService.findById).toHaveBeenCalledWith(7n, ORG);
      expect(result.id).toBe(7);
      expect(result.type).toBe('FREEZER');
      expect(result.parentLocationId).toBeNull();
    });
  });

  describe('create', () => {
    it('creates a location and returns the DTO', async () => {
      const dto = {
        name: 'Étagère 1',
        code: 'ETAGERE-1',
        type: 'SHELF',
      } as any;
      mockService.create.mockResolvedValue({
        ...mockLocationModel,
        name: 'Étagère 1',
        code: 'ETAGERE-1',
        type: 'SHELF',
      });

      const result = await controller.create(dto, ORG, mockUser);

      expect(mockService.create).toHaveBeenCalledWith(dto, ORG, BigInt(mockUser.id));
      expect(result.name).toBe('Étagère 1');
      expect(result.type).toBe('SHELF');
    });
  });

  describe('delete', () => {
    it('calls storageLocationService.delete with the correct arguments (void)', async () => {
      mockService.delete.mockResolvedValue(undefined);

      const result = await controller.delete(7, ORG, mockUser);

      expect(mockService.delete).toHaveBeenCalledWith(7n, ORG, BigInt(mockUser.id));
      expect(result).toBeUndefined();
    });
  });
});
