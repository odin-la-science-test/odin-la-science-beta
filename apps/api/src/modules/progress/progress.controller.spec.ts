import { Test, type TestingModule } from '@nestjs/testing';

import { ProgressController } from './progress.controller';
import { ProgressService } from './progress.service';

const mockUser = {
  id: '1',
  email: 'u@ols.fr',
  role: 'STUDENT',
  isGuest: false,
} as any;

const mockProgressModel = {
  streak: 3,
  lastVisitDate: null,
  entitiesCreated: 5,
  identificationsRun: 2,
  entitiesByModule: {},
  modulesVisited: [],
  unlockedBadges: [],
};

const mockService = {
  get: jest.fn(),
  update: jest.fn(),
};

async function buildController(): Promise<ProgressController> {
  const module: TestingModule = await Test.createTestingModule({
    controllers: [ProgressController],
    providers: [{ provide: ProgressService, useValue: mockService }],
  }).compile();
  return module.get(ProgressController);
}

describe('ProgressController', () => {
  let controller: ProgressController;

  beforeEach(async () => {
    jest.clearAllMocks();
    controller = await buildController();
  });

  describe('get', () => {
    it('returns a ProgressDto with streak and entitiesCreated', async () => {
      mockService.get.mockResolvedValue(mockProgressModel);

      const result = await controller.get(mockUser);

      expect(mockService.get).toHaveBeenCalledWith(BigInt(mockUser.id));
      expect(result.streak).toBe(3);
      expect(result.entitiesCreated).toBe(5);
      expect(result.identificationsRun).toBe(2);
      expect(result.lastVisitDate).toBeNull();
      expect(result.modulesVisited).toEqual([]);
      expect(result.unlockedBadges).toEqual([]);
    });
  });

  describe('update', () => {
    it('calls progressService.update with the dto and userId', async () => {
      const dto = { streak: 4 };
      mockService.update.mockResolvedValue({ ...mockProgressModel, streak: 4 });

      const result = await controller.update(dto as any, mockUser);

      expect(mockService.update).toHaveBeenCalledWith(dto, BigInt(mockUser.id));
      expect(result.streak).toBe(4);
    });
  });
});
