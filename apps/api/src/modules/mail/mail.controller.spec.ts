import { BadRequestException, UnsupportedMediaTypeException } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import type { Request } from 'express';

import type { AuthUser } from '../../auth/jwt.strategy';
import { MailController } from './mail.controller';
import { MailService } from './mail.service';

// Unit spec — the service is mocked, so this exercises the controller's routing,
// owner-id derivation, paging envelope and DTO mapping in isolation, plus the
// 415/400 guard behaviour of the multipart send/reply endpoints (regression
// #104). The deeper multipart parsers + nested thread mapper are covered by the
// DTO-validation + integration specs (they need real Multer/Prisma shapes).

const user: AuthUser = {
  id: 1n,
  email: 'u@ols.fr',
  role: 'USER',
  isGuest: false,
  sessionId: 's1',
};

// Owner-id derivation accepts the JWT user shape (id may arrive as a string);
// cast to the getInbox param type so the paging tests exercise the real path.
const mockUser = {
  id: '1',
  email: 'u@ols.fr',
  role: 'USER',
  isGuest: false,
} as unknown as Parameters<MailController['getInbox']>[2];

// express's req.is() returns the matched content-type string, or false otherwise.
function mockReq(multipart: boolean): Request {
  return {
    is: (_type: string) => (multipart ? 'multipart/form-data' : false),
  } as unknown as Request;
}

const mockService = {
  getInbox: jest.fn(),
  getSent: jest.fn(),
  getUnreadCount: jest.fn(),
  getThread: jest.fn(),
  sendMail: jest.fn(),
  replyToThread: jest.fn(),
  deleteThread: jest.fn(),
  downloadAttachment: jest.fn(),
};

async function buildController(): Promise<MailController> {
  const module: TestingModule = await Test.createTestingModule({
    controllers: [MailController],
    providers: [{ provide: MailService, useValue: mockService }],
  }).compile();
  return module.get(MailController);
}

describe('MailController', () => {
  let controller: MailController;

  beforeEach(async () => {
    jest.clearAllMocks();
    controller = await buildController();
  });

  describe('non-multipart body handling (regression: #104)', () => {
    it('POST / rejects a non-multipart body with 415 (not 500)', async () => {
      await expect(
        controller.sendMail(mockReq(false), undefined as never, {}, user),
      ).rejects.toBeInstanceOf(UnsupportedMediaTypeException);
      expect(mockService.sendMail).not.toHaveBeenCalled();
    });

    it('POST threads/:id/reply rejects a non-multipart body with 415 (not 500)', async () => {
      await expect(
        controller.replyToThread(1, mockReq(false), undefined as never, {}, user),
      ).rejects.toBeInstanceOf(UnsupportedMediaTypeException);
      expect(mockService.replyToThread).not.toHaveBeenCalled();
    });

    it('passes a multipart request through the guard to field validation (400, not a crash on undefined files)', async () => {
      // undefined uploadedFiles + multipart content-type must NOT throw a raw
      // TypeError (the original 500); it reaches the "subject required" 400.
      await expect(
        controller.sendMail(mockReq(true), undefined as never, {}, user),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('getInbox', () => {
    it('delegates to the service with the owner id + paging and returns a paged envelope', async () => {
      mockService.getInbox.mockResolvedValue({ content: [], totalElements: 0 });

      const result = await controller.getInbox(0, 20, mockUser);

      expect(mockService.getInbox).toHaveBeenCalledWith(BigInt(1), 0, 20);
      expect(result.data).toEqual([]);
      expect(result.meta.totalElements).toBe(0);
      expect(result.meta.page).toBe(0);
      expect(result.meta.size).toBe(20);
    });

    it('reports the effective (capped) size in meta, not the over-large requested size (#458)', async () => {
      mockService.getInbox.mockResolvedValue({ content: [], totalElements: 0 });

      const result = await controller.getInbox(0, 150, mockUser);

      // The service caps the page at MAIL_MAX_PAGE_SIZE (50); meta must reflect
      // that, not the requested 150, so totalPages is not computed from a lie.
      expect(result.meta.size).toBe(50);
    });
  });

  describe('getSent', () => {
    it('delegates to the service and echoes the requested page/size', async () => {
      mockService.getSent.mockResolvedValue({ content: [], totalElements: 0 });

      const result = await controller.getSent(2, 10, mockUser);

      expect(mockService.getSent).toHaveBeenCalledWith(BigInt(1), 2, 10);
      expect(result.meta.page).toBe(2);
      expect(result.meta.size).toBe(10);
    });
  });

  describe('getUnreadCount', () => {
    it('maps the service count into a MailUnreadCountDto', async () => {
      mockService.getUnreadCount.mockResolvedValue(7);

      const result = await controller.getUnreadCount(mockUser);

      expect(mockService.getUnreadCount).toHaveBeenCalledWith(BigInt(1));
      expect(result.count).toBe(7);
    });
  });

  describe('deleteThread', () => {
    it('delegates to the service with the thread + owner ids and resolves void', async () => {
      mockService.deleteThread.mockResolvedValue(undefined);

      const result = await controller.deleteThread(42, mockUser);

      expect(mockService.deleteThread).toHaveBeenCalledWith(BigInt(42), BigInt(1));
      expect(result).toBeUndefined();
    });
  });
});
