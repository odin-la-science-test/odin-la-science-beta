import { Test, type TestingModule } from '@nestjs/testing';

import { NoteController } from './note.controller';
import { NoteService } from './note.service';

const mockUser = {
  id: '1',
  email: 'u@ols.fr',
  role: 'STUDENT',
  isGuest: false,
} as any;

// The caller's active org passed by @CurrentOrgOptional (AgDR-LOCAL-0023); the
// controller normalises it into the `orgIds` list the service consumes.
const ORG = 10n;

const mockNoteModel = {
  id: 3n,
  title: 'Protocole de culture',
  content: 'Contenu de la note',
  color: '#FFD700',
  pinned: false,
  tags: 'culture,protocole',
  imageFilename: null,
  imageOriginalName: null,
  imageContentType: null,
  collectionId: null,
  ownerId: 1n,
  createdAt: new Date('2024-01-15'),
  updatedAt: new Date('2024-01-16'),
};

const mockService = {
  findAllByOwner: jest.fn(),
  findPagedByOwner: jest.fn(),
  search: jest.fn(),
  searchPaged: jest.fn(),
  searchByTags: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  togglePin: jest.fn(),
  uploadImage: jest.fn(),
  openImageStream: jest.fn(),
  deleteImage: jest.fn(),
  delete: jest.fn(),
  restore: jest.fn(),
};

async function buildController(): Promise<NoteController> {
  const module: TestingModule = await Test.createTestingModule({
    controllers: [NoteController],
    providers: [{ provide: NoteService, useValue: mockService }],
  }).compile();
  return module.get(NoteController);
}

describe('NoteController', () => {
  let controller: NoteController;

  beforeEach(async () => {
    jest.clearAllMocks();
    controller = await buildController();
  });

  describe('findAll', () => {
    it('returns an array of NoteDto with split tags from the service', async () => {
      mockService.findAllByOwner.mockResolvedValue([mockNoteModel]);

      const result = await controller.findAll(mockUser, ORG);

      expect(mockService.findAllByOwner).toHaveBeenCalledWith(BigInt(mockUser.id), [ORG]);
      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
      expect(result.data[0]!.id).toBe(3);
      expect(result.data[0]!.title).toBe('Protocole de culture');
      expect(result.data[0]!.tags).toEqual(['culture', 'protocole']);
      expect(result.data[0]!.collectionId).toBeNull();
    });
  });

  describe('findById', () => {
    it('returns a NoteDto for a given ID', async () => {
      mockService.findById.mockResolvedValue(mockNoteModel);

      const result = await controller.findById(3, mockUser, ORG);

      expect(mockService.findById).toHaveBeenCalledWith(3n, BigInt(mockUser.id), [ORG]);
      expect(result.id).toBe(3);
      expect(result.color).toBe('#FFD700');
      expect(result.pinned).toBe(false);
    });
  });

  describe('findPaged', () => {
    it('returns a page with content, totalElements, page and size', async () => {
      mockService.findPagedByOwner.mockResolvedValue({
        content: [mockNoteModel],
        totalElements: 15,
      });

      const result = await controller.findPaged(1, 10, mockUser, ORG);

      expect(mockService.findPagedByOwner).toHaveBeenCalledWith(BigInt(mockUser.id), [ORG], 1, 10);
      expect(result.data).toHaveLength(1);
      expect(result.meta.totalElements).toBe(15);
      expect(result.meta.page).toBe(1);
      expect(result.meta.size).toBe(10);
    });
  });

  describe('search', () => {
    it('delegates to the service and returns matching notes', async () => {
      mockService.search.mockResolvedValue([mockNoteModel]);

      const result = await controller.search('protocole', mockUser, ORG);

      expect(mockService.search).toHaveBeenCalledWith(BigInt(mockUser.id), [ORG], 'protocole');
      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
      expect(result.data[0]!.title).toBe('Protocole de culture');
    });
  });

  describe('searchByTags', () => {
    it('filters by tags and returns matching notes', async () => {
      mockService.searchByTags.mockResolvedValue([mockNoteModel]);

      const result = await controller.searchByTags('culture', mockUser, ORG);

      expect(mockService.searchByTags).toHaveBeenCalledWith(BigInt(mockUser.id), [ORG], 'culture');
      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
      expect(result.data[0]!.tags).toContain('culture');
    });
  });

  describe('create', () => {
    it('creates a note and returns the DTO', async () => {
      const dto = { title: 'Nouvelle note', content: 'Contenu' } as any;
      mockService.create.mockResolvedValue({
        ...mockNoteModel,
        title: 'Nouvelle note',
        tags: null,
      });

      const result = await controller.create(dto, mockUser, ORG);

      expect(mockService.create).toHaveBeenCalledWith(dto, BigInt(mockUser.id), [ORG]);
      expect(result.title).toBe('Nouvelle note');
      expect(result.tags).toEqual([]);
    });
  });

  // Regression for #17: PUT and PATCH must be SEPARATE handlers — stacking
  // @Put(':id') + @Patch(':id') on one method only registered PUT, so PATCH
  // returned 404. Both delegate to the same service.update call.
  describe('update (PUT) / patch (PATCH)', () => {
    it('update delegates to noteService.update and returns the DTO', async () => {
      const dto = { title: 'Renommée' } as any;
      mockService.update.mockResolvedValue({
        ...mockNoteModel,
        title: 'Renommée',
      });

      const result = await controller.update(3, dto, mockUser, ORG);

      expect(mockService.update).toHaveBeenCalledWith(3n, dto, BigInt(mockUser.id), [ORG]);
      expect(result.title).toBe('Renommée');
    });

    it('exposes a distinct patch handler that delegates identically', async () => {
      const dto = { title: 'Patchée' } as any;
      mockService.update.mockResolvedValue({
        ...mockNoteModel,
        title: 'Patchée',
      });

      expect(typeof controller.patch).toBe('function');
      const result = await controller.patch(3, dto, mockUser, ORG);

      expect(mockService.update).toHaveBeenCalledWith(3n, dto, BigInt(mockUser.id), [ORG]);
      expect(result.title).toBe('Patchée');
    });
  });

  describe('togglePin', () => {
    it('toggles the pinned status and returns the updated DTO', async () => {
      mockService.togglePin.mockResolvedValue({
        ...mockNoteModel,
        pinned: true,
      });

      const result = await controller.togglePin(3, mockUser);

      expect(mockService.togglePin).toHaveBeenCalledWith(3n, BigInt(mockUser.id));
      expect(result.pinned).toBe(true);
    });
  });

  describe('delete', () => {
    it('calls noteService.delete with the correct arguments (void)', async () => {
      mockService.delete.mockResolvedValue(undefined);

      const result = await controller.delete(3, mockUser, ORG);

      expect(mockService.delete).toHaveBeenCalledWith(3n, BigInt(mockUser.id), [ORG]);
      expect(result).toBeUndefined();
    });
  });

  describe('restore', () => {
    it('restores a deleted note and returns the DTO', async () => {
      mockService.restore.mockResolvedValue(mockNoteModel);

      const result = await controller.restore(3, mockUser);

      expect(mockService.restore).toHaveBeenCalledWith(3n, BigInt(mockUser.id));
      expect(result.id).toBe(3);
      expect(result.title).toBe('Protocole de culture');
    });
  });
});
