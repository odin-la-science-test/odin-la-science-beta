import { Test, type TestingModule } from '@nestjs/testing';

import { MessagingController } from './messaging.controller';
import { MessagingGateway } from './messaging.gateway';
import { MessagingService } from './messaging.service';

const mockUser = {
  id: '1',
  email: 'u@ols.fr',
  role: 'USER',
  isGuest: false,
} as any;

const mockConversation = { id: 1, type: 'DIRECT', name: null } as any;
const mockMessage = { id: 42, content: 'Hello', senderId: 1 } as any;

async function buildController(): Promise<{
  controller: MessagingController;
  service: jest.Mocked<MessagingService>;
  gateway: jest.Mocked<MessagingGateway>;
}> {
  const service: jest.Mocked<MessagingService> = {
    getOrCreateDirect: jest.fn(),
    createGroup: jest.fn(),
    createChannel: jest.fn(),
    getMyConversations: jest.fn(),
    getPublicChannels: jest.fn(),
    getUnreadCount: jest.fn(),
    updateConversation: jest.fn(),
    deleteConversation: jest.fn(),
    joinChannel: jest.fn(),
    leaveConversation: jest.fn(),
    markAsRead: jest.fn(),
    updateNotificationPreferences: jest.fn(),
    addMembers: jest.fn(),
    removeMember: jest.fn(),
    updateMemberRole: jest.fn(),
    getMessages: jest.fn(),
    sendMessage: jest.fn(),
    editMessage: jest.fn(),
    getMessageEdits: jest.fn(),
    deleteMessage: jest.fn(),
    toggleReaction: jest.fn(),
    getBlocks: jest.fn(),
    blockUser: jest.fn(),
    unblockUser: jest.fn(),
    sendMessageWithAttachments: jest.fn(),
    openChatFileStream: jest.fn(),
  } as any;

  const gateway: jest.Mocked<MessagingGateway> = {
    joinConversationRoom: jest.fn(),
    emitConversationUpdate: jest.fn(),
    emitNewMessage: jest.fn(),
    emitEditedMessage: jest.fn(),
    emitDeletedMessage: jest.fn(),
    emitReactionUpdate: jest.fn(),
  } as any;

  const module: TestingModule = await Test.createTestingModule({
    controllers: [MessagingController],
    providers: [
      { provide: MessagingService, useValue: service },
      { provide: MessagingGateway, useValue: gateway },
    ],
  }).compile();

  return { controller: module.get(MessagingController), service, gateway };
}

describe('MessagingController', () => {
  let controller: MessagingController;
  let service: jest.Mocked<MessagingService>;
  let gateway: jest.Mocked<MessagingGateway>;

  beforeEach(async () => {
    jest.clearAllMocks();
    ({ controller, service, gateway } = await buildController());
  });

  it("getMyConversations — returns the user's conversations", async () => {
    service.getMyConversations.mockResolvedValue([mockConversation]);

    const result = await controller.getMyConversations(mockUser);

    expect(service.getMyConversations).toHaveBeenCalledWith(BigInt('1'));
    expect(result.data).toEqual([mockConversation]);
    expect(result.meta.total).toBe(1);
  });

  it('getOrCreateDirect — creates or retrieves a DM and joins the room', async () => {
    service.getOrCreateDirect.mockResolvedValue(mockConversation);
    gateway.joinConversationRoom.mockResolvedValue(undefined as any);

    const dto = { recipientId: 2 } as any;
    const result = await controller.getOrCreateDirect(mockUser, dto);

    expect(service.getOrCreateDirect).toHaveBeenCalledWith(BigInt('1'), BigInt(2));
    expect(gateway.joinConversationRoom).toHaveBeenCalledWith(BigInt('1'), BigInt(1));
    expect(result).toEqual(mockConversation);
  });

  it('sendMessage — sends a message and emits the gateway event', async () => {
    service.sendMessage.mockResolvedValue(mockMessage);

    const dto = { content: 'Hello' } as any;
    const result = await controller.sendMessage(mockUser, 1, dto);

    expect(service.sendMessage).toHaveBeenCalledWith(BigInt('1'), BigInt(1), dto);
    expect(gateway.emitNewMessage).toHaveBeenCalledWith(BigInt(1), mockMessage);
    expect(result).toEqual(mockMessage);
  });

  it('deleteMessage — deletes and emits the event', async () => {
    service.deleteMessage.mockResolvedValue(undefined);

    await controller.deleteMessage(mockUser, 1, 42);

    expect(service.deleteMessage).toHaveBeenCalledWith(BigInt('1'), BigInt(1), BigInt(42));
    expect(gateway.emitDeletedMessage).toHaveBeenCalledWith(BigInt(1), 42);
  });

  it('getUnreadCount — returns the unread message count', async () => {
    const unread = { count: 5 } as any;
    service.getUnreadCount.mockResolvedValue(unread);

    const result = await controller.getUnreadCount(mockUser);

    expect(service.getUnreadCount).toHaveBeenCalledWith(BigInt('1'));
    expect(result).toEqual(unread);
  });

  it('blockUser — blocks a user and returns the block', async () => {
    const block = { id: 1, blockedUserId: 2 } as any;
    service.blockUser.mockResolvedValue(block);

    const dto = { blockedUserId: 2 } as any;
    const result = await controller.blockUser(mockUser, dto);

    expect(service.blockUser).toHaveBeenCalledWith(BigInt('1'), BigInt(2));
    expect(result).toEqual(block);
  });
});
