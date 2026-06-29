import { Test, type TestingModule } from '@nestjs/testing';

import { FavoritesController } from './favorites.controller';
import { FavoritesService } from './favorites.service';

const mockUser = {
  id: '1',
  email: 'u@ols.fr',
  role: 'USER',
  isGuest: false,
} as any;

const mockFavoriteModel = {
  id: 1n,
  entityType: 'contact',
  entityId: 42n,
  createdAt: new Date('2024-01-01'),
};

const mockService = {
  findAll: jest.fn(),
  add: jest.fn(),
  remove: jest.fn(),
};

async function buildController(): Promise<FavoritesController> {
  const module: TestingModule = await Test.createTestingModule({
    controllers: [FavoritesController],
    providers: [{ provide: FavoritesService, useValue: mockService }],
  }).compile();
  return module.get(FavoritesController);
}

describe('FavoritesController', () => {
  let controller: FavoritesController;

  beforeEach(async () => {
    jest.clearAllMocks();
    controller = await buildController();
  });

  describe('getAll', () => {
    it('returns an array of FavoriteDto', async () => {
      mockService.findAll.mockResolvedValue([mockFavoriteModel]);

      const result = await controller.getAll(mockUser);

      expect(mockService.findAll).toHaveBeenCalledWith(BigInt(mockUser.id));
      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
      expect(result.data[0]!.id).toBe(1);
      expect(result.data[0]!.entityType).toBe('contact');
      expect(result.data[0]!.entityId).toBe(42);
      expect(result.data[0]!.createdAt).toEqual(mockFavoriteModel.createdAt);
    });
  });

  describe('add', () => {
    it('returns a FavoriteDto', async () => {
      const dto = { entityType: 'contact', entityId: 42 };
      mockService.add.mockResolvedValue(mockFavoriteModel);

      const result = await controller.add(dto, mockUser);

      expect(mockService.add).toHaveBeenCalledWith(dto, BigInt(mockUser.id));
      expect(result.id).toBe(1);
      expect(result.entityType).toBe('contact');
      expect(result.entityId).toBe(42);
    });
  });

  describe('remove', () => {
    it('calls favoritesService.remove with the correct args', async () => {
      mockService.remove.mockResolvedValue(undefined);

      await controller.remove('contact', 42, mockUser);

      expect(mockService.remove).toHaveBeenCalledWith('contact', 42, BigInt(mockUser.id));
    });
  });
});
