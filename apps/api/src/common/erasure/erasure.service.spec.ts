import { Test, type TestingModule } from '@nestjs/testing';
import { getLoggerToken } from 'nestjs-pino';

import { startTestPostgres, type TestPostgresHandle } from '../../../test/helpers/test-postgres';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { FileStoragePort } from '../storage/file-storage.port';
import { ErasureService } from './erasure.service';

describe('ErasureService (integration)', () => {
  let pg: TestPostgresHandle;
  let service: ErasureService;
  let audit: AuditService;
  let prisma: PrismaService;
  const storage = {
    store: jest.fn().mockResolvedValue(undefined),
    load: jest.fn(),
    loadStream: jest.fn(),
    remove: jest.fn().mockResolvedValue(undefined),
    removeMany: jest.fn().mockResolvedValue(undefined),
    exists: jest.fn(),
    presignedUrl: jest.fn(),
  };

  beforeAll(async () => {
    pg = await startTestPostgres();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ErasureService,
        AuditService,
        PrismaService,
        { provide: FileStoragePort, useValue: storage },
        {
          provide: getLoggerToken(ErasureService.name),
          useValue: {
            error: jest.fn(),
            warn: jest.fn(),
            info: jest.fn(),
            debug: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get(ErasureService);
    audit = module.get(AuditService);
    prisma = module.get(PrismaService);
    await prisma.onModuleInit();
  }, 60_000);

  afterAll(async () => {
    await prisma?.onApplicationShutdown();
    await pg.cleanup();
  }, 60_000);

  afterEach(async () => {
    storage.removeMany.mockClear();
    await prisma.storedFile.deleteMany();
    await prisma.sharedItem.deleteMany();
    await prisma.userSession.deleteMany();
    await prisma.eventLog.deleteMany();
    await prisma.user.deleteMany();
    // audit_log_no_truncate guards TRUNCATE (append-only); disable to reset.
    await prisma.$executeRawUnsafe('ALTER TABLE "audit_log" DISABLE TRIGGER audit_log_no_truncate');
    await prisma.$executeRawUnsafe('TRUNCATE TABLE "audit_log" RESTART IDENTITY');
    await prisma.$executeRawUnsafe('ALTER TABLE "audit_log" ENABLE TRIGGER audit_log_no_truncate');
  });

  async function seedUser() {
    const user = await prisma.user.create({
      data: {
        email: 'real@person.fr',
        firstName: 'Real',
        lastName: 'Person',
        mfaEnabled: true,
        mfaSecret: 'super-secret-totp',
        externalId: 'google-123',
        emailVerified: true,
      },
    });
    await prisma.userSession.create({
      data: {
        userId: user.id,
        refreshTokenHash: 'hash',
        deviceInfo: 'jest',
        ipAddress: '127.0.0.1',
        expiresAt: new Date(Date.now() + 1_000_000),
      },
    });
    return user;
  }

  it('anonymizes the user PII and keeps the row as a tombstone', async () => {
    const user = await seedUser();
    await service.eraseUser(user.id);

    const erased = await prisma.user.findUnique({ where: { id: user.id } });
    expect(erased).not.toBeNull();
    expect(erased!.email).toBe(`erased-${user.id}@erased.invalid`);
    expect(erased!.firstName).toBe('[erased]');
    expect(erased!.lastName).toBe('[erased]');
    expect(erased!.mfaSecret).toBeNull();
    expect(erased!.mfaEnabled).toBe(false);
    expect(erased!.externalId).toBeNull();
    expect(erased!.emailVerified).toBe(false);
  });

  it('purges per-user auth artifacts (sessions)', async () => {
    const user = await seedUser();
    await service.eraseUser(user.id);
    const sessions = await prisma.userSession.count({
      where: { userId: user.id },
    });
    expect(sessions).toBe(0);
  });

  it('anonymizes the subject analytics events (event_log actor nulled), keeping the events', async () => {
    const user = await seedUser();
    const other = await prisma.user.create({
      data: { email: 'other@person.fr', firstName: 'O', lastName: 'P' },
    });
    await prisma.eventLog.create({
      data: { name: 'course.published', actorId: user.id, payload: { x: 1 } },
    });
    await prisma.eventLog.create({
      data: { name: 'course.published', actorId: other.id },
    });

    await service.eraseUser(user.id);

    // Both events are kept (aggregate analytics), but the subject's is dissociated.
    expect(await prisma.eventLog.count()).toBe(2);
    expect(await prisma.eventLog.count({ where: { actorId: user.id } })).toBe(0);
    expect(await prisma.eventLog.count({ where: { actorId: other.id } })).toBe(1);
  });

  it('deletes the subject personal content (favourites, blocks) and leaves other users content intact', async () => {
    const user = await seedUser();
    const other = await prisma.user.create({
      data: { email: 'other2@person.fr', firstName: 'O', lastName: 'P' },
    });
    await prisma.userFavorite.create({
      data: { userId: user.id, entityType: 'note', entityId: 1n },
    });
    await prisma.userFavorite.create({
      data: { userId: other.id, entityType: 'note', entityId: 2n },
    });
    await prisma.userBlock.create({
      data: { blockerId: user.id, blockedId: other.id },
    });

    await service.eraseUser(user.id);

    // Subject's purely-personal content is purged.
    expect(await prisma.userFavorite.count({ where: { userId: user.id } })).toBe(0);
    expect(await prisma.userBlock.count({ where: { blockerId: user.id } })).toBe(0);
    // Another user's content is untouched.
    expect(await prisma.userFavorite.count({ where: { userId: other.id } })).toBe(1);
  });

  it('records a tamper-evident gdpr.user_erased audit entry', async () => {
    const user = await seedUser();
    await service.eraseUser(user.id);

    const rows = await prisma.auditLog.findMany({ orderBy: { id: 'asc' } });
    expect(rows).toHaveLength(1);
    expect(rows[0]!.action).toBe('gdpr.user_erased');
    expect(rows[0]!.targetType).toBe('user');
    expect(rows[0]!.targetId).toBe(String(user.id));
    expect(await audit.verifyChain()).toBeNull();
  });

  it('erases the subject personal file objects (drive + quickshare) across buckets', async () => {
    const user = await seedUser();
    await prisma.storedFile.create({
      data: {
        name: 'cv.pdf',
        originalFilename: 'cv.pdf',
        storedFilename: 'drive-key-1.pdf',
        size: 10n,
        mimeType: 'application/pdf',
        ownerId: user.id,
      },
    });
    const share = await prisma.sharedItem.create({
      data: { shareCode: 'abc123abc123', type: 'FILE', ownerId: user.id },
    });
    await prisma.sharedFile.create({
      data: {
        sharedItemId: share.id,
        originalFilename: 'doc.pdf',
        storedFilename: 'share-key-1.pdf',
      },
    });

    await service.eraseUser(user.id);

    // Rows are deleted...
    expect(await prisma.storedFile.count({ where: { ownerId: user.id } })).toBe(0);
    expect(await prisma.sharedItem.count({ where: { ownerId: user.id } })).toBe(0);
    // ...and the objects are removed from their respective buckets.
    expect(storage.removeMany).toHaveBeenCalledWith('ols-files', ['drive-key-1.pdf']);
    expect(storage.removeMany).toHaveBeenCalledWith('ols-quickshare', ['share-key-1.pdf']);
  });
});
