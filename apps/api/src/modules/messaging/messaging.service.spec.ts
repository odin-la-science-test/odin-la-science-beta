import { ForbiddenException } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';

import { startTestPostgres, type TestPostgresHandle } from '../../../test/helpers/test-postgres';
import { FileStoragePort } from '../../common/storage/file-storage.port';
import { PrismaService } from '../../prisma/prisma.service';
import { NotificationService } from '../notification/notification.service';
import type { SendMessageDto } from './dto/messaging.dto';
import { MessagingService } from './messaging.service';

// Focused integration spec for the block-enforcement-on-send fix (#727): a block
// must BLOCK contact, not merely mask reads (OWASP ASVS V4 — enforce the access
// decision consistently; WhatsApp/Signal/Slack semantics). Exercises only the
// DM-create + send paths, which never touch storage/notifications, so those deps
// are inert stubs.
describe('MessagingService — block enforcement (integration)', () => {
  let pg: TestPostgresHandle;
  let service: MessagingService;
  let prisma: PrismaService;

  const ALICE = 1n;
  const BOB = 2n;

  // The DM-create + send paths never call storage or emit notifications (no
  // mentions in these messages), so partial stubs are inert here.
  const storageStub: Partial<FileStoragePort> = {};
  const notificationsStub: Partial<NotificationService> = {
    createMany: () => Promise.resolve(0),
  };

  beforeAll(async () => {
    pg = await startTestPostgres();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MessagingService,
        PrismaService,
        { provide: FileStoragePort, useValue: storageStub },
        { provide: NotificationService, useValue: notificationsStub },
      ],
    }).compile();

    service = module.get(MessagingService);
    prisma = module.get(PrismaService);
    await prisma.onModuleInit();

    for (const id of [ALICE, BOB]) {
      await prisma.user.create({
        data: { id, email: `user${id}@test.local`, firstName: 'T', lastName: `${id}` },
      });
    }
  }, 60_000);

  afterAll(async () => {
    await prisma?.user.deleteMany();
    await prisma?.onApplicationShutdown();
    await pg.cleanup();
  }, 60_000);

  afterEach(async () => {
    await prisma.message.deleteMany();
    await prisma.conversationMember.deleteMany();
    await prisma.conversation.deleteMany();
    await prisma.userBlock.deleteMany();
  });

  it('getOrCreateDirect succeeds when no block exists', async () => {
    const conv = await service.getOrCreateDirect(ALICE, BOB);
    expect(conv.type).toBe('DIRECT');
  });

  it('getOrCreateDirect is rejected (403) when the caller has blocked the recipient', async () => {
    await prisma.userBlock.create({ data: { blockerId: ALICE, blockedId: BOB } });
    await expect(service.getOrCreateDirect(ALICE, BOB)).rejects.toThrow(ForbiddenException);
  });

  it('getOrCreateDirect is rejected (403) when the recipient has blocked the caller (reverse direction)', async () => {
    // BOB blocked ALICE; ALICE must not be able to open a DM with BOB either.
    await prisma.userBlock.create({ data: { blockerId: BOB, blockedId: ALICE } });
    await expect(service.getOrCreateDirect(ALICE, BOB)).rejects.toThrow(ForbiddenException);
  });

  it('sendMessage is rejected (403) when a block exists between the DM participants', async () => {
    // Create the DM first, THEN block — proving the send-path gate, independent
    // of the create-path gate (the block could be added after the DM existed).
    const conv = await service.getOrCreateDirect(ALICE, BOB);
    await prisma.userBlock.create({ data: { blockerId: BOB, blockedId: ALICE } });
    const payload: SendMessageDto = { content: 'are you there?' };
    await expect(service.sendMessage(ALICE, BigInt(conv.id), payload)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('sendMessage succeeds in a DM when no block exists', async () => {
    const conv = await service.getOrCreateDirect(ALICE, BOB);
    const payload: SendMessageDto = { content: 'hello' };
    const msg = await service.sendMessage(ALICE, BigInt(conv.id), payload);
    expect(msg.content).toBe('hello');
  });
});
