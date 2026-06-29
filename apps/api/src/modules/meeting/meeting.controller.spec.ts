import { Test, type TestingModule } from '@nestjs/testing';

import { MeetingController } from './meeting.controller';
import { MeetingService } from './meeting.service';

const mockUser = {
  id: '1',
  email: 'u@ols.fr',
  role: 'USER',
  isGuest: false,
} as any;

// The caller's active org passed by @CurrentOrgOptional (AgDR-LOCAL-0023); the
// controller normalises it into the `orgIds` list the service consumes.
const ORG = 10n;

const mockMeetingModel = {
  id: 7n,
  title: 'Réunion de labo mensuelle',
  description: 'Point mensuel sur les avancées',
  date: new Date('2024-05-15'),
  startTime: '14:00',
  endTime: '15:30',
  duration: 90,
  location: 'Salle B',
  organizerId: 1n,
  participantIds: [1n, 2n, 3n],
  status: 'SCHEDULED',
  notes: null,
  collectionId: null,
  ownerId: 1n,
  createdAt: new Date('2024-04-01'),
  updatedAt: new Date('2024-04-01'),
};

const mockService = {
  findAllByOwner: jest.fn(),
  findPagedByOwner: jest.fn(),
  search: jest.fn(),
  searchPaged: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  restore: jest.fn(),
  // organizer/participant ids -> display names (batched join). jest.clearAllMocks
  // resets calls but not implementations, so this default survives each test.
  resolveUserNames: jest.fn().mockResolvedValue(
    new Map([
      ['1', 'Alice Smith'],
      ['2', 'Bob Martin'],
      ['3', 'Carol Lee'],
    ]),
  ),
};

async function buildController(): Promise<MeetingController> {
  const module: TestingModule = await Test.createTestingModule({
    controllers: [MeetingController],
    providers: [{ provide: MeetingService, useValue: mockService }],
  }).compile();
  return module.get(MeetingController);
}

describe('MeetingController', () => {
  let controller: MeetingController;

  beforeEach(async () => {
    jest.clearAllMocks();
    controller = await buildController();
  });

  describe('findAll', () => {
    it('returns an array of MeetingDto mapped from the service', async () => {
      mockService.findAllByOwner.mockResolvedValue([mockMeetingModel]);

      const result = await controller.findAll(mockUser, ORG);

      expect(mockService.findAllByOwner).toHaveBeenCalledWith(BigInt(mockUser.id), [ORG]);
      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
      expect(result.data[0]!.id).toBe(7);
      expect(result.data[0]!.title).toBe('Réunion de labo mensuelle');
      expect(result.data[0]!.participantIds).toEqual([1, 2, 3]);
      expect(result.data[0]!.collectionId).toBeNull();
      // joined display names resolved from organizer/participant ids
      expect(result.data[0]!.organizerName).toBe('Alice Smith');
      expect(result.data[0]!.participantNames).toEqual(['Alice Smith', 'Bob Martin', 'Carol Lee']);
    });
  });

  describe('findPaged', () => {
    it('returns a page with content, totalElements, page and size', async () => {
      mockService.findPagedByOwner.mockResolvedValue({
        content: [mockMeetingModel],
        totalElements: 8,
      });

      const result = await controller.findPaged(0, 20, mockUser, ORG);

      expect(mockService.findPagedByOwner).toHaveBeenCalledWith(BigInt(mockUser.id), [ORG], 0, 20);
      expect(result.data).toHaveLength(1);
      expect(result.meta.totalElements).toBe(8);
      expect(result.meta.page).toBe(0);
      expect(result.meta.size).toBe(20);
    });
  });

  describe('search', () => {
    it('delegates to the service and returns matching meetings', async () => {
      mockService.search.mockResolvedValue([mockMeetingModel]);

      const result = await controller.search('labo', mockUser, ORG);

      expect(mockService.search).toHaveBeenCalledWith(BigInt(mockUser.id), [ORG], 'labo');
      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
      expect(result.data[0]!.title).toBe('Réunion de labo mensuelle');
    });
  });

  describe('findById', () => {
    it('returns a MeetingDto for a given ID', async () => {
      mockService.findById.mockResolvedValue(mockMeetingModel);

      const result = await controller.findById(7, mockUser, ORG);

      expect(mockService.findById).toHaveBeenCalledWith(7n, BigInt(mockUser.id), [ORG]);
      expect(result.id).toBe(7);
      expect(result.location).toBe('Salle B');
      expect(result.duration).toBe(90);
      expect(result.organizerId).toBe(1);
    });
  });

  describe('create', () => {
    it('creates a meeting and returns the DTO', async () => {
      const dto = {
        title: 'Kick-off projet',
        date: new Date('2024-06-01'),
      } as any;
      mockService.create.mockResolvedValue({
        ...mockMeetingModel,
        title: 'Kick-off projet',
      });

      const result = await controller.create(dto, mockUser, ORG);

      expect(mockService.create).toHaveBeenCalledWith(dto, BigInt(mockUser.id), [ORG]);
      expect(result.title).toBe('Kick-off projet');
    });
  });

  describe('update', () => {
    it('updates a meeting and returns the modified DTO', async () => {
      const dto = { location: 'Salle A' } as any;
      mockService.update.mockResolvedValue({
        ...mockMeetingModel,
        location: 'Salle A',
      });

      const result = await controller.update(7, dto, mockUser, ORG);

      expect(mockService.update).toHaveBeenCalledWith(7n, dto, BigInt(mockUser.id), [ORG]);
      expect(result.location).toBe('Salle A');
    });
  });

  describe('delete', () => {
    it('calls meetingService.delete with the correct arguments (void)', async () => {
      mockService.delete.mockResolvedValue(undefined);

      const result = await controller.delete(7, mockUser, ORG);

      expect(mockService.delete).toHaveBeenCalledWith(7n, BigInt(mockUser.id), [ORG]);
      expect(result).toBeUndefined();
    });
  });

  describe('restore', () => {
    it('restores a deleted meeting and returns the DTO', async () => {
      mockService.restore.mockResolvedValue(mockMeetingModel);

      const result = await controller.restore(7, mockUser);

      expect(mockService.restore).toHaveBeenCalledWith(7n, BigInt(mockUser.id));
      expect(result.id).toBe(7);
      expect(result.status).toBe('SCHEDULED');
    });
  });
});
