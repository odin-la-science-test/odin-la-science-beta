import { BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, type TestingModule } from '@nestjs/testing';
import * as argon2 from 'argon2';

import { startTestPostgres, type TestPostgresHandle } from '../../test/helpers/test-postgres';
import { EmailQueueService } from '../email/email-queue.service';
import { PrismaService } from '../prisma/prisma.service';
import { PasswordResetService } from './password-reset.service';

// Isolate the HIBP check: no network calls in tests
jest.mock('./util/hibp', () => ({
  assertPasswordNotBreached: jest.fn().mockResolvedValue(undefined),
}));

const mockEmail = { enqueue: jest.fn().mockResolvedValue(undefined) };
const mockConfig = { get: jest.fn().mockReturnValue('http://localhost:3000') };

describe('PasswordResetService (integration)', () => {
  let pg: TestPostgresHandle;
  let service: PasswordResetService;
  let prisma: PrismaService;

  beforeAll(async () => {
    pg = await startTestPostgres();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PasswordResetService,
        PrismaService,
        { provide: EmailQueueService, useValue: mockEmail },
        { provide: ConfigService, useValue: mockConfig },
      ],
    }).compile();

    service = module.get(PasswordResetService);
    prisma = module.get(PrismaService);
    await prisma.onModuleInit();
  }, 60_000);

  afterAll(async () => {
    await prisma?.onApplicationShutdown();
    await pg.cleanup();
  }, 60_000);

  afterEach(async () => {
    jest.clearAllMocks();
    await prisma.userSession.deleteMany();
    await prisma.passwordResetToken.deleteMany();
    await prisma.user.deleteMany();
  });

  async function createLocalUser() {
    const hash = await argon2.hash('OldPassword123!', {
      type: argon2.argon2id,
    });
    return prisma.user.create({
      data: {
        email: `reset-${Date.now()}@ols.fr`,
        firstName: 'Reset',
        lastName: 'User',
        password: hash,
        emailVerified: true,
        authProvider: 'LOCAL',
      },
    });
  }

  // ─── requestPasswordReset ─────────────────────────────────────────────────

  it('requestPasswordReset creates a token and sends an email for a LOCAL account', async () => {
    const user = await createLocalUser();
    await service.requestPasswordReset(user.email, '127.0.0.1');

    const token = await prisma.passwordResetToken.findFirst({
      where: { userId: user.id },
    });
    expect(token).not.toBeNull();
    expect(token!.used).toBe(false);
    expect(mockEmail.enqueue).toHaveBeenCalledTimes(1);
  });

  it('requestPasswordReset does nothing for an OAuth account (anti-enumeration)', async () => {
    const oauthEmail = `oauth-${Date.now()}@ols.fr`;
    await prisma.user.create({
      data: {
        email: oauthEmail,
        firstName: 'Google',
        lastName: 'User',
        emailVerified: true,
        authProvider: 'GOOGLE',
        externalId: `google-${Date.now()}`,
      },
    });
    // Must not throw and must not send an email
    await expect(service.requestPasswordReset(oauthEmail, '127.0.0.1')).resolves.toBeUndefined();
    expect(mockEmail.enqueue).not.toHaveBeenCalled();
  });

  it('requestPasswordReset replaces an existing unused token', async () => {
    const user = await createLocalUser();
    await service.requestPasswordReset(user.email, '127.0.0.1');
    await service.requestPasswordReset(user.email, '127.0.0.1');

    const tokens = await prisma.passwordResetToken.findMany({
      where: { userId: user.id },
    });
    expect(tokens).toHaveLength(1);
  });

  // ─── resetPassword ────────────────────────────────────────────────────────

  it('resetPassword with a valid token updates the password', async () => {
    const user = await createLocalUser();
    await service.requestPasswordReset(user.email, '127.0.0.1');
    const callArg = mockEmail.enqueue.mock.calls[0][0];
    const rawToken = new URL(callArg.context.resetUrl).searchParams.get('token')!;

    await service.resetPassword(rawToken, 'NewPassword!Secure456', '127.0.0.1');

    const updated = await prisma.user.findUnique({ where: { id: user.id } });
    const valid = await argon2.verify(updated!.password!, 'NewPassword!Secure456');
    expect(valid).toBe(true);
  });

  it('resetPassword invalidates the token after use', async () => {
    const user = await createLocalUser();
    await service.requestPasswordReset(user.email, '127.0.0.1');
    const callArg = mockEmail.enqueue.mock.calls[0][0];
    const rawToken = new URL(callArg.context.resetUrl).searchParams.get('token')!;

    await service.resetPassword(rawToken, 'NewPassword!Secure456', '127.0.0.1');
    const token = await prisma.passwordResetToken.findFirst({
      where: { userId: user.id },
    });
    expect(token!.used).toBe(true);
  });

  it('resetPassword throws BadRequestException for empty token', async () => {
    await expect(service.resetPassword('', 'NewPassword!Secure456', '127.0.0.1')).rejects.toThrow(
      BadRequestException,
    );
  });

  it('resetPassword throws BadRequestException for unknown token', async () => {
    await expect(
      service.resetPassword('token-inexistant', 'NewPassword!Secure456', '127.0.0.1'),
    ).rejects.toThrow(BadRequestException);
  });

  it('resetPassword throws BadRequestException for expired token', async () => {
    const user = await createLocalUser();
    await service.requestPasswordReset(user.email, '127.0.0.1');
    await prisma.passwordResetToken.updateMany({
      where: { userId: user.id },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });
    const callArg = mockEmail.enqueue.mock.calls[0][0];
    const rawToken = new URL(callArg.context.resetUrl).searchParams.get('token')!;
    await expect(
      service.resetPassword(rawToken, 'NewPassword!Secure456', '127.0.0.1'),
    ).rejects.toThrow(BadRequestException);
  });

  it('resetPassword revokes existing sessions', async () => {
    const user = await createLocalUser();
    await prisma.userSession.create({
      data: {
        userId: user.id,
        refreshTokenHash: 'hash-test-session',
        deviceInfo: 'test-agent',
        ipAddress: '127.0.0.1',
        expiresAt: new Date(Date.now() + 60_000),
      },
    });
    await service.requestPasswordReset(user.email, '127.0.0.1');
    const callArg = mockEmail.enqueue.mock.calls[0][0];
    const rawToken = new URL(callArg.context.resetUrl).searchParams.get('token')!;

    await service.resetPassword(rawToken, 'NewPassword!Secure456', '127.0.0.1');

    // AgDR-0186 soft-revoke: sessions stay in DB with revokedAt set, so we
    // filter on active sessions (revokedAt: null) to assert post-reset state.
    const activeSessions = await prisma.userSession.findMany({
      where: { userId: user.id, revokedAt: null },
    });
    expect(activeSessions).toHaveLength(0);
  });
});
