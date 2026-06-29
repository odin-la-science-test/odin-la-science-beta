import { NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, type TestingModule } from '@nestjs/testing';

import { startTestPostgres, type TestPostgresHandle } from '../../../test/helpers/test-postgres';
import { PrismaService } from '../../prisma/prisma.service';
import { NotificationService } from './notification.service';

describe('NotificationService (integration)', () => {
  let pg: TestPostgresHandle;
  let service: NotificationService;
  let prisma: PrismaService;

  const RECIPIENT = 1n;
  const OTHER = 2n;

  beforeAll(async () => {
    pg = await startTestPostgres();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NotificationService,
        PrismaService,
        { provide: EventEmitter2, useValue: { emit: jest.fn() } },
      ],
    }).compile();

    service = module.get(NotificationService);
    prisma = module.get(PrismaService);
    await prisma.onModuleInit();
  }, 60_000);

  afterAll(async () => {
    await prisma?.onApplicationShutdown();
    await pg.cleanup();
  }, 60_000);

  afterEach(async () => {
    await prisma.notification.deleteMany();
  });

  const fixture = (recipientId = RECIPIENT) => ({
    type: 'SYSTEM',
    title: 'Mise a jour disponible',
    message: 'Version 2.0 disponible',
    recipientId,
  });

  describe('findByRecipient', () => {
    it('returns the recipient notifications in reverse creation order', async () => {
      await prisma.notification.createMany({
        data: [fixture(), fixture()],
      });

      const result = await service.findByRecipient(RECIPIENT);
      expect(result.content).toHaveLength(2);
      expect(result.content[0]!.createdAt >= result.content[1]!.createdAt).toBe(true);
    });

    it('returns only the notifications for the recipient', async () => {
      await prisma.notification.create({ data: fixture(RECIPIENT) });
      await prisma.notification.create({ data: fixture(OTHER) });

      const result = await service.findByRecipient(RECIPIENT);
      expect(result.content).toHaveLength(1);
      expect(result.content[0]!.recipientId).toBe(RECIPIENT);
    });

    it('returns an empty array if no notifications', async () => {
      const result = await service.findByRecipient(RECIPIENT);
      expect(result.content).toHaveLength(0);
    });
  });

  describe('countUnread', () => {
    it('counts only unread notifications', async () => {
      const n1 = await prisma.notification.create({ data: fixture() });
      await prisma.notification.create({ data: fixture() });
      await prisma.notification.update({
        where: { id: n1.id },
        data: { read: true },
      });

      const count = await service.countUnread(RECIPIENT);
      expect(count).toBe(1);
    });

    it('returns 0 if all notifications are read', async () => {
      const n = await prisma.notification.create({ data: fixture() });
      await prisma.notification.update({
        where: { id: n.id },
        data: { read: true },
      });

      const count = await service.countUnread(RECIPIENT);
      expect(count).toBe(0);
    });

    it('does not count notifications of another recipient', async () => {
      await prisma.notification.create({ data: fixture(OTHER) });
      const count = await service.countUnread(RECIPIENT);
      expect(count).toBe(0);
    });
  });

  describe('markAsRead', () => {
    it('marks the notification as read', async () => {
      const n = await prisma.notification.create({ data: fixture() });

      const result = await service.markAsRead(n.id, RECIPIENT);

      expect(result.read).toBe(true);
      expect(result.id).toBe(n.id);
    });

    it('throws NotFoundException if the notification does not exist', async () => {
      await expect(service.markAsRead(9999n, RECIPIENT)).rejects.toThrow(NotFoundException);
    });

    it('throws NotFoundException if wrong recipient', async () => {
      const n = await prisma.notification.create({ data: fixture(OTHER) });
      await expect(service.markAsRead(n.id, RECIPIENT)).rejects.toThrow(NotFoundException);
    });
  });

  describe('delete', () => {
    it('deletes the notification', async () => {
      const n = await prisma.notification.create({ data: fixture() });

      await service.delete(n.id, RECIPIENT);

      const found = await prisma.notification.findUnique({
        where: { id: n.id },
      });
      expect(found).toBeNull();
    });

    it('throws NotFoundException if the notification does not exist', async () => {
      await expect(service.delete(9999n, RECIPIENT)).rejects.toThrow(NotFoundException);
    });

    it('throws NotFoundException if wrong recipient', async () => {
      const n = await prisma.notification.create({ data: fixture(OTHER) });
      await expect(service.delete(n.id, RECIPIENT)).rejects.toThrow(NotFoundException);
    });
  });
});
