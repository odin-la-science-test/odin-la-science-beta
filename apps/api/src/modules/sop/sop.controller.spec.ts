import { Test, type TestingModule } from '@nestjs/testing';

import { RequiresProTierGuard } from '../../auth/requires-pro-tier.guard';
import { SopController } from './sop.controller';
import { SopService } from './sop.service';

const mockUser = {
  id: '1',
  email: 'u@ols.fr',
  role: 'USER',
  isGuest: false,
} as any;

// AgDR-LOCAL-0038 — the active OWNING lab passed by the @CurrentOrg decorator.
const ORG_ID = 1n;
// The acting user id the controller threads to the service (AgDR-LOCAL-0023 reads).
const USER_ID = BigInt(mockUser.id);

const mockSopModel = {
  id: 3n,
  title: 'Procédure de stérilisation',
  version: '1.0',
  content: 'Étapes de stérilisation...',
  category: 'STERILIZATION',
  status: 'DRAFT',
  approvedBy: null,
  approvedAt: null,
  effectiveDate: null,
  reviewDate: new Date('2025-01-01'),
  tags: ['stérilisation', 'sécurité'],
  notes: 'Revu par le comité',
  collectionId: null,
  organizationId: 1n,
  createdById: 1n,
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-02'),
};

const mockService = {
  findAllByOwner: jest.fn(),
  findPagedByOwner: jest.fn(),
  search: jest.fn(),
  searchPaged: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  updateStatus: jest.fn(),
  approve: jest.fn(),
  delete: jest.fn(),
  restore: jest.fn(),
};

async function buildController(): Promise<SopController> {
  const module: TestingModule = await Test.createTestingModule({
    controllers: [SopController],
    providers: [{ provide: SopService, useValue: mockService }],
  })
    .overrideGuard(RequiresProTierGuard)
    .useValue({ canActivate: () => true })
    .compile();
  return module.get(SopController);
}

describe('SopController', () => {
  let controller: SopController;

  beforeEach(async () => {
    jest.clearAllMocks();
    controller = await buildController();
  });

  describe('findAll', () => {
    it('returns an array of StandardProcedureDto mapped from the service', async () => {
      mockService.findAllByOwner.mockResolvedValue([mockSopModel]);

      const result = await controller.findAll(ORG_ID, mockUser);

      expect(mockService.findAllByOwner).toHaveBeenCalledWith(ORG_ID, USER_ID);
      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
      expect(result.data[0]!.id).toBe(3);
      expect(result.data[0]!.title).toBe('Procédure de stérilisation');
      expect(result.data[0]!.status).toBe('DRAFT');
      expect(result.data[0]!.organizationId).toBe(1);
      expect(result.data[0]!.createdById).toBe(1);
    });
  });

  describe('findPaged', () => {
    it('returns a page with content, totalElements, page and size', async () => {
      mockService.findPagedByOwner.mockResolvedValue({
        content: [mockSopModel],
        totalElements: 8,
      });

      const result = await controller.findPaged(0, 20, ORG_ID, mockUser);

      expect(mockService.findPagedByOwner).toHaveBeenCalledWith(ORG_ID, USER_ID, 0, 20);
      expect(result.data).toHaveLength(1);
      expect(result.meta.totalElements).toBe(8);
      expect(result.meta.page).toBe(0);
      expect(result.meta.size).toBe(20);
    });
  });

  describe('search', () => {
    it('delegates to the service and returns matching DTOs', async () => {
      mockService.search.mockResolvedValue([mockSopModel]);

      const result = await controller.search('stérilisation', ORG_ID, mockUser);

      expect(mockService.search).toHaveBeenCalledWith(ORG_ID, USER_ID, 'stérilisation');
      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
      expect(result.data[0]!.title).toBe('Procédure de stérilisation');
    });
  });

  describe('searchPaged', () => {
    it('returns a page of search results', async () => {
      mockService.searchPaged.mockResolvedValue({
        content: [mockSopModel],
        totalElements: 2,
      });

      const result = await controller.searchPaged('stéril', 0, 10, ORG_ID, mockUser);

      expect(mockService.searchPaged).toHaveBeenCalledWith(ORG_ID, USER_ID, 'stéril', 0, 10);
      expect(result.data).toHaveLength(1);
      expect(result.meta.totalElements).toBe(2);
    });
  });

  describe('findById', () => {
    it('returns a StandardProcedureDto for a given ID', async () => {
      mockService.findById.mockResolvedValue(mockSopModel);

      const result = await controller.findById(3, ORG_ID, mockUser);

      expect(mockService.findById).toHaveBeenCalledWith(3n, ORG_ID, USER_ID);
      expect(result.id).toBe(3);
      expect(result.version).toBe('1.0');
      expect(result.tags).toEqual(['stérilisation', 'sécurité']);
    });
  });

  describe('create', () => {
    it('creates a procedure and returns the DTO', async () => {
      const dto = {
        title: 'Nouvelle procédure',
        version: '1.0',
        content: '...',
      } as any;
      mockService.create.mockResolvedValue({
        ...mockSopModel,
        title: 'Nouvelle procédure',
      });

      const result = await controller.create(dto, ORG_ID, mockUser);

      expect(mockService.create).toHaveBeenCalledWith(dto, ORG_ID, BigInt(mockUser.id));
      expect(result.title).toBe('Nouvelle procédure');
    });
  });

  describe('update', () => {
    it('updates a procedure and returns the modified DTO', async () => {
      const dto = { content: 'Nouveau contenu' } as any;
      mockService.update.mockResolvedValue({
        ...mockSopModel,
        content: 'Nouveau contenu',
      });

      const result = await controller.update(3, dto, ORG_ID, mockUser);

      expect(mockService.update).toHaveBeenCalledWith(3n, dto, ORG_ID, BigInt(mockUser.id));
      expect(result.content).toBe('Nouveau contenu');
    });
  });

  describe('updateStatus', () => {
    it('changes the status of a procedure and returns the updated DTO', async () => {
      const dto = { status: 'PUBLISHED' } as any;
      mockService.updateStatus.mockResolvedValue({
        ...mockSopModel,
        status: 'PUBLISHED',
      });

      const result = await controller.updateStatus(3, dto, ORG_ID, mockUser);

      expect(mockService.updateStatus).toHaveBeenCalledWith(3n, dto, ORG_ID, BigInt(mockUser.id));
      expect(result.status).toBe('PUBLISHED');
    });
  });

  describe('approve', () => {
    it('approves a procedure and returns the DTO with approvedBy set', async () => {
      const dto = { approvedBy: 'Dr. Martin', notes: 'Conforme' } as any;
      const approved = {
        ...mockSopModel,
        approvedBy: 'Dr. Martin',
        approvedAt: new Date(),
      };
      mockService.approve.mockResolvedValue(approved);

      const result = await controller.approve(3, dto, ORG_ID, mockUser);

      expect(mockService.approve).toHaveBeenCalledWith(3n, dto, ORG_ID, BigInt(mockUser.id));
      expect(result.approvedBy).toBe('Dr. Martin');
    });
  });

  describe('delete', () => {
    it('calls sopService.delete with the correct arguments (void)', async () => {
      mockService.delete.mockResolvedValue(undefined);

      const result = await controller.delete(3, ORG_ID, mockUser);

      expect(mockService.delete).toHaveBeenCalledWith(3n, ORG_ID, BigInt(mockUser.id));
      expect(result).toBeUndefined();
    });
  });

  describe('restore', () => {
    it('restores a deleted procedure and returns the DTO', async () => {
      mockService.restore.mockResolvedValue(mockSopModel);

      const result = await controller.restore(3, ORG_ID, mockUser);

      expect(mockService.restore).toHaveBeenCalledWith(3n, ORG_ID, BigInt(mockUser.id));
      expect(result.id).toBe(3);
      expect(result.title).toBe('Procédure de stérilisation');
    });
  });
});
