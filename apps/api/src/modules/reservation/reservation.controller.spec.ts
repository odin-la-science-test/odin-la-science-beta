import { Test, type TestingModule } from '@nestjs/testing';

import { ReservationController } from './reservation.controller';
import { ReservationService } from './reservation.service';

const mockUser = {
  id: '1',
  email: 'u@ols.fr',
  role: 'STUDENT',
  isGuest: false,
} as any;

// The caller's active org passed by @CurrentOrgOptional (AgDR-LOCAL-0023); the
// controller normalises it into the `orgIds` list the service consumes.
const ORG = 10n;

function makeReservation(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: BigInt(1),
    equipmentId: BigInt(5),
    startDate: new Date('2024-06-01'),
    endDate: new Date('2024-06-02'),
    status: 'PENDING',
    purpose: 'Culture bactérienne',
    notes: null,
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
    confirm: jest.fn(),
    cancel: jest.fn(),
    batchDelete: jest.fn(),
    delete: jest.fn(),
    restore: jest.fn(),
  };

  const module: TestingModule = await Test.createTestingModule({
    controllers: [ReservationController],
    providers: [{ provide: ReservationService, useValue: mockService }],
  }).compile();

  return {
    controller: module.get<ReservationController>(ReservationController),
    service: mockService,
  };
}

describe('ReservationController', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('findAll', () => {
    it('returns all reservations for the user', async () => {
      const { controller, service } = await buildController();
      service.findAllByOwner.mockResolvedValue([makeReservation()]);

      const result = await controller.findAll(mockUser, ORG);

      expect(service.findAllByOwner).toHaveBeenCalledWith(BigInt('1'), [ORG]);
      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
      expect(result.data[0]!.status).toBe('PENDING');
      expect(result.data[0]!.equipmentId).toBe(5);
    });
  });

  describe('findById', () => {
    it('returns the reservation matching the ID', async () => {
      const { controller, service } = await buildController();
      service.findById.mockResolvedValue(makeReservation({ id: BigInt(3), status: 'CONFIRMED' }));

      const result = await controller.findById(3, mockUser, ORG);

      expect(service.findById).toHaveBeenCalledWith(BigInt(3), BigInt('1'), [ORG]);
      expect(result.id).toBe(3);
      expect(result.status).toBe('CONFIRMED');
    });
  });

  describe('create', () => {
    it('creates a reservation and returns the created DTO', async () => {
      const { controller, service } = await buildController();
      service.create.mockResolvedValue(makeReservation({ purpose: 'Test fermentation' }));
      const dto = {
        equipmentId: 5,
        startDate: new Date('2024-06-01'),
        endDate: new Date('2024-06-02'),
      } as any;

      const result = await controller.create(dto, mockUser, ORG);

      expect(service.create).toHaveBeenCalledWith(dto, BigInt('1'), [ORG]);
      expect(result.purpose).toBe('Test fermentation');
    });
  });

  describe('confirm', () => {
    it('confirms a reservation and returns the DTO with status CONFIRMED', async () => {
      const { controller, service } = await buildController();
      service.confirm.mockResolvedValue(makeReservation({ status: 'CONFIRMED' }));

      const result = await controller.confirm(1, mockUser);

      expect(service.confirm).toHaveBeenCalledWith(BigInt(1), BigInt('1'));
      expect(result.status).toBe('CONFIRMED');
    });
  });

  describe('cancel', () => {
    it('cancels a reservation and returns the DTO with status CANCELLED', async () => {
      const { controller, service } = await buildController();
      service.cancel.mockResolvedValue(makeReservation({ status: 'CANCELLED' }));

      const result = await controller.cancel(1, mockUser);

      expect(service.cancel).toHaveBeenCalledWith(BigInt(1), BigInt('1'));
      expect(result.status).toBe('CANCELLED');
    });
  });

  describe('batchDelete', () => {
    it('deletes multiple reservations and returns the deleted count', async () => {
      const { controller, service } = await buildController();
      service.batchDelete.mockResolvedValue(3);
      const dto = { ids: [1, 2, 3] } as any;

      const result = await controller.batchDelete(dto, mockUser);

      expect(service.batchDelete).toHaveBeenCalledWith(
        [BigInt(1), BigInt(2), BigInt(3)],
        BigInt('1'),
        BigInt('1'),
      );
      expect(result).toEqual({ deleted: 3 });
    });
  });
});
