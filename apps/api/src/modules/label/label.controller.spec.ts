import { Test, type TestingModule } from '@nestjs/testing';

import { LabelController } from './label.controller';
import { LabelService } from './label.service';

const mockUser = {
  id: '1',
  email: 'u@ols.fr',
  role: 'STUDENT',
  isGuest: false,
} as any;

function makeLabel(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: BigInt(1),
    module: 'mycology',
    category: 'type',
    value: 'Ascomycete',
    color: '#10B981',
    isSystem: false,
    sortOrder: 0,
    ...overrides,
  };
}

async function buildController() {
  const mockService = {
    getLabels: jest.fn(),
    createLabel: jest.fn(),
    deleteLabel: jest.fn(),
  };

  const module: TestingModule = await Test.createTestingModule({
    controllers: [LabelController],
    providers: [{ provide: LabelService, useValue: mockService }],
  }).compile();

  return {
    controller: module.get<LabelController>(LabelController),
    service: mockService,
  };
}

describe('LabelController', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getLabels', () => {
    it('returns system and user labels for a module and category', async () => {
      const { controller, service } = await buildController();
      service.getLabels.mockResolvedValue([
        makeLabel({ isSystem: true, value: 'Basidiomycete' }),
        makeLabel({ isSystem: false, value: 'Ascomycete' }),
      ]);

      const result = await controller.getLabels('mycology', 'type', mockUser);

      expect(service.getLabels).toHaveBeenCalledWith('mycology', 'type', BigInt('1'));
      expect(result.data).toHaveLength(2);
      expect(result.meta.total).toBe(2);
      expect(result.data[0]!.value).toBe('Basidiomycete');
    });
  });

  describe('createLabel', () => {
    it('creates a user label and returns the created DTO', async () => {
      const { controller, service } = await buildController();
      service.createLabel.mockResolvedValue(makeLabel({ value: 'Nouveau label', isSystem: false }));
      const dto = { value: 'Nouveau label', color: '#10B981' } as any;

      const result = await controller.createLabel('mycology', 'type', dto, mockUser);

      expect(service.createLabel).toHaveBeenCalledWith('mycology', 'type', BigInt('1'), dto);
      expect(result.value).toBe('Nouveau label');
      expect(result.isSystem).toBe(false);
    });
  });

  describe('deleteLabel', () => {
    it('deletes a user label with the correct identifiers', async () => {
      const { controller, service } = await buildController();
      service.deleteLabel.mockResolvedValue(undefined);

      await controller.deleteLabel(5, mockUser);

      expect(service.deleteLabel).toHaveBeenCalledWith(BigInt(5), BigInt('1'));
    });
  });

  describe('getLabels (liste vide)', () => {
    it('returns an empty array if no labels exist for this module', async () => {
      const { controller, service } = await buildController();
      service.getLabels.mockResolvedValue([]);

      const result = await controller.getLabels('unknown', 'category', mockUser);

      expect(result.data).toEqual([]);
      expect(result.meta.total).toBe(0);
    });
  });
});
