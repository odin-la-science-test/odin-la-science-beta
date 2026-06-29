import { Test, type TestingModule } from '@nestjs/testing';

import { NotificationController } from './notification.controller';
import { NotificationOutboxService } from './notification.outbox.service';
import { NotificationService } from './notification.service';

const mockUser = {
  id: '1',
  email: 'u@ols.fr',
  role: 'STUDENT',
  isGuest: false,
} as any;

const mockNotificationModel = {
  id: 1n,
  type: 'INFO',
  title: 'Test',
  message: null,
  read: false,
  actionUrl: null,
  metadata: null,
  recipientId: 1n,
  createdAt: new Date('2024-01-01'),
};

const mockService = {
  findByRecipient: jest.fn(),
  countUnread: jest.fn(),
  markAsRead: jest.fn(),
  delete: jest.fn(),
};

// The controller gained a 2nd ctor dep (NotificationOutboxService, used for the SSE
// stream via streamFor) — provide a mock so the TestingModule can resolve it.
const mockOutbox = {
  streamFor: jest.fn(),
};

async function buildController(): Promise<NotificationController> {
  const module: TestingModule = await Test.createTestingModule({
    controllers: [NotificationController],
    providers: [
      { provide: NotificationService, useValue: mockService },
      { provide: NotificationOutboxService, useValue: mockOutbox },
    ],
  }).compile();
  return module.get(NotificationController);
}

describe('NotificationController', () => {
  let controller: NotificationController;

  beforeEach(async () => {
    jest.clearAllMocks();
    controller = await buildController();
  });

  describe('findAll', () => {
    it('returns a paginated response', async () => {
      mockService.findByRecipient.mockResolvedValue({
        content: [mockNotificationModel],
        totalElements: 1,
      });

      const result = await controller.findAll(mockUser, 0, 20);

      expect(mockService.findByRecipient).toHaveBeenCalledWith(BigInt(mockUser.id), 0, 20);
      expect(result.meta.totalElements).toBe(1);
      expect(result.meta.page).toBe(0);
      expect(result.meta.size).toBe(20);
      expect(result.data).toHaveLength(1);
      expect(result.data[0]!.id).toBe(1);
      expect(result.data[0]!.type).toBe('INFO');
      expect(result.data[0]!.title).toBe('Test');
    });
  });

  describe('unreadCount', () => {
    it('returns { count: N }', async () => {
      mockService.countUnread.mockResolvedValue(7);

      const result = await controller.unreadCount(mockUser);

      expect(mockService.countUnread).toHaveBeenCalledWith(BigInt(mockUser.id));
      expect(result).toEqual({ count: 7 });
    });
  });

  describe('markAsRead', () => {
    it('returns a NotificationDto', async () => {
      mockService.markAsRead.mockResolvedValue({
        ...mockNotificationModel,
        read: true,
      });

      const result = await controller.markAsRead(1, mockUser);

      expect(mockService.markAsRead).toHaveBeenCalledWith(1n, BigInt(mockUser.id));
      expect(result.id).toBe(1);
      expect(result.read).toBe(true);
      expect(result.recipientId).toBe(1);
    });
  });

  describe('delete', () => {
    it('calls notificationService.delete with the correct args', async () => {
      mockService.delete.mockResolvedValue(undefined);

      await controller.delete(1, mockUser);

      expect(mockService.delete).toHaveBeenCalledWith(1n, BigInt(mockUser.id));
    });
  });
});
