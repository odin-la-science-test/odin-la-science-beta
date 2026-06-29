import { Test, type TestingModule } from '@nestjs/testing';

import { RequiresProTierGuard } from '../../auth/requires-pro-tier.guard';
import { SupplierController } from './supplier.controller';
import { SupplierService } from './supplier.service';

const mockUser = {
  id: '1',
  email: 'u@ols.fr',
  role: 'USER',
  isGuest: false,
} as any;

function makeSupplier(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: BigInt(1),
    name: 'BioSupplies SARL',
    siret: '12345678901234',
    website: null,
    address: null,
    phone: null,
    email: 'contact@biosupplies.fr',
    paymentTerms: null,
    deliveryDelay: null,
    notes: null,
    collectionId: null,
    organizationId: BigInt(1),
    createdById: BigInt(1),
    deletedAt: null,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
    ...overrides,
  };
}

function makeContact(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: BigInt(10),
    supplierId: BigInt(1),
    name: 'Alice Dupont',
    email: 'alice@biosupplies.fr',
    phone: null,
    role: 'Commercial',
    organizationId: BigInt(1),
    createdById: BigInt(1),
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
    ...overrides,
  };
}

async function buildController() {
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
    findAllContacts: jest.fn(),
    createContact: jest.fn(),
    deleteContact: jest.fn(),
  };

  const module: TestingModule = await Test.createTestingModule({
    controllers: [SupplierController],
    providers: [{ provide: SupplierService, useValue: mockService }],
  })
    .overrideGuard(RequiresProTierGuard)
    .useValue({ canActivate: () => true })
    .compile();

  return {
    controller: module.get<SupplierController>(SupplierController),
    service: mockService,
  };
}

describe('SupplierController', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('findAll', () => {
    it('returns all suppliers for the user', async () => {
      const { controller, service } = await buildController();
      service.findAll.mockResolvedValue([makeSupplier()]);

      const result = await controller.findAll(1n, mockUser);

      expect(service.findAll).toHaveBeenCalledWith(1n, BigInt('1'));
      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
      expect(result.data[0]!.name).toBe('BioSupplies SARL');
    });
  });

  describe('findById', () => {
    it('returns the supplier matching the ID', async () => {
      const { controller, service } = await buildController();
      service.findById.mockResolvedValue(makeSupplier({ id: BigInt(4), name: 'ChimioLab SAS' }));

      const result = await controller.findById(4, 1n, mockUser);

      expect(service.findById).toHaveBeenCalledWith(BigInt(4), 1n, BigInt('1'));
      expect(result.id).toBe(4);
      expect(result.name).toBe('ChimioLab SAS');
    });
  });

  describe('create', () => {
    it('creates a supplier and returns the created DTO', async () => {
      const { controller, service } = await buildController();
      service.create.mockResolvedValue(makeSupplier({ name: 'Nouveau fournisseur' }));
      const dto = { name: 'Nouveau fournisseur', email: 'info@new.fr' } as any;

      const result = await controller.create(dto, 1n, mockUser);

      expect(service.create).toHaveBeenCalledWith(dto, 1n, BigInt('1'));
      expect(result.name).toBe('Nouveau fournisseur');
    });
  });

  describe('delete', () => {
    it('soft-deletes a supplier and returns nothing', async () => {
      const { controller, service } = await buildController();
      service.delete.mockResolvedValue(undefined);

      await controller.delete(2, 1n, mockUser);

      expect(service.delete).toHaveBeenCalledWith(BigInt(2), 1n, BigInt('1'));
    });
  });

  describe('findAllContacts', () => {
    it('returns the contacts for the requested supplier', async () => {
      const { controller, service } = await buildController();
      service.findAllContacts.mockResolvedValue([makeContact()]);

      const result = await controller.findAllContacts(1, 1n);

      expect(service.findAllContacts).toHaveBeenCalledWith(BigInt(1), 1n);
      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
      expect(result.data[0]!.name).toBe('Alice Dupont');
    });
  });

  describe('createContact', () => {
    it('creates a contact for a supplier and returns the created DTO', async () => {
      const { controller, service } = await buildController();
      service.createContact.mockResolvedValue(makeContact({ name: 'Bob Martin' }));
      const dto = {
        name: 'Bob Martin',
        email: 'bob@biosupplies.fr',
        role: 'Technicien',
      } as any;

      const result = await controller.createContact(1, dto, 1n, mockUser);

      expect(service.createContact).toHaveBeenCalledWith(BigInt(1), dto, 1n, BigInt('1'));
      expect(result.name).toBe('Bob Martin');
    });
  });
});
