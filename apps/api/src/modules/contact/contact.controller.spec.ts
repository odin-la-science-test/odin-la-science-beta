import { Test, type TestingModule } from '@nestjs/testing';

import { ContactController } from './contact.controller';
import { ContactService } from './contact.service';

const mockUser = {
  id: '1',
  email: 'u@ols.fr',
  role: 'STUDENT',
  isGuest: false,
} as any;

// The caller's active org passed by @CurrentOrgOptional (AgDR-LOCAL-0023); the
// controller normalises it into the `orgIds` list the service consumes.
const ORG = 10n;

function makeContact(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: BigInt(1),
    firstName: 'Alice',
    lastName: 'Dupont',
    email: 'alice@labo.fr',
    phone: null,
    organization: 'CNRS',
    jobTitle: 'Chercheuse',
    notes: null,
    favorite: false,
    collectionId: null,
    ownerId: BigInt(1),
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
    findById: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    toggleFavorite: jest.fn(),
    delete: jest.fn(),
    restore: jest.fn(),
  };

  const module: TestingModule = await Test.createTestingModule({
    controllers: [ContactController],
    providers: [{ provide: ContactService, useValue: mockService }],
  }).compile();

  return {
    controller: module.get<ContactController>(ContactController),
    service: mockService,
  };
}

describe('ContactController', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('findAll', () => {
    it('returns all contacts for the user', async () => {
      const { controller, service } = await buildController();
      service.findAllByOwner.mockResolvedValue([makeContact()]);

      const result = await controller.findAll(mockUser, ORG);

      expect(service.findAllByOwner).toHaveBeenCalledWith(BigInt('1'), [ORG]);
      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
      expect(result.data[0]!.firstName).toBe('Alice');
      expect(result.data[0]!.organization).toBe('CNRS');
    });

    it('passes an empty orgIds list for an org-less caller (guest — no TEAM inheritance)', async () => {
      const { controller, service } = await buildController();
      service.findAllByOwner.mockResolvedValue([]);

      await controller.findAll(mockUser, null);

      expect(service.findAllByOwner).toHaveBeenCalledWith(BigInt('1'), []);
    });
  });

  describe('findById', () => {
    it('returns the contact matching the ID', async () => {
      const { controller, service } = await buildController();
      service.findById.mockResolvedValue(makeContact({ id: BigInt(5), firstName: 'Bob' }));

      const result = await controller.findById(5, mockUser, ORG);

      expect(service.findById).toHaveBeenCalledWith(BigInt(5), BigInt('1'), [ORG]);
      expect(result.id).toBe(5);
      expect(result.firstName).toBe('Bob');
    });
  });

  describe('create', () => {
    it('creates a contact and returns the created DTO', async () => {
      const { controller, service } = await buildController();
      service.create.mockResolvedValue(makeContact({ firstName: 'Marc' }));
      const dto = { firstName: 'Marc', lastName: 'Leduc' } as any;

      const result = await controller.create(dto, mockUser, ORG);

      expect(service.create).toHaveBeenCalledWith(dto, BigInt('1'), [ORG]);
      expect(result.firstName).toBe('Marc');
    });
  });

  describe('toggleFavorite', () => {
    it('toggles the favorite flag and returns the updated contact', async () => {
      const { controller, service } = await buildController();
      service.toggleFavorite.mockResolvedValue(makeContact({ favorite: true }));

      const result = await controller.toggleFavorite(1, mockUser);

      expect(service.toggleFavorite).toHaveBeenCalledWith(BigInt(1), BigInt('1'));
      expect(result.favorite).toBe(true);
    });
  });

  describe('delete', () => {
    it('calls the delete service with the correct identifiers', async () => {
      const { controller, service } = await buildController();
      service.delete.mockResolvedValue(undefined);

      await controller.delete(3, mockUser, ORG);

      expect(service.delete).toHaveBeenCalledWith(BigInt(3), BigInt('1'), [ORG]);
    });
  });

  describe('restore', () => {
    it('restores the deleted contact and returns the DTO', async () => {
      const { controller, service } = await buildController();
      service.restore.mockResolvedValue(makeContact({ firstName: 'Alice' }));

      const result = await controller.restore(1, mockUser);

      expect(service.restore).toHaveBeenCalledWith(BigInt(1), BigInt('1'));
      expect(result.firstName).toBe('Alice');
    });
  });
});
