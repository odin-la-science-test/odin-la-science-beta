import { Test, type TestingModule } from '@nestjs/testing';

import { ReferenceService } from './reference.service';
import { ReferenceCollectionsController } from './reference-collections.controller';

const mockUser = {
  id: '1',
  email: 'u@ols.fr',
  role: 'STUDENT',
  isGuest: false,
} as any;

const mockCollection = {
  id: BigInt(3),
  name: 'Articles mycologie 2024',
  ownerId: BigInt(1),
  _count: { items: 2 },
} as any;

const mockRef = {
  id: BigInt(1),
  title: 'Introduction a la mycologie',
  authors: 'Dupont J.',
  journal: 'Mycologia',
  year: 2023,
  doi: null,
  abstractText: null,
  type: 'ARTICLE',
  tags: null,
  pdfUrl: null,
  notes: null,
  collectionId: BigInt(3),
  ownerId: BigInt(1),
  deletedAt: null,
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
} as any;

async function buildController(): Promise<{
  controller: ReferenceCollectionsController;
  service: jest.Mocked<ReferenceService>;
}> {
  const service: jest.Mocked<ReferenceService> = {
    findAllCollections: jest.fn(),
    searchCollections: jest.fn(),
    findCollectionById: jest.fn(),
    createCollection: jest.fn(),
    updateCollection: jest.fn(),
    deleteCollection: jest.fn(),
    getCollectionItems: jest.fn(),
    addItemToCollection: jest.fn(),
    removeItemFromCollectionByReferenceId: jest.fn(),
    findAll: jest.fn(),
    findById: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    restore: jest.fn(),
  } as any;

  const module: TestingModule = await Test.createTestingModule({
    controllers: [ReferenceCollectionsController],
    providers: [{ provide: ReferenceService, useValue: service }],
  }).compile();

  return { controller: module.get(ReferenceCollectionsController), service };
}

describe('ReferenceCollectionsController', () => {
  let controller: ReferenceCollectionsController;
  let service: jest.Mocked<ReferenceService>;

  beforeEach(async () => {
    jest.clearAllMocks();
    ({ controller, service } = await buildController());
  });

  it("findAll — returns all the user's collections", async () => {
    service.findAllCollections.mockResolvedValue([mockCollection]);

    const result = await controller.findAll(mockUser);

    expect(service.findAllCollections).toHaveBeenCalledWith(BigInt('1'));
    expect(result.data).toHaveLength(1);
    expect(result.meta.total).toBe(1);
    expect(result.data[0]!.name).toBe('Articles mycologie 2024');
  });

  it('findById — returns a collection by ID', async () => {
    service.findCollectionById.mockResolvedValue(mockCollection);

    const result = await controller.findById(3, mockUser);

    expect(service.findCollectionById).toHaveBeenCalledWith(BigInt(3), BigInt('1'));
    expect(result.id).toBe(3);
  });

  it('create — creates a collection and returns the DTO', async () => {
    service.createCollection.mockResolvedValue(mockCollection);

    const dto = { name: 'Articles mycologie 2024' } as any;
    const result = await controller.create(dto, mockUser);

    expect(service.createCollection).toHaveBeenCalledWith(dto, BigInt('1'));
    expect(result.name).toBe('Articles mycologie 2024');
  });

  it('getItems — returns the references of a collection', async () => {
    service.getCollectionItems.mockResolvedValue([mockRef]);

    const result = await controller.getItems(3, mockUser);

    expect(service.getCollectionItems).toHaveBeenCalledWith(BigInt(3), BigInt('1'));
    expect(result.data).toHaveLength(1);
    expect(result.meta.total).toBe(1);
    expect(result.data[0]!.title).toBe('Introduction a la mycologie');
  });

  it('addItem — adds a reference to the collection', async () => {
    service.addItemToCollection.mockResolvedValue(undefined as any);

    const result = await controller.addItem(3, 1, mockUser);

    expect(service.addItemToCollection).toHaveBeenCalledWith(BigInt(3), BigInt(1), BigInt('1'));
    expect(result).toBeUndefined();
  });

  it('delete — deletes a collection and returns nothing', async () => {
    service.deleteCollection.mockResolvedValue(undefined as any);

    const result = await controller.delete(3, mockUser);

    expect(service.deleteCollection).toHaveBeenCalledWith(BigInt(3), BigInt('1'));
    expect(result).toBeUndefined();
  });
});
