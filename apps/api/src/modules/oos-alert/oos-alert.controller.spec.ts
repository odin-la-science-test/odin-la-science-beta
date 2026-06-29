import { Test, type TestingModule } from '@nestjs/testing';

import { RequiresProTierGuard } from '../../auth/requires-pro-tier.guard';
import { OosAlertController } from './oos-alert.controller';
import { OosAlertService } from './oos-alert.service';

const mockUser = {
  id: '1',
  email: 'u@ols.fr',
  role: 'USER',
  isGuest: false,
} as any;

const mockOrgId = 1n;

const mockOosAlertModel = {
  id: 9n,
  sourceModule: 'bacteriology',
  entityId: 42n,
  parameter: 'pH',
  expectedMin: 6.8,
  expectedMax: 7.2,
  actualValue: 8.1,
  status: 'OPEN',
  investigationNotes: null,
  resolvedBy: null,
  resolvedAt: null,
  detectedAt: new Date('2024-03-10'),
  createdAt: new Date('2024-03-10'),
  updatedAt: new Date('2024-03-10'),
};

const mockService = {
  findAllByOwner: jest.fn(),
  findPagedByOwner: jest.fn(),
  search: jest.fn(),
  searchPaged: jest.fn(),
  exportCsv: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  investigate: jest.fn(),
  resolve: jest.fn(),
  batchDelete: jest.fn(),
  batchRestore: jest.fn(),
  delete: jest.fn(),
  restore: jest.fn(),
};

async function buildController(): Promise<OosAlertController> {
  const module: TestingModule = await Test.createTestingModule({
    controllers: [OosAlertController],
    providers: [{ provide: OosAlertService, useValue: mockService }],
  })
    .overrideGuard(RequiresProTierGuard)
    .useValue({ canActivate: () => true })
    .compile();
  return module.get(OosAlertController);
}

describe('OosAlertController', () => {
  let controller: OosAlertController;

  beforeEach(async () => {
    jest.clearAllMocks();
    controller = await buildController();
  });

  describe('findAll', () => {
    it('returns an array of OosAlertDto mapped from the service', async () => {
      mockService.findAllByOwner.mockResolvedValue([mockOosAlertModel]);

      const result = await controller.findAll(mockOrgId);

      expect(mockService.findAllByOwner).toHaveBeenCalledWith(mockOrgId);
      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
      expect(result.data[0]!.id).toBe(9);
      expect(result.data[0]!.parameter).toBe('pH');
      expect(result.data[0]!.actualValue).toBe(8.1);
      expect(result.data[0]!.status).toBe('OPEN');
    });
  });

  describe('findPaged', () => {
    it('returns a page with content, totalElements, page and size', async () => {
      mockService.findPagedByOwner.mockResolvedValue({
        content: [mockOosAlertModel],
        totalElements: 3,
      });

      const result = await controller.findPaged(0, 20, mockOrgId);

      expect(mockService.findPagedByOwner).toHaveBeenCalledWith(mockOrgId, 0, 20);
      expect(result.data).toHaveLength(1);
      expect(result.meta.totalElements).toBe(3);
      expect(result.meta.page).toBe(0);
      expect(result.meta.size).toBe(20);
    });
  });

  describe('findById', () => {
    it('returns an OosAlertDto for a given ID', async () => {
      mockService.findById.mockResolvedValue(mockOosAlertModel);

      const result = await controller.findById(9, mockOrgId);

      expect(mockService.findById).toHaveBeenCalledWith(9n, mockOrgId);
      expect(result.id).toBe(9);
      expect(result.sourceModule).toBe('bacteriology');
      expect(result.entityId).toBe(42);
      expect(result.expectedMin).toBe(6.8);
      expect(result.expectedMax).toBe(7.2);
    });
  });

  describe('create', () => {
    it('creates an OOS alert and returns the DTO', async () => {
      const dto = {
        sourceModule: 'mycology',
        parameter: 'température',
        actualValue: 30,
      } as any;
      mockService.create.mockResolvedValue({
        ...mockOosAlertModel,
        sourceModule: 'mycology',
        parameter: 'température',
        actualValue: 30,
      });

      const result = await controller.create(dto, mockOrgId, mockUser);

      expect(mockService.create).toHaveBeenCalledWith(dto, mockOrgId, BigInt(mockUser.id));
      expect(result.sourceModule).toBe('mycology');
      expect(result.parameter).toBe('température');
    });
  });

  describe('investigate', () => {
    it('moves an alert to INVESTIGATED status and returns the DTO', async () => {
      mockService.investigate.mockResolvedValue({
        ...mockOosAlertModel,
        status: 'INVESTIGATED',
        investigationNotes: 'Vérification en cours',
      });

      const result = await controller.investigate(
        9,
        { notes: 'Vérification en cours' },
        mockOrgId,
        mockUser,
      );

      expect(mockService.investigate).toHaveBeenCalledWith(
        9n,
        mockOrgId,
        BigInt(mockUser.id),
        'Vérification en cours',
      );
      expect(result.status).toBe('INVESTIGATED');
      expect(result.investigationNotes).toBe('Vérification en cours');
    });
  });

  describe('resolve', () => {
    it('resolves an OOS alert and returns the DTO with resolvedBy', async () => {
      mockService.resolve.mockResolvedValue({
        ...mockOosAlertModel,
        status: 'RESOLVED',
        resolvedBy: 'Dr. Martin',
        resolvedAt: new Date('2024-03-11'),
      });

      const result = await controller.resolve(
        9,
        { resolvedBy: 'Dr. Martin', notes: 'Calibration effectuée' },
        mockOrgId,
        mockUser,
      );

      expect(mockService.resolve).toHaveBeenCalledWith(
        9n,
        mockOrgId,
        BigInt(mockUser.id),
        'Dr. Martin',
        'Calibration effectuée',
      );
      expect(result.status).toBe('RESOLVED');
      expect(result.resolvedBy).toBe('Dr. Martin');
    });
  });

  describe('batchDelete', () => {
    it('deletes multiple alerts in batch and returns the count', async () => {
      mockService.batchDelete.mockResolvedValue(3);

      const result = await controller.batchDelete({ ids: [9, 10, 11] }, mockOrgId, mockUser);

      expect(mockService.batchDelete).toHaveBeenCalledWith(
        [9n, 10n, 11n],
        mockOrgId,
        BigInt(mockUser.id),
      );
      expect(result).toEqual({ deleted: 3 });
    });
  });

  describe('batchRestore', () => {
    it('restores multiple alerts in batch and returns the count', async () => {
      mockService.batchRestore.mockResolvedValue(3);

      const result = await controller.batchRestore({ ids: [9, 10, 11] }, mockOrgId, mockUser);

      expect(mockService.batchRestore).toHaveBeenCalledWith(
        [9n, 10n, 11n],
        mockOrgId,
        BigInt(mockUser.id),
      );
      expect(result).toEqual({ restored: 3 });
    });
  });

  describe('delete', () => {
    it('calls oosAlertService.delete with the correct arguments (void)', async () => {
      mockService.delete.mockResolvedValue(undefined);

      const result = await controller.delete(9, mockOrgId, mockUser);

      expect(mockService.delete).toHaveBeenCalledWith(9n, mockOrgId, BigInt(mockUser.id));
      expect(result).toBeUndefined();
    });
  });

  describe('restore', () => {
    it('restores a deleted alert and returns the DTO', async () => {
      mockService.restore.mockResolvedValue(mockOosAlertModel);

      const result = await controller.restore(9, mockOrgId, mockUser);

      expect(mockService.restore).toHaveBeenCalledWith(9n, mockOrgId, BigInt(mockUser.id));
      expect(result.id).toBe(9);
      expect(result.status).toBe('OPEN');
    });
  });
});
