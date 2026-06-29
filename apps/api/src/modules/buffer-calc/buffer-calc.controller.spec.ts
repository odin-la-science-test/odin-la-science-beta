import { Test, type TestingModule } from '@nestjs/testing';

import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { BufferCalcController } from './buffer-calc.controller';
import { BufferCalcService } from './buffer-calc.service';

const mockService = {
  getAvailableSolutions: jest.fn(),
};

async function buildController(): Promise<BufferCalcController> {
  const module: TestingModule = await Test.createTestingModule({
    controllers: [BufferCalcController],
    providers: [{ provide: BufferCalcService, useValue: mockService }],
  })
    .overrideGuard(JwtAuthGuard)
    .useValue({ canActivate: () => true })
    .compile();
  return module.get(BufferCalcController);
}

describe('BufferCalcController', () => {
  let controller: BufferCalcController;

  beforeEach(async () => {
    jest.clearAllMocks();
    controller = await buildController();
  });

  describe('getAvailableSolutions', () => {
    it('returns an empty collection when the service contains no solutions', () => {
      mockService.getAvailableSolutions.mockReturnValue([]);

      const result = controller.getAvailableSolutions();

      expect(mockService.getAvailableSolutions).toHaveBeenCalledTimes(1);
      expect(result.data).toEqual([]);
      expect(result.meta.total).toBe(0);
    });

    it('returns the solutions provided by the service', () => {
      const solutions = [
        { id: 1, name: 'PBS' },
        { id: 2, name: 'TBS' },
      ];
      mockService.getAvailableSolutions.mockReturnValue(solutions);

      const result = controller.getAvailableSolutions();

      expect(result.data).toHaveLength(2);
      expect(result.meta.total).toBe(2);
      expect((result.data as { name: string }[])[0].name).toBe('PBS');
    });

    it('delegates entirely to the service without transformation', () => {
      const solutions = [{ id: 42, name: 'HEPES' }];
      mockService.getAvailableSolutions.mockReturnValue(solutions);

      const result = controller.getAvailableSolutions();

      expect(result.data).toEqual(solutions);
      expect(result.meta.total).toBe(1);
    });
  });
});
