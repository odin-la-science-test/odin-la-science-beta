import { Test, type TestingModule } from '@nestjs/testing';

import { RequiresProTierGuard } from '../../auth/requires-pro-tier.guard';
import { ValidationController } from './validation.controller';
import { ValidationService } from './validation.service';

const mockUser = {
  id: '1',
  email: 'u@ols.fr',
  role: 'USER',
  isGuest: false,
} as any;

function makeValidation(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: BigInt(1),
    sourceModule: 'BACTERIOLOGY',
    entityId: BigInt(42),
    status: 'PENDING',
    submittedBy: 'u@ols.fr',
    validatedBy: null,
    validatedAt: null,
    comments: null,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
    ...overrides,
  };
}

async function buildController() {
  const mockService = {
    findAllByOwner: jest.fn(),
    findPagedByOwner: jest.fn(),
    search: jest.fn(),
    searchPaged: jest.fn(),
    exportCsv: jest.fn(),
    findById: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    approve: jest.fn(),
    reject: jest.fn(),
    batchDelete: jest.fn(),
    batchRestore: jest.fn(),
    delete: jest.fn(),
    restore: jest.fn(),
  };

  const module: TestingModule = await Test.createTestingModule({
    controllers: [ValidationController],
    providers: [{ provide: ValidationService, useValue: mockService }],
  })
    .overrideGuard(RequiresProTierGuard)
    .useValue({ canActivate: () => true })
    .compile();

  return {
    controller: module.get<ValidationController>(ValidationController),
    service: mockService,
  };
}

describe('ValidationController', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('findAll', () => {
    it('returns all quality validations for the org', async () => {
      const { controller, service } = await buildController();
      service.findAllByOwner.mockResolvedValue([makeValidation()]);

      const result = await controller.findAll(1n);

      expect(service.findAllByOwner).toHaveBeenCalledWith(1n);
      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
      expect(result.data[0]!.sourceModule).toBe('BACTERIOLOGY');
      expect(result.data[0]!.status).toBe('PENDING');
    });
  });

  describe('findById', () => {
    it('returns the validation matching the ID', async () => {
      const { controller, service } = await buildController();
      service.findById.mockResolvedValue(
        makeValidation({ id: BigInt(9), sourceModule: 'MYCOLOGY' }),
      );

      const result = await controller.findById(9, 1n);

      expect(service.findById).toHaveBeenCalledWith(BigInt(9), 1n);
      expect(result.id).toBe(9);
      expect(result.sourceModule).toBe('MYCOLOGY');
    });
  });

  describe('create', () => {
    it('creates a validation and returns the created DTO', async () => {
      const { controller, service } = await buildController();
      service.create.mockResolvedValue(makeValidation({ sourceModule: 'SOP' }));
      const dto = { sourceModule: 'SOP', entityId: 10 } as any;

      const result = await controller.create(dto, 1n, mockUser);

      expect(service.create).toHaveBeenCalledWith(dto, 1n, BigInt('1'));
      expect(result.sourceModule).toBe('SOP');
    });
  });

  describe('approve', () => {
    it('approves a validation and returns the DTO with status APPROVED', async () => {
      const { controller, service } = await buildController();
      service.approve.mockResolvedValue(
        makeValidation({ status: 'APPROVED', validatedBy: 'admin@ols.fr' }),
      );
      const body = { validatedBy: 'admin@ols.fr', comments: 'Conforme' };

      const result = await controller.approve(1, body, 1n, mockUser);

      expect(service.approve).toHaveBeenCalledWith(
        BigInt(1),
        1n,
        BigInt('1'),
        'admin@ols.fr',
        'Conforme',
      );
      expect(result.status).toBe('APPROVED');
      expect(result.validatedBy).toBe('admin@ols.fr');
    });
  });

  describe('reject', () => {
    it('rejects a validation and returns the DTO with status REJECTED', async () => {
      const { controller, service } = await buildController();
      service.reject.mockResolvedValue(
        makeValidation({ status: 'REJECTED', validatedBy: 'admin@ols.fr' }),
      );
      const body = { validatedBy: 'admin@ols.fr', comments: 'Non conforme' };

      const result = await controller.reject(1, body, 1n, mockUser);

      expect(service.reject).toHaveBeenCalledWith(
        BigInt(1),
        1n,
        BigInt('1'),
        'admin@ols.fr',
        'Non conforme',
      );
      expect(result.status).toBe('REJECTED');
    });
  });

  describe('batchDelete', () => {
    it('deletes multiple validations in batch and returns the count', async () => {
      const { controller, service } = await buildController();
      service.batchDelete.mockResolvedValue(2);

      const result = await controller.batchDelete({ ids: [1, 2] }, 1n, mockUser);

      expect(service.batchDelete).toHaveBeenCalledWith([BigInt(1), BigInt(2)], 1n, BigInt('1'));
      expect(result).toEqual({ deleted: 2 });
    });
  });

  describe('batchRestore', () => {
    it('restores multiple validations in batch and returns the count', async () => {
      const { controller, service } = await buildController();
      service.batchRestore.mockResolvedValue(2);

      const result = await controller.batchRestore({ ids: [1, 2] }, 1n, mockUser);

      expect(service.batchRestore).toHaveBeenCalledWith([BigInt(1), BigInt(2)], 1n, BigInt('1'));
      expect(result).toEqual({ restored: 2 });
    });
  });
});
