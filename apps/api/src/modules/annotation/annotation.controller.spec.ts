import { Test, type TestingModule } from '@nestjs/testing';

import { AnnotationController } from './annotation.controller';
import { AnnotationService } from './annotation.service';

const mockUser = {
  id: '1',
  email: 'u@ols.fr',
  role: 'STUDENT',
  isGuest: false,
} as any;

const mockAnnotationModel = {
  id: 10n,
  entityType: 'bacterium',
  entityId: 42n,
  content: 'Une annotation de test',
  color: 'YELLOW',
  ownerId: 1n,
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-02'),
};

const mockService = {
  findAllByOwner: jest.fn(),
  findPagedByOwner: jest.fn(),
  search: jest.fn(),
  searchPaged: jest.fn(),
  findByEntity: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  restore: jest.fn(),
};

async function buildController(): Promise<AnnotationController> {
  const module: TestingModule = await Test.createTestingModule({
    controllers: [AnnotationController],
    providers: [{ provide: AnnotationService, useValue: mockService }],
  }).compile();
  return module.get(AnnotationController);
}

describe('AnnotationController', () => {
  let controller: AnnotationController;

  beforeEach(async () => {
    jest.clearAllMocks();
    controller = await buildController();
  });

  describe('findAll', () => {
    it('returns an array of AnnotationDto mapped from the service', async () => {
      mockService.findAllByOwner.mockResolvedValue([mockAnnotationModel]);

      const result = await controller.findAll(mockUser);

      expect(mockService.findAllByOwner).toHaveBeenCalledWith(BigInt(mockUser.id));
      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
      expect(result.data[0]!.id).toBe(10);
      expect(result.data[0]!.entityType).toBe('bacterium');
      expect(result.data[0]!.entityId).toBe(42);
      expect(result.data[0]!.content).toBe('Une annotation de test');
      expect(result.data[0]!.ownerId).toBe(1);
    });
  });

  describe('findPaged', () => {
    it('returns a page with content, totalElements, page and size', async () => {
      mockService.findPagedByOwner.mockResolvedValue({
        content: [mockAnnotationModel],
        totalElements: 5,
      });

      const result = await controller.findPaged(0, 20, mockUser);

      expect(mockService.findPagedByOwner).toHaveBeenCalledWith(BigInt(mockUser.id), 0, 20);
      expect(result.data).toHaveLength(1);
      expect(result.meta.totalElements).toBe(5);
      expect(result.meta.page).toBe(0);
      expect(result.meta.size).toBe(20);
    });
  });

  describe('search', () => {
    it('delegates to the service with the query truncated to 100 characters', async () => {
      const query = 'bacterium';
      mockService.search.mockResolvedValue([mockAnnotationModel]);

      const result = await controller.search(query, mockUser);

      expect(mockService.search).toHaveBeenCalledWith(BigInt(mockUser.id), query.slice(0, 100));
      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
      expect(result.data[0]!.content).toBe('Une annotation de test');
    });
  });

  describe('findByEntity', () => {
    it('returns annotations for a given entity', async () => {
      mockService.findByEntity.mockResolvedValue([mockAnnotationModel]);

      const result = await controller.findByEntity('bacterium', 42, mockUser);

      expect(mockService.findByEntity).toHaveBeenCalledWith('bacterium', 42n, BigInt(mockUser.id));
      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
      expect(result.data[0]!.entityId).toBe(42);
    });
  });

  describe('findById', () => {
    it('returns an AnnotationDto for a given ID', async () => {
      mockService.findById.mockResolvedValue(mockAnnotationModel);

      const result = await controller.findById(10, mockUser);

      expect(mockService.findById).toHaveBeenCalledWith(10n, BigInt(mockUser.id));
      expect(result.id).toBe(10);
      expect(result.color).toBe('YELLOW');
    });
  });

  describe('create', () => {
    it('creates an annotation and returns the DTO', async () => {
      const dto = {
        entityType: 'bacterium',
        entityId: 42,
        content: 'Nouvelle annotation',
        color: undefined,
      } as any;
      mockService.create.mockResolvedValue({
        ...mockAnnotationModel,
        content: 'Nouvelle annotation',
      });

      const result = await controller.create(dto, mockUser);

      expect(mockService.create).toHaveBeenCalledWith(dto, BigInt(mockUser.id));
      expect(result.content).toBe('Nouvelle annotation');
    });
  });

  describe('update', () => {
    it('updates an annotation and returns the modified DTO', async () => {
      const dto = { content: 'Contenu modifié' } as any;
      mockService.update.mockResolvedValue({
        ...mockAnnotationModel,
        content: 'Contenu modifié',
      });

      const result = await controller.update(10, dto, mockUser);

      expect(mockService.update).toHaveBeenCalledWith(10n, dto, BigInt(mockUser.id));
      expect(result.content).toBe('Contenu modifié');
    });
  });

  describe('delete', () => {
    it('calls annotationService.delete with the correct arguments (void)', async () => {
      mockService.delete.mockResolvedValue(undefined);

      const result = await controller.delete(10, mockUser);

      expect(mockService.delete).toHaveBeenCalledWith(10n, BigInt(mockUser.id));
      expect(result).toBeUndefined();
    });
  });

  describe('restore', () => {
    it('restores a deleted annotation and returns the DTO', async () => {
      mockService.restore.mockResolvedValue(mockAnnotationModel);

      const result = await controller.restore(10, mockUser);

      expect(mockService.restore).toHaveBeenCalledWith(10n, BigInt(mockUser.id));
      expect(result.id).toBe(10);
    });
  });
});
