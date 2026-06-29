import { BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, type TestingModule } from '@nestjs/testing';
import * as argon2 from 'argon2';

import { startTestPostgres, type TestPostgresHandle } from '../../test/helpers/test-postgres';
import { EmailQueueService } from '../email/email-queue.service';
import { PrismaService } from '../prisma/prisma.service';
import { EmailVerificationService } from './email-verification.service';

const mockEmail = { enqueue: jest.fn().mockResolvedValue(undefined) };
const mockConfig = { get: jest.fn().mockReturnValue('http://localhost:3000') };

describe('EmailVerificationService (integration)', () => {
  let pg: TestPostgresHandle;
  let service: EmailVerificationService;
  let prisma: PrismaService;

  beforeAll(async () => {
    pg = await startTestPostgres();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EmailVerificationService,
        PrismaService,
        { provide: EmailQueueService, useValue: mockEmail },
        { provide: ConfigService, useValue: mockConfig },
      ],
    }).compile();

    service = module.get(EmailVerificationService);
    prisma = module.get(PrismaService);
    await prisma.onModuleInit();
  }, 60_000);

  afterAll(async () => {
    await prisma?.onApplicationShutdown();
    await pg.cleanup();
  }, 60_000);

  afterEach(async () => {
    jest.clearAllMocks();
    await prisma.emailVerificationToken.deleteMany();
    await prisma.user.deleteMany();
  });

  async function createUser(emailVerified = false) {
    const hash = await argon2.hash('Password123!', { type: argon2.argon2id });
    return prisma.user.create({
      data: {
        email: `verify-${Date.now()}@ols.fr`,
        firstName: 'Test',
        lastName: 'User',
        password: hash,
        emailVerified,
        authProvider: 'LOCAL',
      },
    });
  }

  // ─── sendVerificationEmail ────────────────────────────────────────────────

  it('sendVerificationEmail creates a token and sends an email', async () => {
    const user = await createUser();
    await service.sendVerificationEmail(user);

    const token = await prisma.emailVerificationToken.findFirst({
      where: { userId: user.id },
    });
    expect(token).not.toBeNull();
    expect(token!.used).toBe(false);
    expect(mockEmail.enqueue).toHaveBeenCalledTimes(1);
  });

  it('sendVerificationEmail replaces the existing unused token', async () => {
    const user = await createUser();
    await service.sendVerificationEmail(user);
    await service.sendVerificationEmail(user);

    const tokens = await prisma.emailVerificationToken.findMany({
      where: { userId: user.id },
    });
    expect(tokens).toHaveLength(1);
  });

  // ─── verifyEmail ──────────────────────────────────────────────────────────

  it('verifyEmail with a valid token marks emailVerified and invalidates the token', async () => {
    const user = await createUser();
    await service.sendVerificationEmail(user);

    const tokenRecord = await prisma.emailVerificationToken.findFirst({
      where: { userId: user.id },
    });
    // Extract the rawToken from the URL sent in the email
    const callArg = mockEmail.enqueue.mock.calls[0][0];
    const rawToken = new URL(callArg.context.verifyUrl).searchParams.get('token')!;

    await service.verifyEmail(rawToken);

    const updated = await prisma.user.findUnique({ where: { id: user.id } });
    expect(updated!.emailVerified).toBe(true);

    const usedToken = await prisma.emailVerificationToken.findUnique({
      where: { id: tokenRecord!.id },
    });
    expect(usedToken!.used).toBe(true);
  });

  it('verifyEmail throws BadRequestException for empty token', async () => {
    await expect(service.verifyEmail('')).rejects.toThrow(BadRequestException);
  });

  it('verifyEmail throws BadRequestException for unknown token', async () => {
    await expect(service.verifyEmail('token-inexistant')).rejects.toThrow(BadRequestException);
  });

  it('verifyEmail throws BadRequestException if token already used', async () => {
    const user = await createUser();
    await service.sendVerificationEmail(user);
    const callArg = mockEmail.enqueue.mock.calls[0][0];
    const rawToken = new URL(callArg.context.verifyUrl).searchParams.get('token')!;

    await service.verifyEmail(rawToken);
    await expect(service.verifyEmail(rawToken)).rejects.toThrow(BadRequestException);
  });

  it('verifyEmail throws BadRequestException if token is expired', async () => {
    const user = await createUser();
    await service.sendVerificationEmail(user);
    // Manually expire the token
    await prisma.emailVerificationToken.updateMany({
      where: { userId: user.id },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });
    const callArg = mockEmail.enqueue.mock.calls[0][0];
    const rawToken = new URL(callArg.context.verifyUrl).searchParams.get('token')!;
    await expect(service.verifyEmail(rawToken)).rejects.toThrow(BadRequestException);
  });

  // ─── resendVerification ───────────────────────────────────────────────────

  // Anti-enumeration (AgDR-0188): the public resend endpoint must not reveal
  // whether the address exists or is already verified, so the service no-ops
  // silently rather than throwing in those two cases.
  it('resendVerification no-ops silently for a non-existent email (anti-enumeration)', async () => {
    await expect(service.resendVerification('nobody@nowhere.com')).resolves.toBeUndefined();
    expect(mockEmail.enqueue).not.toHaveBeenCalled();
  });

  it('resendVerification no-ops silently if email already verified (anti-enumeration)', async () => {
    const user = await createUser(true);
    await expect(service.resendVerification(user.email)).resolves.toBeUndefined();
    expect(mockEmail.enqueue).not.toHaveBeenCalled();
  });

  it('resendVerification sends an email for an unverified account', async () => {
    const user = await createUser(false);
    await service.resendVerification(user.email);
    expect(mockEmail.enqueue).toHaveBeenCalledTimes(1);
  });
});
