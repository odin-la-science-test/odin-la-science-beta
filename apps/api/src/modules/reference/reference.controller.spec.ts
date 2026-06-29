import { Test, type TestingModule } from '@nestjs/testing';

import { DoiLookupService } from '../../common/doi/doi-lookup.service';
import { ReferenceController } from './reference.controller';
import { ReferenceService } from './reference.service';

const mockUser = {
  id: '1',
  email: 'u@ols.fr',
  role: 'STUDENT',
  isGuest: false,
} as any;

// The caller's active org passed by @CurrentOrgOptional (AgDR-LOCAL-0023); the
// controller normalises it into the `orgIds` list the service consumes.
const ORG = 10n;

const mockRef = {
  id: BigInt(1),
  title: 'Introduction a la mycologie',
  authors: 'Dupont J.',
  journal: 'Mycologia',
  year: 2023,
  doi: '10.1234/myco.2023',
  abstractText: null,
  type: 'ARTICLE',
  tags: 'champignons,mycologie',
  pdfUrl: null,
  notes: null,
  collectionId: null,
  ownerId: BigInt(1),
  deletedAt: null,
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
} as any;

async function buildController(): Promise<{
  controller: ReferenceController;
  service: jest.Mocked<ReferenceService>;
}> {
  const service: jest.Mocked<ReferenceService> = {
    findAll: jest.fn(),
    findPaged: jest.fn(),
    search: jest.fn(),
    searchPaged: jest.fn(),
    findById: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    restore: jest.fn(),
    findAllCollections: jest.fn(),
    searchCollections: jest.fn(),
    findCollectionById: jest.fn(),
    createCollection: jest.fn(),
    updateCollection: jest.fn(),
    deleteCollection: jest.fn(),
    getCollectionItems: jest.fn(),
    addItemToCollection: jest.fn(),
    removeItemFromCollectionByReferenceId: jest.fn(),
  } as any;

  const module: TestingModule = await Test.createTestingModule({
    controllers: [ReferenceController],
    providers: [
      { provide: ReferenceService, useValue: service },
      // DoiLookupService is the controller's 2nd dep (resolveDoi, AgDR-LOCAL-0019 / #286);
      // a stub keeps these ReferenceService-focused unit tests isolated.
      { provide: DoiLookupService, useValue: { resolve: jest.fn() } },
    ],
  }).compile();

  return { controller: module.get(ReferenceController), service };
}

describe('ReferenceController', () => {
  let controller: ReferenceController;
  let service: jest.Mocked<ReferenceService>;

  beforeEach(async () => {
    jest.clearAllMocks();
    ({ controller, service } = await buildController());
  });

  it("findAll — returns all the user's references", async () => {
    service.findAll.mockResolvedValue([mockRef]);

    const result = await controller.findAll(mockUser, ORG);

    expect(service.findAll).toHaveBeenCalledWith(BigInt('1'), [ORG]);
    expect(result.data).toHaveLength(1);
    expect(result.meta.total).toBe(1);
    expect(result.data[0]!.title).toBe('Introduction a la mycologie');
  });

  it('findById — returns the requested reference', async () => {
    service.findById.mockResolvedValue(mockRef);

    const result = await controller.findById(1, mockUser, ORG);

    expect(service.findById).toHaveBeenCalledWith(BigInt(1), BigInt('1'), [ORG]);
    expect(result.id).toBe(1);
    expect(result.doi).toBe('10.1234/myco.2023');
  });

  it('create — creates a reference and returns the DTO', async () => {
    service.create.mockResolvedValue(mockRef);

    const dto = {
      title: 'Introduction a la mycologie',
      type: 'ARTICLE',
    } as any;
    const result = await controller.create(dto, mockUser, ORG);

    expect(service.create).toHaveBeenCalledWith(dto, BigInt('1'), [ORG]);
    expect(result.title).toBe('Introduction a la mycologie');
  });

  it('search — searches for references with the query', async () => {
    service.search.mockResolvedValue([mockRef]);

    const result = await controller.search('mycologie', mockUser, ORG);

    expect(service.search).toHaveBeenCalledWith(BigInt('1'), [ORG], 'mycologie');
    expect(result.data).toHaveLength(1);
    expect(result.meta.total).toBe(1);
  });

  it('delete — deletes a reference and returns nothing', async () => {
    service.delete.mockResolvedValue(undefined as any);

    const result = await controller.delete(1, mockUser, ORG);

    expect(service.delete).toHaveBeenCalledWith(BigInt(1), BigInt('1'), [ORG]);
    expect(result).toBeUndefined();
  });

  it('restore — restores a deleted reference', async () => {
    service.restore.mockResolvedValue(mockRef);

    const result = await controller.restore(1, mockUser);

    expect(service.restore).toHaveBeenCalledWith(BigInt(1), BigInt('1'));
    expect(result.id).toBe(1);
  });
});
