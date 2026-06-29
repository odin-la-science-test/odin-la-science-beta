import { Test, type TestingModule } from '@nestjs/testing';

import { CalendarController } from './calendar.controller';
import { CalendarService } from './calendar.service';

const mockUser = {
  id: '1',
  email: 'u@ols.fr',
  role: 'STUDENT',
  isGuest: false,
} as any;

function makeEvent(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: BigInt(1),
    title: 'Reunion equipe labo',
    description: null,
    startAt: new Date('2024-06-01T09:00:00Z'),
    endAt: new Date('2024-06-01T10:00:00Z'),
    allDay: false,
    location: null,
    color: '#3B82F6',
    recurrence: 'NONE',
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
    findByRange: jest.fn(),
    search: jest.fn(),
    searchPaged: jest.fn(),
    findById: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    restore: jest.fn(),
  };

  const module: TestingModule = await Test.createTestingModule({
    controllers: [CalendarController],
    providers: [{ provide: CalendarService, useValue: mockService }],
  }).compile();

  return {
    controller: module.get<CalendarController>(CalendarController),
    service: mockService,
  };
}

describe('CalendarController', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('findAll', () => {
    it('returns all events for the user', async () => {
      const { controller, service } = await buildController();
      service.findAllByOwner.mockResolvedValue([makeEvent()]);

      const result = await controller.findAll(mockUser);

      expect(service.findAllByOwner).toHaveBeenCalledWith(BigInt('1'));
      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
      expect(result.data[0]!.title).toBe('Reunion equipe labo');
    });
  });

  describe('findPaged', () => {
    it('returns the requested page with pagination metadata', async () => {
      const { controller, service } = await buildController();
      service.findPagedByOwner.mockResolvedValue({
        content: [makeEvent()],
        totalElements: 3,
      });

      const result = await controller.findPaged(0, 10, mockUser);

      expect(service.findPagedByOwner).toHaveBeenCalledWith(BigInt('1'), 0, 10);
      expect(result.meta.totalElements).toBe(3);
      expect(result.meta.page).toBe(0);
      expect(result.meta.size).toBe(10);
      expect(result.data).toHaveLength(1);
    });
  });

  describe('findByRange', () => {
    it('returns the events in the specified date range', async () => {
      const { controller, service } = await buildController();
      service.findByRange.mockResolvedValue([makeEvent()]);
      const start = '2024-06-01';
      const end = '2024-06-30';

      const result = await controller.findByRange(start, end, mockUser);

      expect(service.findByRange).toHaveBeenCalledWith(BigInt('1'), new Date(start), new Date(end));
      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
    });
  });

  describe('create', () => {
    it('creates an event and returns the created DTO', async () => {
      const { controller, service } = await buildController();
      service.create.mockResolvedValue(makeEvent({ title: 'Conf mycologie' }));
      const dto = {
        title: 'Conf mycologie',
        startAt: new Date('2024-07-01'),
        allDay: false,
        color: '#3B82F6',
        recurrence: 'NONE',
      } as any;

      const result = await controller.create(dto, mockUser);

      expect(service.create).toHaveBeenCalledWith(dto, BigInt('1'));
      expect(result.title).toBe('Conf mycologie');
    });
  });

  describe('delete', () => {
    it('calls the delete service with the correct identifiers', async () => {
      const { controller, service } = await buildController();
      service.delete.mockResolvedValue(undefined);

      await controller.delete(2, mockUser);

      expect(service.delete).toHaveBeenCalledWith(BigInt(2), BigInt('1'));
    });
  });

  describe('restore', () => {
    it('restores a deleted event and returns the restored DTO', async () => {
      const { controller, service } = await buildController();
      service.restore.mockResolvedValue(makeEvent({ id: BigInt(8), title: 'Evenement restaure' }));

      const result = await controller.restore(8, mockUser);

      expect(service.restore).toHaveBeenCalledWith(BigInt(8), BigInt('1'));
      expect(result.id).toBe(8);
      expect(result.title).toBe('Evenement restaure');
    });
  });
});
