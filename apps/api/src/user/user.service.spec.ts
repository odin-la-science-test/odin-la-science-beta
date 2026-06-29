import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import * as argon2 from 'argon2';
import { getLoggerToken } from 'nestjs-pino';

import { startTestPostgres, type TestPostgresHandle } from '../../test/helpers/test-postgres';
import { AuditService } from '../common/audit/audit.service';
import { ErasureService } from '../common/erasure/erasure.service';
import { FileStoragePort } from '../common/storage/file-storage.port';
import { EmailQueueService } from '../email/email-queue.service';
import { PrismaService } from '../prisma/prisma.service';
import { UserService } from './user.service';

describe('UserService (integration)', () => {
  let pg: TestPostgresHandle;
  let service: UserService;
  let prisma: PrismaService;

  beforeAll(async () => {
    pg = await startTestPostgres();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserService,
        PrismaService,
        ErasureService,
        AuditService,
        // ErasureService now depends on FileStoragePort (file objects are erased
        // across buckets on user erasure, #159). None of these UserService tests
        // trigger erasure, so a no-op stub keeps the DI graph resolvable.
        { provide: FileStoragePort, useValue: { removeMany: jest.fn() } },
        // UserService.changePassword enqueues a password-changed notification
        // (ASVS 2.2.3); a stub keeps the DI graph resolvable without a real queue.
        { provide: EmailQueueService, useValue: { enqueue: jest.fn() } },
        // ErasureService injects PinoLogger (CONVENTIONS §Logging).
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

    service = module.get(UserService);
    prisma = module.get(PrismaService);
    await prisma.onModuleInit();
  }, 60_000);

  afterAll(async () => {
    await prisma?.onApplicationShutdown();
    await pg.cleanup();
  }, 60_000);

  afterEach(async () => {
    await prisma.userPreferences.deleteMany();
    await prisma.user.deleteMany();
  });

  async function createUser(
    overrides: Partial<Parameters<typeof prisma.user.create>[0]['data']> = {},
  ) {
    const hash = await argon2.hash('current-password', {
      type: argon2.argon2id,
    });
    return prisma.user.create({
      data: {
        email: `test-${Date.now()}@ols.fr`,
        firstName: 'Test',
        lastName: 'User',
        password: hash,
        emailVerified: true,
        authProvider: 'LOCAL',
        ...overrides,
      },
    });
  }

  // ─── findById ───────────────────────────────────────────────────────────────

  it('findById returns an existing user', async () => {
    const user = await createUser();
    const found = await service.findById(user.id);
    expect(found.id).toBe(user.id);
  });

  it('findById throws NotFoundException if not found', async () => {
    await expect(service.findById(99999n)).rejects.toThrow(NotFoundException);
  });

  // ─── changePassword ──────────────────────────────────────────────────────────

  it('changePassword succeeds with the correct current password', async () => {
    const user = await createUser();
    await expect(
      service.changePassword(user.id, {
        currentPassword: 'current-password',
        newPassword: 'NewPassword!Secure123',
      }),
    ).resolves.toBeUndefined();

    const updated = await prisma.user.findUnique({ where: { id: user.id } });
    expect(updated!.mustChangePassword).toBe(false);
    const newHashValid = await argon2.verify(updated!.password!, 'NewPassword!Secure123');
    expect(newHashValid).toBe(true);
  });

  it('changePassword throws BadRequestException if current password is incorrect', async () => {
    // 400 (not 401) is deliberate: the caller IS authenticated, so a wrong
    // *current* password is an operation-validation error. A 401 here trips the
    // client's session-expiry handler and ejects the user to /login (#461).
    const user = await createUser();
    await expect(
      service.changePassword(user.id, {
        currentPassword: 'wrong-password',
        newPassword: 'NewPassword!Secure123',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('changePassword throws BadRequestException for an OAuth account (no local password)', async () => {
    const oauthUser = await prisma.user.create({
      data: {
        email: `oauth-${Date.now()}@ols.fr`,
        firstName: 'OAuth',
        lastName: 'User',
        password: null,
        emailVerified: true,
        authProvider: 'GOOGLE',
        externalId: `google-${Date.now()}`,
      },
    });
    await expect(
      service.changePassword(oauthUser.id, {
        currentPassword: 'anything',
        newPassword: 'NewPassword!Secure123',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  // ─── findPaged ───────────────────────────────────────────────────────────────

  it('findPaged returns page and totalElements', async () => {
    await createUser();
    await createUser();
    const result = await service.findPaged(0, 10);
    expect(result.totalElements).toBeGreaterThanOrEqual(2);
    expect(result.content.length).toBeGreaterThanOrEqual(2);
  });

  it('findPaged caps the size at 100', async () => {
    const result = await service.findPaged(0, 500);
    expect(result.content.length).toBeLessThanOrEqual(100);
  });

  // ─── updatePreferences — optimistic locking ──────────────────────────────────

  it('updatePreferences creates preferences if absent', async () => {
    const user = await createUser();
    const result = await service.updatePreferences(user.id, {
      preferencesJson: '{"theme":"dark"}',
      version: 0,
    });
    expect(result.version).toBe(1);
    expect(result.preferencesJson).toBe('{"theme":"dark"}');
  });

  it('updatePreferences throws ConflictException if version is stale', async () => {
    const user = await createUser();
    await service.updatePreferences(user.id, {
      preferencesJson: '{"theme":"dark"}',
      version: 0,
    });
    await expect(
      service.updatePreferences(user.id, {
        preferencesJson: '{"theme":"light"}',
        version: 0,
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('updatePreferences increments the version on each update', async () => {
    const user = await createUser();
    const first = await service.updatePreferences(user.id, {
      preferencesJson: '{}',
      version: 0,
    });
    const second = await service.updatePreferences(user.id, {
      preferencesJson: '{"x":1}',
      version: first.version,
    });
    expect(second.version).toBe(first.version + 1);
  });

  // ─── exportData — GDPR Art.20 (#207) ─────────────────────────────────────────

  afterEach(async () => {
    // Owned rows created by the export tests; cleared before the shared
    // user/preferences cleanup (above) deletes the users they reference.
    await prisma.note.deleteMany();
    await prisma.contact.deleteMany();
    await prisma.storedFile.deleteMany();
  });

  it('exportData aggregates the user-owned models, not just profile + prefs', async () => {
    const user = await createUser();
    await prisma.note.create({
      data: { title: 'My note', content: 'secret thoughts', ownerId: user.id },
    });
    await prisma.contact.create({
      data: { firstName: 'Alice', email: 'alice@ext.fr', ownerId: user.id },
    });
    await prisma.storedFile.create({
      data: {
        name: 'doc',
        originalFilename: 'doc.pdf',
        storedFilename: 'abc123.pdf',
        size: 4096n,
        mimeType: 'application/pdf',
        ownerId: user.id,
      },
    });

    const result = await service.exportData(user.id);

    // The new per-model aggregate is present and scoped to this user.
    expect(result.data.notes).toHaveLength(1);
    expect(result.data.contacts).toHaveLength(1);
    expect(result.data.storedFiles).toHaveLength(1);
    expect(result.data.notes[0]).toMatchObject({ title: 'My note' });

    // Keys exist for the broad model set even when empty (a few representatives).
    for (const key of [
      'calendarEvents',
      'notebooks',
      'projects',
      'budgets',
      'sentMessages',
      'cellCultures',
    ]) {
      expect(Array.isArray(result.data[key])).toBe(true);
    }
  });

  it('exportData serializes BigInt ids as strings and Dates as ISO strings', async () => {
    const user = await createUser();
    await prisma.note.create({ data: { title: 'N', ownerId: user.id } });

    const result = await service.exportData(user.id);
    const note = result.data.notes[0] as { id: unknown; createdAt: unknown };

    expect(typeof note.id).toBe('string');
    expect(typeof note.createdAt).toBe('string');
    // Round-trips through JSON without throwing on BigInt.
    expect(() => JSON.stringify(result)).not.toThrow();
  });

  it('exportData includes file metadata but never a binary blob', async () => {
    const user = await createUser();
    await prisma.storedFile.create({
      data: {
        name: 'doc',
        originalFilename: 'doc.pdf',
        storedFilename: 'key.pdf',
        size: 10n,
        ownerId: user.id,
      },
    });

    const result = await service.exportData(user.id);
    const file = result.data.storedFiles[0] as Record<string, unknown>;

    expect(file).toMatchObject({
      originalFilename: 'doc.pdf',
      storedFilename: 'key.pdf',
      size: '10',
    });
    // No blob/binary field is leaked.
    expect(file).not.toHaveProperty('data');
    expect(file).not.toHaveProperty('blob');
    expect(file).not.toHaveProperty('buffer');
  });

  it('exportData never leaks auth secrets (password hash, MFA secret)', async () => {
    const user = await createUser({
      mfaSecret: 'SUPERSECRET',
      mfaEnabled: true,
    });

    const result = await service.exportData(user.id);
    const serialized = JSON.stringify(result);

    expect(serialized).not.toContain('SUPERSECRET');
    expect(serialized).not.toContain(user.password);
    // The exported user DTO carries no secret-bearing fields.
    expect(result.user).not.toHaveProperty('password');
    expect(result.user).not.toHaveProperty('mfaSecret');
    // No auth-artifact tables are exported.
    expect(result.data).not.toHaveProperty('sessions');
    expect(result.data).not.toHaveProperty('passwordResetTokens');
    expect(result.data).not.toHaveProperty('mfaRecoveryCodes');
  });

  it('exportData is strictly scoped to the requesting user', async () => {
    const me = await createUser();
    const other = await createUser();
    await prisma.note.create({ data: { title: 'mine', ownerId: me.id } });
    await prisma.note.create({ data: { title: 'theirs', ownerId: other.id } });

    const result = await service.exportData(me.id);
    expect(result.data.notes).toHaveLength(1);
    expect(result.data.notes[0]).toMatchObject({ title: 'mine' });
  });
});
