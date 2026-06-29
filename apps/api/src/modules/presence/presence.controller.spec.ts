import { Test, type TestingModule } from '@nestjs/testing';

import { PresenceController } from './presence.controller';
import { PresenceService } from './presence.service';

const mockUser = {
  id: '1',
  email: 'u@ols.fr',
  role: 'STUDENT',
  isGuest: false,
} as any;

const mockPresenceModel = {
  userId: 1n,
  lastSeen: new Date('2024-06-01T10:00:00Z'),
};

const mockService = {
  getConnected: jest.fn(),
};

async function buildController(): Promise<PresenceController> {
  const module: TestingModule = await Test.createTestingModule({
    controllers: [PresenceController],
    providers: [{ provide: PresenceService, useValue: mockService }],
  }).compile();
  return module.get(PresenceController);
}

describe('PresenceController', () => {
  let controller: PresenceController;

  beforeEach(async () => {
    jest.clearAllMocks();
    controller = await buildController();
  });

  describe('getConnected', () => {
    it('returns an array of PresenceDto mapped from the service', async () => {
      mockService.getConnected.mockResolvedValue([mockPresenceModel]);

      const result = await controller.getConnected(mockUser);

      expect(mockService.getConnected).toHaveBeenCalledTimes(1);
      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
      expect(result.data[0]!.userId).toBe(1);
      expect(result.data[0]!.lastSeen).toEqual(new Date('2024-06-01T10:00:00Z'));
    });

    it('returns an empty array when no user is connected', async () => {
      mockService.getConnected.mockResolvedValue([]);

      const result = await controller.getConnected(mockUser);

      expect(result.data).toEqual([]);
      expect(result.meta.total).toBe(0);
    });

    it('correctly converts the BigInt userId to number in the DTO', async () => {
      mockService.getConnected.mockResolvedValue([
        { userId: 999n, lastSeen: new Date('2024-06-01T12:00:00Z') },
      ]);

      const result = await controller.getConnected(mockUser);

      expect(result.data[0]!.userId).toBe(999);
      expect(typeof result.data[0]!.userId).toBe('number');
    });
  });
});
