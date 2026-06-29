import { Test, type TestingModule } from '@nestjs/testing';

import { RequiresProTierGuard } from '../../auth/requires-pro-tier.guard';
import { NotebookController } from './notebook.controller';
import { NotebookCanvasService } from './notebook-canvas.service';
import { NotebookService } from './notebook.service';

const mockUser = {
  id: '1',
  email: 'u@ols.fr',
  role: 'USER',
  isGuest: false,
} as any;

// The active OWNING lab (AgDR-LOCAL-0038). Resolved by @CurrentOrg in production;
// the controller is unit-tested by direct invocation, so it is passed positionally.
const ORG = 1n;

const mockNotebookModel = {
  id: 5n,
  name: 'Cahier bacteriologie',
  description: 'Expériences de bacteriologie 2024',
  collectionId: null,
  organizationId: 1n,
  createdById: 1n,
  deletedAt: null,
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-02'),
  _count: { entries: 3 },
};

const mockEntryModel = {
  id: 15n,
  notebookId: 5n,
  title: 'Expérience du 15 janvier',
  content: 'Résultats positifs',
  entryDate: new Date('2024-01-15'),
  tags: 'bacterio,test',
  template: null,
  status: 'DRAFT',
  signedBy: null,
  signedAt: null,
  counterSignedBy: null,
  counterSignedAt: null,
  projectId: null,
  assigneeId: null,
  alertPriority: null,
  dueDate: null,
  linkedEquipmentIds: [],
  organizationId: 1n,
  createdById: 1n,
  deletedAt: null,
  createdAt: new Date('2024-01-15'),
  updatedAt: new Date('2024-01-15'),
};

const mockService = {
  findAll: jest.fn(),
  findPaged: jest.fn(),
  search: jest.fn(),
  searchPaged: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  restore: jest.fn(),
  findAllEntries: jest.fn(),
  findReviewQueue: jest.fn(),
  createEntry: jest.fn(),
  findEntryById: jest.fn(),
  updateEntry: jest.fn(),
  deleteEntry: jest.fn(),
  restoreEntry: jest.fn(),
};

const mockCanvasService = {
  getCanvas: jest.fn(),
  createBlock: jest.fn(),
  updateBlock: jest.fn(),
  deleteBlock: jest.fn(),
  createLink: jest.fn(),
  deleteLink: jest.fn(),
  addMaterialUsage: jest.fn(),
  deleteMaterialUsage: jest.fn(),
};

async function buildController(): Promise<NotebookController> {
  const module: TestingModule = await Test.createTestingModule({
    controllers: [NotebookController],
    providers: [
      { provide: NotebookService, useValue: mockService },
      { provide: NotebookCanvasService, useValue: mockCanvasService },
    ],
  })
    .overrideGuard(RequiresProTierGuard)
    .useValue({ canActivate: () => true })
    .compile();
  return module.get(NotebookController);
}

describe('NotebookController', () => {
  let controller: NotebookController;

  beforeEach(async () => {
    jest.clearAllMocks();
    controller = await buildController();
  });

  describe('findAll', () => {
    it('returns an array of NotebookDto mapped from the service', async () => {
      mockService.findAll.mockResolvedValue([mockNotebookModel]);

      const result = await controller.findAll(ORG, mockUser);

      expect(mockService.findAll).toHaveBeenCalledWith(ORG, BigInt(mockUser.id));
      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
      expect(result.data[0]!.id).toBe(5);
      expect(result.data[0]!.name).toBe('Cahier bacteriologie');
      expect(result.data[0]!.collectionId).toBeNull();
      expect(result.data[0]!.organizationId).toBe(1);
      expect(result.data[0]!.createdById).toBe(1);
      expect(result.data[0]!.entryCount).toBe(3);
    });
  });

  describe('findPaged', () => {
    it('returns a page with content, totalElements, page and size', async () => {
      mockService.findPaged.mockResolvedValue({
        content: [mockNotebookModel],
        totalElements: 5,
      });

      const result = await controller.findPaged(0, 20, ORG, mockUser);

      expect(mockService.findPaged).toHaveBeenCalledWith(ORG, BigInt(mockUser.id), 0, 20);
      expect(result.data).toHaveLength(1);
      expect(result.meta.totalElements).toBe(5);
      expect(result.meta.page).toBe(0);
      expect(result.meta.size).toBe(20);
    });
  });

  describe('findById', () => {
    it('returns a NotebookDto for a given ID', async () => {
      mockService.findById.mockResolvedValue(mockNotebookModel);

      const result = await controller.findById(5, ORG, mockUser);

      expect(mockService.findById).toHaveBeenCalledWith(5n, ORG, BigInt(mockUser.id));
      expect(result.id).toBe(5);
      expect(result.description).toBe('Expériences de bacteriologie 2024');
    });
  });

  describe('create', () => {
    it('creates a notebook and returns the DTO', async () => {
      const dto = {
        name: 'Cahier mycologie',
        description: 'Champignons 2024',
      } as any;
      mockService.create.mockResolvedValue({
        ...mockNotebookModel,
        name: 'Cahier mycologie',
      });

      const result = await controller.create(dto, ORG, mockUser);

      expect(mockService.create).toHaveBeenCalledWith(dto, ORG, BigInt(mockUser.id));
      expect(result.name).toBe('Cahier mycologie');
    });
  });

  describe('delete', () => {
    it('calls notebookService.delete with the correct arguments (void)', async () => {
      mockService.delete.mockResolvedValue(undefined);

      const result = await controller.delete(5, ORG, mockUser);

      expect(mockService.delete).toHaveBeenCalledWith(5n, ORG, BigInt(mockUser.id));
      expect(result).toBeUndefined();
    });
  });

  describe('restore', () => {
    it('restores a deleted notebook and returns the DTO', async () => {
      mockService.restore.mockResolvedValue(mockNotebookModel);

      const result = await controller.restore(5, ORG, mockUser);

      expect(mockService.restore).toHaveBeenCalledWith(5n, ORG, BigInt(mockUser.id));
      expect(result.id).toBe(5);
      expect(result.name).toBe('Cahier bacteriologie');
    });
  });

  describe('findAllEntries', () => {
    it('returns mapped entries with split tags for a given notebook', async () => {
      mockService.findAllEntries.mockResolvedValue([mockEntryModel]);

      const result = await controller.findAllEntries(5, ORG);

      expect(mockService.findAllEntries).toHaveBeenCalledWith(5n, ORG);
      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
      expect(result.data[0]!.id).toBe(15);
      expect(result.data[0]!.notebookId).toBe(5);
      expect(result.data[0]!.tags).toEqual(['bacterio', 'test']);
      expect(result.data[0]!.status).toBe('DRAFT');
    });
  });

  describe('findReviewQueue', () => {
    it('delegates to the service with the org + current user and maps entries (#482)', async () => {
      mockService.findReviewQueue.mockResolvedValue([{ ...mockEntryModel, status: 'IN_REVIEW' }]);

      const result = await controller.findReviewQueue(ORG, mockUser);

      expect(mockService.findReviewQueue).toHaveBeenCalledWith(ORG, BigInt(mockUser.id));
      expect(result.data).toHaveLength(1);
      expect(result.data[0]!.status).toBe('IN_REVIEW');
      expect(result.data[0]!.notebookId).toBe(5);
    });
  });

  describe('createEntry', () => {
    it('creates an entry in a notebook and returns the DTO', async () => {
      const dto = {
        title: 'Nouvelle expérience',
        content: 'Résultats en attente',
      } as any;
      mockService.createEntry.mockResolvedValue({
        ...mockEntryModel,
        title: 'Nouvelle expérience',
        tags: null,
      });

      const result = await controller.createEntry(5, dto, ORG, mockUser);

      expect(mockService.createEntry).toHaveBeenCalledWith(5n, dto, ORG, BigInt(mockUser.id));
      expect(result.title).toBe('Nouvelle expérience');
      expect(result.tags).toEqual([]);
    });
  });

  describe('deleteEntry', () => {
    it('calls notebookService.deleteEntry with the correct arguments (void)', async () => {
      mockService.deleteEntry.mockResolvedValue(undefined);

      const result = await controller.deleteEntry(5, 15, ORG, mockUser);

      expect(mockService.deleteEntry).toHaveBeenCalledWith(5n, 15n, ORG, BigInt(mockUser.id));
      expect(result).toBeUndefined();
    });
  });
});
