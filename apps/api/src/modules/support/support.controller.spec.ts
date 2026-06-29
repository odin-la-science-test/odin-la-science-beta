import { Test, type TestingModule } from '@nestjs/testing';

import { SupportController } from './support.controller';
import { SupportService } from './support.service';

const mockUser = {
  id: '1',
  email: 'u@ols.fr',
  role: 'STUDENT',
  isGuest: false,
} as any;

const mockMessageModel = {
  id: 55n,
  ticketId: 9n,
  authorId: 1n,
  content: 'Avez-vous essayé de vider le cache ?',
  isFromSupport: true,
  authorName: 'Support OLS',
  createdAt: new Date('2024-01-03'),
};

// EnrichedTicket shape: owner name/email resolved + messages embedded.
const mockTicketModel = {
  id: 9n,
  subject: 'Problème de connexion',
  description: 'Je ne peux pas me connecter depuis ce matin',
  category: 'QUESTION',
  priority: 'HIGH',
  status: 'OPEN',
  ownerId: 1n,
  ownerName: 'Pro User',
  ownerEmail: 'pro@ols.fr',
  messages: [mockMessageModel],
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-02'),
};

const mockService = {
  findAllByOwner: jest.fn(),
  findPagedByOwner: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  updateStatus: jest.fn(),
  delete: jest.fn(),
  getMessages: jest.fn(),
  createMessage: jest.fn(),
};

async function buildController(): Promise<SupportController> {
  const module: TestingModule = await Test.createTestingModule({
    controllers: [SupportController],
    providers: [{ provide: SupportService, useValue: mockService }],
  }).compile();
  return module.get(SupportController);
}

describe('SupportController', () => {
  let controller: SupportController;

  beforeEach(async () => {
    jest.clearAllMocks();
    controller = await buildController();
  });

  describe('findAll', () => {
    it('returns an array of TicketDto mapped from the service', async () => {
      mockService.findAllByOwner.mockResolvedValue([mockTicketModel]);

      const result = await controller.findAll(mockUser);

      expect(mockService.findAllByOwner).toHaveBeenCalledWith(BigInt(mockUser.id));
      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
      expect(result.data[0]!.id).toBe(9);
      expect(result.data[0]!.subject).toBe('Problème de connexion');
      expect(result.data[0]!.status).toBe('OPEN');
      expect(result.data[0]!.ownerId).toBe(1);
      expect(result.data[0]!.ownerName).toBe('Pro User');
      expect(result.data[0]!.ownerEmail).toBe('pro@ols.fr');
      expect(result.data[0]!.messages).toHaveLength(1);
      expect(result.data[0]!.messages[0]!.admin).toBe(true);
      expect(result.data[0]!.messages[0]!.authorName).toBe('Support OLS');
    });
  });

  describe('findPaged', () => {
    it('returns a page with content, totalElements, page and size', async () => {
      mockService.findPagedByOwner.mockResolvedValue({
        content: [mockTicketModel],
        totalElements: 4,
      });

      const result = await controller.findPaged(0, 20, mockUser);

      expect(mockService.findPagedByOwner).toHaveBeenCalledWith(BigInt(mockUser.id), 0, 20);
      expect(result.data).toHaveLength(1);
      expect(result.meta.totalElements).toBe(4);
      expect(result.meta.page).toBe(0);
      expect(result.meta.size).toBe(20);
    });
  });

  describe('findById', () => {
    it('returns a TicketDto for a given ID', async () => {
      mockService.findById.mockResolvedValue(mockTicketModel);

      const result = await controller.findById(9, mockUser);

      expect(mockService.findById).toHaveBeenCalledWith(9n, BigInt(mockUser.id));
      expect(result.id).toBe(9);
      expect(result.priority).toBe('HIGH');
      expect(result.category).toBe('QUESTION');
    });
  });

  describe('create', () => {
    it('creates a ticket and returns the DTO', async () => {
      const dto = {
        subject: 'Nouveau ticket',
        description: 'Description du problème',
        category: 'TECHNICAL',
        priority: 'MEDIUM',
      } as any;
      mockService.create.mockResolvedValue({
        ...mockTicketModel,
        subject: 'Nouveau ticket',
      });

      const result = await controller.create(dto, mockUser);

      expect(mockService.create).toHaveBeenCalledWith(dto, BigInt(mockUser.id));
      expect(result.subject).toBe('Nouveau ticket');
    });
  });

  describe('update', () => {
    it('updates a ticket and returns the modified DTO', async () => {
      const dto = { description: 'Description mise à jour' } as any;
      mockService.update.mockResolvedValue({
        ...mockTicketModel,
        description: 'Description mise à jour',
      });

      const result = await controller.update(9, dto, mockUser);

      expect(mockService.update).toHaveBeenCalledWith(9n, dto, BigInt(mockUser.id));
      expect(result.description).toBe('Description mise à jour');
    });
  });

  describe('updateStatus', () => {
    it('changes the status of a ticket and returns the updated DTO', async () => {
      const dto = { status: 'RESOLVED' } as any;
      mockService.updateStatus.mockResolvedValue({
        ...mockTicketModel,
        status: 'RESOLVED',
      });

      const result = await controller.updateStatus(9, dto, mockUser);

      expect(mockService.updateStatus).toHaveBeenCalledWith(9n, 'RESOLVED', BigInt(mockUser.id));
      expect(result.status).toBe('RESOLVED');
    });
  });

  describe('delete', () => {
    it('calls supportService.delete with the correct arguments (void)', async () => {
      mockService.delete.mockResolvedValue(undefined);

      const result = await controller.delete(9, mockUser);

      expect(mockService.delete).toHaveBeenCalledWith(9n, BigInt(mockUser.id));
      expect(result).toBeUndefined();
    });
  });

  describe('getMessages', () => {
    it('returns the list of messages for a ticket', async () => {
      mockService.getMessages.mockResolvedValue([mockMessageModel]);

      const result = await controller.getMessages(9, mockUser);

      expect(mockService.getMessages).toHaveBeenCalledWith(9n, BigInt(mockUser.id));
      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
      expect(result.data[0]!.id).toBe(55);
      expect(result.data[0]!.ticketId).toBe(9);
      expect(result.data[0]!.content).toBe('Avez-vous essayé de vider le cache ?');
      expect(result.data[0]!.admin).toBe(true);
      expect(result.data[0]!.authorName).toBe('Support OLS');
    });
  });

  describe('createMessage', () => {
    it('adds a message to a ticket and returns the TicketMessageDto', async () => {
      const dto = { content: 'Message de réponse' } as any;
      mockService.createMessage.mockResolvedValue({
        ...mockMessageModel,
        content: 'Message de réponse',
        isFromSupport: false,
      });

      const result = await controller.createMessage(9, dto, mockUser);

      expect(mockService.createMessage).toHaveBeenCalledWith(
        9n,
        dto,
        BigInt(mockUser.id),
        false, // isFromSupport derived from STUDENT role
      );
      expect(result.content).toBe('Message de réponse');
      expect(result.admin).toBe(false);
      expect(result.authorName).toBe('Support OLS');
    });
  });
});
