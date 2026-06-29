import { Test, type TestingModule } from '@nestjs/testing';

import { RequiresProTierGuard } from '../../auth/requires-pro-tier.guard';
import { EquipmentController } from './equipment.controller';
import { EquipmentService } from './equipment.service';

const mockUser = {
  id: '1',
  email: 'u@ols.fr',
  role: 'USER',
  isGuest: false,
} as any;

const ORG = 1n;
// The acting user id the controller threads to the service (AgDR-LOCAL-0023 reads).
const USER_ID = BigInt(mockUser.id);

function makeEquipment(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: BigInt(1),
    name: 'Microscope Zeiss',
    type: 'MICROSCOPE',
    brand: 'Zeiss',
    model: 'Axio',
    serialNumber: 'SN-001',
    status: 'OPERATIONAL',
    nextMaintenanceDate: null,
    locationId: null,
    notes: null,
    collectionId: null,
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
    findById: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    restore: jest.fn(),
    computeLocationFullPath: jest.fn().mockResolvedValue({ fullPath: null, fullPathNames: null }),
  };

  const module: TestingModule = await Test.createTestingModule({
    controllers: [EquipmentController],
    providers: [{ provide: EquipmentService, useValue: mockService }],
  })
    .overrideGuard(RequiresProTierGuard)
    .useValue({ canActivate: () => true })
    .compile();

  return {
    controller: module.get<EquipmentController>(EquipmentController),
    service: mockService,
  };
}

describe('EquipmentController', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('findAll', () => {
    it('returns all equipment for the user', async () => {
      const { controller, service } = await buildController();
      service.findAll.mockResolvedValue([makeEquipment()]);

      const result = await controller.findAll(ORG, mockUser);

      expect(service.findAll).toHaveBeenCalledWith(ORG, USER_ID);
      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
      expect(result.data[0]!.name).toBe('Microscope Zeiss');
      expect(result.data[0]!.status).toBe('OPERATIONAL');
    });
  });

  describe('findById', () => {
    it('returns the equipment matching the ID', async () => {
      const { controller, service } = await buildController();
      service.findById.mockResolvedValue(makeEquipment({ id: BigInt(7), name: 'Centrifugeuse' }));

      const result = await controller.findById(7, ORG, mockUser);

      expect(service.findById).toHaveBeenCalledWith(BigInt(7), ORG, USER_ID);
      expect(result.id).toBe(7);
      expect(result.name).toBe('Centrifugeuse');
    });
  });

  describe('create', () => {
    it('creates equipment and returns the created DTO', async () => {
      const { controller, service } = await buildController();
      service.create.mockResolvedValue(makeEquipment({ name: 'Autoclave' }));
      const dto = { name: 'Autoclave', status: 'OPERATIONAL' } as any;

      const result = await controller.create(dto, ORG, mockUser);

      expect(service.create).toHaveBeenCalledWith(dto, ORG, BigInt('1'));
      expect(result.name).toBe('Autoclave');
    });
  });

  describe('update', () => {
    it('updates the equipment and returns the updated DTO', async () => {
      const { controller, service } = await buildController();
      service.update.mockResolvedValue(makeEquipment({ status: 'MAINTENANCE' }));
      const dto = { status: 'MAINTENANCE' } as any;

      const result = await controller.update(1, dto, ORG, mockUser);

      expect(service.update).toHaveBeenCalledWith(BigInt(1), dto, ORG, BigInt('1'));
      expect(result.status).toBe('MAINTENANCE');
    });
  });

  describe('delete', () => {
    it('calls the delete service with the correct identifiers', async () => {
      const { controller, service } = await buildController();
      service.delete.mockResolvedValue(undefined);

      await controller.delete(2, ORG, mockUser);

      expect(service.delete).toHaveBeenCalledWith(BigInt(2), ORG, BigInt('1'));
    });
  });

  describe('restore', () => {
    it('restores the deleted equipment and returns the DTO', async () => {
      const { controller, service } = await buildController();
      service.restore.mockResolvedValue(makeEquipment({ name: 'Microscope Zeiss' }));

      const result = await controller.restore(1, ORG, mockUser);

      expect(service.restore).toHaveBeenCalledWith(BigInt(1), ORG, BigInt('1'));
      expect(result.name).toBe('Microscope Zeiss');
    });
  });
});
