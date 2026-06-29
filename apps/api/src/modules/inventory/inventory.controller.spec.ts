import { Test, type TestingModule } from '@nestjs/testing';

import { RequiresProTierGuard } from '../../auth/requires-pro-tier.guard';
import { InventoryController } from './inventory.controller';
import { InventoryService } from './inventory.service';

const mockUser = {
  id: '1',
  email: 'u@ols.fr',
  role: 'USER',
  isGuest: false,
} as any;

const ORG = 1n;
// The acting user id the controller threads to the service (AgDR-LOCAL-0023 reads).
const USER_ID = BigInt(mockUser.id);

const mockItemModel = {
  id: 5n,
  name: 'Gants de laboratoire',
  type: 'CONSUMABLE',
  quantity: 100,
  unit: 'boite',
  minQuantity: 10,
  lotNumber: 'LOT-001',
  supplier: 'Sigma-Aldrich',
  expirationDate: new Date('2025-12-31'),
  storageLocationId: 3n,
  notes: 'Rangés dans le tiroir C2',
  collectionId: null,
  organizationId: 1n,
  createdById: 1n,
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-02'),
};

const mockService = {
  findAll: jest.fn(),
  findPaged: jest.fn(),
  search: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  restore: jest.fn(),
  computeLocationFullPath: jest.fn(),
};

async function buildController(): Promise<InventoryController> {
  const module: TestingModule = await Test.createTestingModule({
    controllers: [InventoryController],
    providers: [{ provide: InventoryService, useValue: mockService }],
  })
    .overrideGuard(RequiresProTierGuard)
    .useValue({ canActivate: () => true })
    .compile();
  return module.get(InventoryController);
}

describe('InventoryController', () => {
  let controller: InventoryController;

  beforeEach(async () => {
    jest.clearAllMocks();
    mockService.computeLocationFullPath.mockResolvedValue('Salle A > Étagère 2 > Tiroir C2');
    controller = await buildController();
  });

  describe('findAll', () => {
    it('returns an array of InventoryItemDto mapped from the service', async () => {
      mockService.findAll.mockResolvedValue([mockItemModel]);

      const result = await controller.findAll(ORG, mockUser);

      expect(mockService.findAll).toHaveBeenCalledWith(ORG, USER_ID);
      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
      expect(result.data[0]!.id).toBe(5);
      expect(result.data[0]!.name).toBe('Gants de laboratoire');
      expect(result.data[0]!.quantity).toBe(100);
      expect(result.data[0]!.storageLocationId).toBe(3);
      expect(result.data[0]!.collectionId).toBeNull();
    });
  });

  describe('findPaged', () => {
    it('returns a page with content, totalElements, page and size', async () => {
      mockService.findPaged.mockResolvedValue({
        content: [mockItemModel],
        totalElements: 12,
      });

      const result = await controller.findPaged(1, 10, ORG, mockUser);

      expect(mockService.findPaged).toHaveBeenCalledWith(ORG, USER_ID, 1, 10);
      expect(result.data).toHaveLength(1);
      expect(result.meta.totalElements).toBe(12);
      expect(result.meta.page).toBe(1);
      expect(result.meta.size).toBe(10);
    });
  });

  describe('search', () => {
    it('delegates to the service and returns matching DTOs', async () => {
      mockService.search.mockResolvedValue([mockItemModel]);

      const result = await controller.search('gants', ORG, mockUser);

      expect(mockService.search).toHaveBeenCalledWith(ORG, USER_ID, 'gants');
      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
      expect(result.data[0]!.name).toBe('Gants de laboratoire');
    });
  });

  describe('findById', () => {
    it('returns an InventoryItemDto for a given ID', async () => {
      mockService.findById.mockResolvedValue(mockItemModel);

      const result = await controller.findById(5, ORG, mockUser);

      expect(mockService.findById).toHaveBeenCalledWith(5n, ORG, USER_ID);
      expect(result.id).toBe(5);
      expect(result.supplier).toBe('Sigma-Aldrich');
    });
  });

  describe('create', () => {
    it('creates an item and returns the DTO', async () => {
      const dto = {
        name: 'Pipettes',
        type: 'CONSUMABLE',
        quantity: 50,
        unit: 'boite',
      } as any;
      mockService.create.mockResolvedValue({
        ...mockItemModel,
        name: 'Pipettes',
        quantity: 50,
      });

      const result = await controller.create(dto, ORG, mockUser);

      expect(mockService.create).toHaveBeenCalledWith(dto, ORG, BigInt(mockUser.id));
      expect(result.name).toBe('Pipettes');
      expect(result.quantity).toBe(50);
    });
  });

  describe('update', () => {
    it('updates an item and returns the modified DTO', async () => {
      const dto = { quantity: 80 } as any;
      mockService.update.mockResolvedValue({ ...mockItemModel, quantity: 80 });

      const result = await controller.update(5, dto, ORG, mockUser);

      expect(mockService.update).toHaveBeenCalledWith(5n, dto, ORG, BigInt(mockUser.id));
      expect(result.quantity).toBe(80);
    });
  });

  describe('delete', () => {
    it('calls inventoryService.delete with the correct arguments (void)', async () => {
      mockService.delete.mockResolvedValue(undefined);

      const result = await controller.delete(5, ORG, mockUser);

      expect(mockService.delete).toHaveBeenCalledWith(5n, ORG, BigInt(mockUser.id));
      expect(result).toBeUndefined();
    });
  });

  describe('restore', () => {
    it('restores a deleted item and returns the DTO', async () => {
      mockService.restore.mockResolvedValue(mockItemModel);

      const result = await controller.restore(5, ORG, mockUser);

      expect(mockService.restore).toHaveBeenCalledWith(5n, ORG, BigInt(mockUser.id));
      expect(result.id).toBe(5);
      expect(result.name).toBe('Gants de laboratoire');
    });
  });

  describe('lowStock', () => {
    it('marks lowStock=true when quantity <= minQuantity', async () => {
      mockService.findById.mockResolvedValue({
        ...mockItemModel,
        quantity: 5,
        minQuantity: 10,
      });

      const result = await controller.findById(5, ORG, mockUser);

      expect(result.lowStock).toBe(true);
    });

    it('marks lowStock=false when quantity > minQuantity', async () => {
      mockService.findById.mockResolvedValue({
        ...mockItemModel,
        quantity: 100,
        minQuantity: 10,
      });

      const result = await controller.findById(5, ORG, mockUser);

      expect(result.lowStock).toBe(false);
    });
  });
});
