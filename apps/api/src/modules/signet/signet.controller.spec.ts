import { Test, type TestingModule } from '@nestjs/testing';

import { SignetController } from './signet.controller';
import { SignetService } from './signet.service';

const mockUser = {
  id: '1',
  email: 'u@ols.fr',
  role: 'STUDENT',
  isGuest: false,
} as any;

const mockSignetItemModel = {
  id: 20n,
  signetId: 7n,
  // AgDR-LOCAL-0008 — canonical lowercase-kebab morph slug (the UPPERCASE enum
  // form was removed by the morph-map migration).
  entityType: 'bacterium',
  entityId: 42n,
  addedAt: new Date('2024-01-05'),
};

const mockSignetModel = {
  id: 7n,
  name: 'Mes bactéries préférées',
  description: 'Collection personnelle',
  ownerId: 1n,
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-02'),
  items: [mockSignetItemModel],
};

const mockService = {
  findAllByOwner: jest.fn(),
  findPagedByOwner: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  restore: jest.fn(),
  addItem: jest.fn(),
  findItems: jest.fn(),
  removeItem: jest.fn(),
};

async function buildController(): Promise<SignetController> {
  const module: TestingModule = await Test.createTestingModule({
    controllers: [SignetController],
    providers: [{ provide: SignetService, useValue: mockService }],
  }).compile();
  return module.get(SignetController);
}

describe('SignetController', () => {
  let controller: SignetController;

  beforeEach(async () => {
    jest.clearAllMocks();
    controller = await buildController();
  });

  describe('findAll', () => {
    it('returns an array of SignetDto mapped from the service', async () => {
      mockService.findAllByOwner.mockResolvedValue([mockSignetModel]);

      const result = await controller.findAll(mockUser);

      expect(mockService.findAllByOwner).toHaveBeenCalledWith(BigInt(mockUser.id));
      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
      expect(result.data[0]!.id).toBe(7);
      expect(result.data[0]!.name).toBe('Mes bactéries préférées');
      expect(result.data[0]!.ownerId).toBe(1);
    });
  });

  describe('findPaged', () => {
    it('returns a page with content, totalElements, page and size', async () => {
      mockService.findPagedByOwner.mockResolvedValue({
        content: [mockSignetModel],
        totalElements: 3,
      });

      const result = await controller.findPaged(0, 20, mockUser);

      expect(mockService.findPagedByOwner).toHaveBeenCalledWith(BigInt(mockUser.id), 0, 20);
      expect(result.data).toHaveLength(1);
      expect(result.meta.totalElements).toBe(3);
      expect(result.meta.page).toBe(0);
      expect(result.meta.size).toBe(20);
    });
  });

  describe('findById', () => {
    it('returns a SignetDto for a given ID', async () => {
      mockService.findById.mockResolvedValue(mockSignetModel);

      const result = await controller.findById(7, mockUser);

      expect(mockService.findById).toHaveBeenCalledWith(7n, BigInt(mockUser.id));
      expect(result.id).toBe(7);
      expect(result.description).toBe('Collection personnelle');
    });
  });

  describe('create', () => {
    it('creates a signet and returns the DTO', async () => {
      const dto = { name: 'Nouveau signet', description: 'Desc' } as any;
      mockService.create.mockResolvedValue({
        ...mockSignetModel,
        name: 'Nouveau signet',
      });

      const result = await controller.create(dto, mockUser);

      expect(mockService.create).toHaveBeenCalledWith(dto, BigInt(mockUser.id));
      expect(result.name).toBe('Nouveau signet');
    });
  });

  describe('update', () => {
    it('updates a signet and returns the modified DTO', async () => {
      const dto = { name: 'Signet renommé' } as any;
      mockService.update.mockResolvedValue({
        ...mockSignetModel,
        name: 'Signet renommé',
      });

      const result = await controller.update(7, dto, mockUser);

      expect(mockService.update).toHaveBeenCalledWith(7n, dto, BigInt(mockUser.id));
      expect(result.name).toBe('Signet renommé');
    });
  });

  describe('delete', () => {
    it('calls signetService.delete with the correct arguments (void)', async () => {
      mockService.delete.mockResolvedValue(undefined);

      const result = await controller.delete(7, mockUser);

      expect(mockService.delete).toHaveBeenCalledWith(7n, BigInt(mockUser.id));
      expect(result).toBeUndefined();
    });
  });

  describe('restore', () => {
    it('restores a deleted signet and returns the DTO', async () => {
      mockService.restore.mockResolvedValue(mockSignetModel);

      const result = await controller.restore(7, mockUser);

      expect(mockService.restore).toHaveBeenCalledWith(7n, BigInt(mockUser.id));
      expect(result.id).toBe(7);
    });
  });

  describe('addItem', () => {
    it('adds an item to the signet and returns the SignetItemDto', async () => {
      const dto = { entityType: 'bacterium', entityId: 42 } as any;
      mockService.addItem.mockResolvedValue(mockSignetItemModel);

      const result = await controller.addItem(7, dto, mockUser);

      expect(mockService.addItem).toHaveBeenCalledWith(7n, dto, BigInt(mockUser.id));
      expect(result.id).toBe(20);
      expect(result.signetId).toBe(7);
      expect(result.entityType).toBe('bacterium');
      expect(result.entityId).toBe(42);
    });
  });

  describe('findItems', () => {
    it('returns the list of items in a signet', async () => {
      mockService.findItems.mockResolvedValue([mockSignetItemModel]);

      const result = await controller.findItems(7, mockUser);

      expect(mockService.findItems).toHaveBeenCalledWith(7n, BigInt(mockUser.id));
      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
      expect(result.data[0]!.entityId).toBe(42);
    });
  });

  describe('removeItem', () => {
    it('removes an item from the signet (void)', async () => {
      mockService.removeItem.mockResolvedValue(undefined);

      const result = await controller.removeItem(7, 20, mockUser);

      expect(mockService.removeItem).toHaveBeenCalledWith(7n, 20n, BigInt(mockUser.id));
      expect(result).toBeUndefined();
    });
  });
});
