import { Test, type TestingModule } from '@nestjs/testing';

import { RequiresProTierGuard } from '../../auth/requires-pro-tier.guard';
import { CellCultureController } from './cell-culture.controller';
import { CellCultureService } from './cell-culture.service';

const mockUser = {
  id: '1',
  email: 'u@ols.fr',
  role: 'USER',
  isGuest: false,
} as any;

// The active OWNING lab the controller resolves via @CurrentOrg (AgDR-LOCAL-0038).
const mockOrgId = 1n;
// The acting user id the controller threads to the service (AgDR-LOCAL-0023 reads).
const USER_ID = BigInt(mockUser.id);

const mockCultureModel = {
  id: 10n,
  name: 'HeLa',
  species: 'Homo sapiens',
  strain: 'CCL-2',
  status: 'ACTIVE',
  passageNumber: 5,
  origin: 'ATCC',
  notes: 'Culture principale',
  confluencePercent: 80,
  nextPassageDate: new Date('2024-06-01'),
  flaskCount: 3,
  incubatorId: 2n,
  collectionId: null,
  organizationId: 1n,
  createdById: 1n,
  deletedAt: null,
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-02'),
  _count: { passages: 2, cryoSamples: 1 },
};

// Cryo/passage models are enriched by the service: culture name + (cryo) the
// resolved storageLocationName.
const mockCryoSampleModel = {
  id: 20n,
  cultureId: 10n,
  culture: { name: 'HeLa' },
  storageLocationId: 5n,
  storageLocationName: 'Congélateur A',
  frozenAt: new Date('2024-02-01'),
  frozenBy: 'Dr. Martin',
  cellCount: 1000000n,
  viability: 95.5,
  notes: 'Bon rendement',
  organizationId: 1n,
  createdById: 1n,
  createdAt: new Date('2024-02-01'),
  updatedAt: new Date('2024-02-01'),
};

const mockPassageModel = {
  id: 30n,
  cultureId: 10n,
  culture: { name: 'HeLa' },
  passageNumber: 6,
  date: new Date('2024-03-01'),
  mediumItemId: null,
  splitRatio: '1:3',
  notes: null,
  performedBy: 'Dr. Martin',
  organizationId: 1n,
  createdById: 1n,
  createdAt: new Date('2024-03-01'),
  updatedAt: new Date('2024-03-01'),
};

const mockMediumChangeModel = {
  id: 40n,
  cultureId: 10n,
  changedAt: new Date('2024-04-01'),
  mediumType: 'DMEM',
  volume: 10,
  performedBy: 'Dr. Dupont',
  notes: null,
  organizationId: 1n,
  createdById: 1n,
  createdAt: new Date('2024-04-01'),
  updatedAt: new Date('2024-04-01'),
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
  findAllCryoSamples: jest.fn(),
  searchCryoSamples: jest.fn(),
  findCryoSampleById: jest.fn(),
  createCryoSample: jest.fn(),
  updateCryoSample: jest.fn(),
  deleteCryoSample: jest.fn(),
  findAllPassages: jest.fn(),
  searchPassages: jest.fn(),
  findPassageById: jest.fn(),
  createPassage: jest.fn(),
  updatePassage: jest.fn(),
  deletePassage: jest.fn(),
  findAllMediumChanges: jest.fn(),
  createMediumChange: jest.fn(),
  updateMediumChange: jest.fn(),
  deleteMediumChange: jest.fn(),
};

async function buildController(): Promise<CellCultureController> {
  const module: TestingModule = await Test.createTestingModule({
    controllers: [CellCultureController],
    providers: [{ provide: CellCultureService, useValue: mockService }],
  })
    .overrideGuard(RequiresProTierGuard)
    .useValue({ canActivate: () => true })
    .compile();
  return module.get(CellCultureController);
}

describe('CellCultureController', () => {
  let controller: CellCultureController;

  beforeEach(async () => {
    jest.clearAllMocks();
    controller = await buildController();
  });

  describe('findAll', () => {
    it('returns an array of CellCultureDto mapped from the service', async () => {
      mockService.findAll.mockResolvedValue([mockCultureModel]);

      const result = await controller.findAll(mockOrgId, mockUser);

      expect(mockService.findAll).toHaveBeenCalledWith(mockOrgId, USER_ID);
      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
      expect(result.data[0]!.id).toBe(10);
      expect(result.data[0]!.name).toBe('HeLa');
      expect(result.data[0]!.incubatorId).toBe(2);
      expect(result.data[0]!.collectionId).toBeNull();
      expect(result.data[0]!.organizationId).toBe(1);
      expect(result.data[0]!.createdById).toBe(1);
    });
  });

  describe('findPaged', () => {
    it('returns a page with content, totalElements, page and size', async () => {
      mockService.findPaged.mockResolvedValue({
        content: [mockCultureModel],
        totalElements: 42,
      });

      const result = await controller.findPaged(2, 10, mockOrgId, mockUser);

      expect(mockService.findPaged).toHaveBeenCalledWith(mockOrgId, USER_ID, 2, 10);
      expect(result.data).toHaveLength(1);
      expect(result.meta.totalElements).toBe(42);
      expect(result.meta.page).toBe(2);
      expect(result.meta.size).toBe(10);
    });
  });

  describe('findById', () => {
    it('returns a CellCultureDto for a given ID', async () => {
      mockService.findById.mockResolvedValue(mockCultureModel);

      const result = await controller.findById(10, mockOrgId, mockUser);

      expect(mockService.findById).toHaveBeenCalledWith(10n, mockOrgId, USER_ID);
      expect(result.id).toBe(10);
      expect(result.species).toBe('Homo sapiens');
      expect(result.passageNumber).toBe(5);
    });
  });

  describe('create', () => {
    it('creates a culture and returns the DTO', async () => {
      const dto = { name: 'MCF-7', status: 'ACTIVE', passageNumber: 1 } as any;
      mockService.create.mockResolvedValue({
        ...mockCultureModel,
        name: 'MCF-7',
        passageNumber: 1,
      });

      const result = await controller.create(dto, mockOrgId, mockUser);

      expect(mockService.create).toHaveBeenCalledWith(dto, mockOrgId, BigInt(mockUser.id));
      expect(result.name).toBe('MCF-7');
      expect(result.passageNumber).toBe(1);
    });
  });

  describe('update', () => {
    it('updates a culture and returns the modified DTO', async () => {
      const dto = { passageNumber: 7 } as any;
      mockService.update.mockResolvedValue({
        ...mockCultureModel,
        passageNumber: 7,
      });

      const result = await controller.update(10, dto, mockOrgId, mockUser);

      expect(mockService.update).toHaveBeenCalledWith(10n, dto, mockOrgId, BigInt(mockUser.id));
      expect(result.passageNumber).toBe(7);
    });
  });

  describe('delete', () => {
    it('calls cellCultureService.delete with the correct arguments (void)', async () => {
      mockService.delete.mockResolvedValue(undefined);

      const result = await controller.delete(10, mockOrgId, mockUser);

      expect(mockService.delete).toHaveBeenCalledWith(10n, mockOrgId, BigInt(mockUser.id));
      expect(result).toBeUndefined();
    });
  });

  describe('restore', () => {
    it('restores a deleted culture and returns the DTO', async () => {
      mockService.restore.mockResolvedValue(mockCultureModel);

      const result = await controller.restore(10, mockOrgId, mockUser);

      expect(mockService.restore).toHaveBeenCalledWith(10n, mockOrgId, BigInt(mockUser.id));
      expect(result.id).toBe(10);
      expect(result.name).toBe('HeLa');
    });
  });

  describe('findAllCryoSamples', () => {
    it('returns cryo samples mapped for a culture', async () => {
      mockService.findAllCryoSamples.mockResolvedValue([mockCryoSampleModel]);

      const result = await controller.findAllCryoSamples(10, mockOrgId, mockUser);

      expect(mockService.findAllCryoSamples).toHaveBeenCalledWith(10n, mockOrgId, USER_ID);
      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
      expect(result.data[0]!.id).toBe(20);
      expect(result.data[0]!.cultureId).toBe(10);
      expect(result.data[0]!.storageLocationId).toBe(5);
      expect(result.data[0]!.cellCount).toBe(1000000);
    });
  });

  describe('createCryoSample', () => {
    it('creates a cryo sample and returns the DTO', async () => {
      const dto = { frozenBy: 'Dr. Martin', viability: 90 } as any;
      mockService.createCryoSample.mockResolvedValue({
        ...mockCryoSampleModel,
        viability: 90,
      });

      const result = await controller.createCryoSample(10, dto, mockOrgId, mockUser);

      expect(mockService.createCryoSample).toHaveBeenCalledWith(
        10n,
        dto,
        mockOrgId,
        BigInt(mockUser.id),
      );
      expect(result.viability).toBe(90);
    });
  });

  describe('findAllPassages', () => {
    it('returns passages mapped for a culture', async () => {
      mockService.findAllPassages.mockResolvedValue([mockPassageModel]);

      const result = await controller.findAllPassages(10, mockOrgId, mockUser);

      expect(mockService.findAllPassages).toHaveBeenCalledWith(10n, mockOrgId, USER_ID);
      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
      expect(result.data[0]!.id).toBe(30);
      expect(result.data[0]!.passageNumber).toBe(6);
      expect(result.data[0]!.splitRatio).toBe('1:3');
      expect(result.data[0]!.mediumItemId).toBeNull();
    });
  });

  describe('createMediumChange', () => {
    it('creates a medium change and returns the DTO', async () => {
      const dto = { mediumType: 'DMEM', volume: 10 } as any;
      mockService.createMediumChange.mockResolvedValue(mockMediumChangeModel);

      const result = await controller.createMediumChange(10, dto, mockOrgId, mockUser);

      expect(mockService.createMediumChange).toHaveBeenCalledWith(
        10n,
        dto,
        mockOrgId,
        BigInt(mockUser.id),
      );
      expect(result.id).toBe(40);
      expect(result.mediumType).toBe('DMEM');
      expect(result.performedBy).toBe('Dr. Dupont');
    });
  });
});
