// Isolate ESM / native modules that are not Jest-compatible without transform
import { BadRequestException, ConflictException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test, type TestingModule } from '@nestjs/testing';
import * as argon2 from 'argon2';
import { getLoggerToken } from 'nestjs-pino';

import { PrismaService } from '../prisma/prisma.service';
import { AuthService, MAX_SESSIONS_PER_USER } from './auth.service';
import { EmailVerificationService } from './email-verification.service';
import { SessionLimitExceededException } from './exceptions/session-limit-exceeded.exception';
import { MfaService } from './mfa.service';

jest.mock('otplib', () => ({
  authenticator: { options: {}, generate: jest.fn(), verify: jest.fn() },
}));
jest.mock('./util/hibp', () => ({
  assertPasswordNotBreached: jest.fn().mockResolvedValue(undefined),
}));
jest.mock('./mfa.service');
jest.mock('./email-verification.service');
jest.mock('argon2', () => ({
  hash: jest.fn().mockResolvedValue('$argon2id$hashed'),
  verify: jest.fn().mockResolvedValue(true),
  needsRehash: jest.fn().mockReturnValue(false),
  argon2id: 1,
}));

// ─── Fixtures ─────────────────────────────────────────────────────────────────

const USER_ID = 1n;
// Test values — not real secrets
const ARGON2_MOCK_HASH = '$argon2id$hashed';
const VALID_PASS = 'TestPass1!';
const WRONG_PASS = 'BadTestPass!';
const TEST_EMAIL = 'test@ols.fr';

const userFixture = {
  id: USER_ID,
  email: TEST_EMAIL,
  password: ARGON2_MOCK_HASH,
  firstName: 'Test',
  lastName: 'User',
  role: 'STUDENT',
  avatarId: null,
  authProvider: 'LOCAL',
  externalId: null,
  emailVerified: true,
  mustChangePassword: false,
  mfaEnabled: false,
  mfaSecret: null,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const sessionFixture = {
  id: 'sess-abc',
  userId: USER_ID,
  refreshTokenHash: 'hash-abc',
  deviceInfo: 'Chrome',
  ipAddress: '127.0.0.1',
  deviceFingerprint: null,
  lastActiveAt: new Date(),
  createdAt: new Date(),
  expiresAt: new Date(Date.now() + 60_000),
};

// ─── Mocks ────────────────────────────────────────────────────────────────────

const mockPrisma = {
  user: {
    findUnique: jest.fn(),
    create: jest.fn(),
  },
  userSession: {
    findMany: jest.fn(),
    findFirst: jest.fn(),
    findUnique: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    updateMany: jest.fn(),
    delete: jest.fn(),
  },
  // AgDR-LOCAL-0038: register() auto-creates the user's personal lab (org).
  organization: { create: jest.fn() },
};

const mockJwt = {
  signAsync: jest.fn().mockResolvedValue('signed-token'),
};

const mockConfig = {
  get: jest.fn((key: string, fallback?: unknown) => {
    const values: Record<string, string> = {
      JWT_ACCESS_EXPIRATION: '900',
      JWT_REFRESH_EXPIRATION: '604800',
    };
    return values[key] ?? fallback ?? '900';
  }),
};

const mockEmailVerification = {
  sendVerificationEmail: jest.fn().mockResolvedValue(undefined),
};

const mockMfa = {
  verifyTotpWithReplayProtection: jest.fn().mockResolvedValue(true),
  useRecoveryCode: jest.fn().mockResolvedValue(true),
};

// ─── Factory ──────────────────────────────────────────────────────────────────

async function buildService(): Promise<AuthService> {
  const module: TestingModule = await Test.createTestingModule({
    providers: [
      AuthService,
      {
        provide: getLoggerToken(AuthService.name),
        useValue: {
          info: jest.fn(),
          warn: jest.fn(),
          error: jest.fn(),
          debug: jest.fn(),
        },
      },
      { provide: PrismaService, useValue: mockPrisma },
      { provide: JwtService, useValue: mockJwt },
      { provide: ConfigService, useValue: mockConfig },
      { provide: EmailVerificationService, useValue: mockEmailVerification },
      { provide: MfaService, useValue: mockMfa },
    ],
  }).compile();
  return module.get(AuthService);
}

function makeLoginDto(overrides: Record<string, unknown> = {}) {
  return { email: TEST_EMAIL, password: VALID_PASS, ...overrides } as any;
}

function makeRegisterDto(overrides: Record<string, unknown> = {}) {
  return {
    email: TEST_EMAIL,
    password: VALID_PASS,
    firstName: 'Test',
    lastName: 'User',
    ...overrides,
  } as any;
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(async () => {
    jest.clearAllMocks();
    // Permissive defaults
    mockPrisma.userSession.findMany.mockResolvedValue([]);
    mockPrisma.userSession.create.mockResolvedValue(sessionFixture);
    mockPrisma.userSession.delete.mockResolvedValue(undefined);
    service = await buildService();
  });

  // ─── register ─────────────────────────────────────────────────────────────

  describe('register', () => {
    it('creates a user and returns tokens for valid data', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);
      mockPrisma.user.create.mockResolvedValue(userFixture);

      const result = await service.register(makeRegisterDto(), 'Chrome', '127.0.0.1');

      expect(mockPrisma.user.create).toHaveBeenCalledTimes(1);
      expect(result.user.email).toBe(TEST_EMAIL);
      expect(result.accessToken).toBe('signed-token');
      expect(result.refreshToken).toBeDefined();
      // AgDR-LOCAL-0038: every signup creates a personal lab (single-member
      // org) with the new user as OWNER, so lab/compliance records always
      // have an owning organisation.
      expect(mockPrisma.organization.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          createdById: USER_ID,
          memberships: {
            create: { userId: USER_ID, role: 'OWNER', status: 'ACTIVE' },
          },
        }),
      });
    });

    it('throws ConflictException if an account already exists with this email', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(userFixture);

      await expect(service.register(makeRegisterDto(), 'Chrome', '127.0.0.1')).rejects.toThrow(
        ConflictException,
      );

      expect(mockPrisma.user.create).not.toHaveBeenCalled();
    });

    it('throws BadRequestException if email starts with "guest_"', async () => {
      // Forbidden prefix: guest_ (reserved for guest tokens)
      const guestEmail = ['guest', '_test@ols.fr'].join('');
      await expect(
        service.register(makeRegisterDto({ email: guestEmail }), 'Chrome', '127.0.0.1'),
      ).rejects.toThrow(BadRequestException);
    });

    it('normalizes the email to lowercase before creation', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);
      mockPrisma.user.create.mockResolvedValue(userFixture);

      await service.register(makeRegisterDto({ email: 'TEST@OLS.FR' }), 'Chrome', '127.0.0.1');

      expect(mockPrisma.user.findUnique).toHaveBeenCalledWith({
        where: { email: 'test@ols.fr' },
      });
    });

    it('sends a verification email after creation (fire-and-forget)', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);
      mockPrisma.user.create.mockResolvedValue(userFixture);

      await service.register(makeRegisterDto(), 'Chrome', '127.0.0.1');

      expect(mockEmailVerification.sendVerificationEmail).toHaveBeenCalledWith(userFixture);
    });
  });

  // ─── login ────────────────────────────────────────────────────────────────

  describe('login', () => {
    it('returns tokens for valid credentials', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(userFixture);
      (argon2.verify as jest.Mock).mockResolvedValue(true);

      const result = await service.login(makeLoginDto(), 'Chrome', '127.0.0.1');

      expect(result.accessToken).toBe('signed-token');
      expect(result.user.email).toBe(TEST_EMAIL);
    });

    it('throws UnauthorizedException if the user is not found', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);

      await expect(service.login(makeLoginDto(), 'Chrome', '127.0.0.1')).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('throws UnauthorizedException if the password is incorrect', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(userFixture);
      (argon2.verify as jest.Mock).mockResolvedValue(false);

      await expect(
        service.login(makeLoginDto({ password: WRONG_PASS }), 'Chrome', '127.0.0.1'),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('throws UnauthorizedException if the user has no password (OAuth account)', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({
        ...userFixture,
        password: null,
      });

      await expect(service.login(makeLoginDto(), 'Chrome', '127.0.0.1')).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('throws SessionLimitExceededException with activeSessions at the body root', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(userFixture);
      (argon2.verify as jest.Mock).mockResolvedValue(true);

      const activeSessions = Array.from({ length: MAX_SESSIONS_PER_USER }, (_, i) => ({
        ...sessionFixture,
        id: `sess-${i}`,
      }));
      mockPrisma.userSession.findMany.mockResolvedValue(activeSessions);

      const error = await service
        .login(makeLoginDto(), 'Chrome', '127.0.0.1')
        .catch((e: unknown) => e);

      expect(error).toBeInstanceOf(SessionLimitExceededException);
      // The login SessionLimitDialog narrows on `activeSessions` at the body
      // ROOT (not nested under `params`). Lock the flat shape so the dialog
      // keeps opening — the regression that silently locked users out on a 409.
      const body = (error as SessionLimitExceededException).getResponse() as Record<
        string,
        unknown
      >;
      expect(body.code).toBe('auth.session_limit_exceeded');
      expect(body.maxSessions).toBe(MAX_SESSIONS_PER_USER);
      expect(Array.isArray(body.activeSessions)).toBe(true);
      expect(body.params).toBeUndefined();
    });

    it('throws UnauthorizedException when MFA is enabled and no code is provided', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({
        ...userFixture,
        mfaEnabled: true,
      });
      (argon2.verify as jest.Mock).mockResolvedValue(true);

      const error = await service
        .login(makeLoginDto(), 'Chrome', '127.0.0.1')
        .catch((e: unknown) => e);
      expect(error).toBeInstanceOf(UnauthorizedException);
      // AgDR-0079: carries the precise registry code, not the generic 401 fallback.
      expect((error as UnauthorizedException).getResponse()).toMatchObject({
        mfaRequired: true,
        code: 'auth.mfa_required',
      });
    });

    it('allows login when MFA is enabled and a valid TOTP code is provided', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({
        ...userFixture,
        mfaEnabled: true,
      });
      (argon2.verify as jest.Mock).mockResolvedValue(true);
      mockMfa.verifyTotpWithReplayProtection.mockResolvedValue(true);

      const result = await service.login(
        makeLoginDto({ mfaCode: '123456' }),
        'Chrome',
        '127.0.0.1',
      );

      expect(result.accessToken).toBe('signed-token');
    });

    it('throws UnauthorizedException when MFA is enabled and TOTP code is invalid', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({
        ...userFixture,
        mfaEnabled: true,
      });
      (argon2.verify as jest.Mock).mockResolvedValue(true);
      mockMfa.verifyTotpWithReplayProtection.mockResolvedValue(false);

      const error = await service
        .login(makeLoginDto({ mfaCode: '000000' }), 'Chrome', '127.0.0.1')
        .catch((e: unknown) => e);
      expect(error).toBeInstanceOf(UnauthorizedException);
      // AgDR-0079: precise registry code instead of the generic 401 fallback.
      expect((error as UnauthorizedException).getResponse()).toMatchObject({
        code: 'auth.mfa_invalid',
      });
    });

    it('allows login when MFA is enabled and a valid recovery code is provided', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({
        ...userFixture,
        mfaEnabled: true,
      });
      (argon2.verify as jest.Mock).mockResolvedValue(true);
      mockMfa.useRecoveryCode.mockResolvedValue(true);

      const result = await service.login(
        makeLoginDto({ recoveryCode: 'abcdef1234567890abcd' }),
        'Chrome',
        '127.0.0.1',
      );

      expect(result.accessToken).toBe('signed-token');
    });

    it('throws UnauthorizedException when MFA is enabled and recovery code is invalid', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({
        ...userFixture,
        mfaEnabled: true,
      });
      (argon2.verify as jest.Mock).mockResolvedValue(true);
      mockMfa.useRecoveryCode.mockResolvedValue(false);

      const error = await service
        .login(makeLoginDto({ recoveryCode: '00000000000000000000' }), 'Chrome', '127.0.0.1')
        .catch((e: unknown) => e);
      expect(error).toBeInstanceOf(UnauthorizedException);
      // AgDR-0079: invalid recovery code shares the MFA-invalid registry code.
      expect((error as UnauthorizedException).getResponse()).toMatchObject({
        code: 'auth.mfa_invalid',
      });
    });
  });

  // ─── refresh ──────────────────────────────────────────────────────────────

  describe('refresh', () => {
    it('returns new tokens for a valid refresh token', async () => {
      mockPrisma.userSession.findFirst.mockResolvedValue({
        ...sessionFixture,
        user: userFixture,
      });

      const result = await service.refresh('valid-refresh-token', 'Chrome', '127.0.0.1');

      expect(result.accessToken).toBe('signed-token');
      // AgDR-0186: rotate soft-revokes the old session row instead of deleting it,
      // so a later replay of the same refresh token can be flagged as compromise.
      expect(mockPrisma.userSession.update).toHaveBeenCalledWith({
        where: { id: sessionFixture.id },
        data: { revokedAt: expect.any(Date) },
      });
    });

    it('throws UnauthorizedException if refresh token is empty', async () => {
      await expect(service.refresh('', 'Chrome', '127.0.0.1')).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('throws UnauthorizedException if session is not found', async () => {
      mockPrisma.userSession.findFirst.mockResolvedValue(null);

      await expect(service.refresh('unknown-token', 'Chrome', '127.0.0.1')).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('throws UnauthorizedException if session is expired', async () => {
      mockPrisma.userSession.findFirst.mockResolvedValue({
        ...sessionFixture,
        expiresAt: new Date(Date.now() - 1000),
        user: userFixture,
      });

      const error = await service
        .refresh('expired-token', 'Chrome', '127.0.0.1')
        .catch((e: unknown) => e);
      expect(error).toBeInstanceOf(UnauthorizedException);
      // AgDR-0079: precise registry code instead of the generic 401 fallback.
      expect((error as UnauthorizedException).getResponse()).toMatchObject({
        code: 'auth.session_expired',
      });
    });

    it('throws + revokes when the session has been idle over 30 min (AgDR-0186)', async () => {
      mockPrisma.userSession.findFirst.mockResolvedValue({
        ...sessionFixture, // expiresAt is in the future → only the idle gate fires
        lastActiveAt: new Date(Date.now() - 31 * 60_000),
        user: userFixture,
      });

      const error = await service
        .refresh('idle-token', 'Chrome', '127.0.0.1')
        .catch((e: unknown) => e);

      expect(error).toBeInstanceOf(UnauthorizedException);
      expect((error as UnauthorizedException).getResponse()).toMatchObject({
        code: 'auth.session_expired',
      });
      // the idle session is force-revoked (re-login required)
      expect(mockPrisma.userSession.update).toHaveBeenCalledWith({
        where: { id: sessionFixture.id },
        data: { revokedAt: expect.any(Date) },
      });
    });
  });

  // ─── logout ───────────────────────────────────────────────────────────────

  describe('logout', () => {
    it('soft-revokes the session and resolves without error', async () => {
      mockPrisma.userSession.update.mockResolvedValue(undefined);

      await expect(service.logout('sess-abc')).resolves.toBeUndefined();
      // AgDR-0186 soft-revoke: keep the row to detect future refresh-token replays.
      expect(mockPrisma.userSession.update).toHaveBeenCalledWith({
        where: { id: 'sess-abc' },
        data: { revokedAt: expect.any(Date) },
      });
    });

    it('does not throw if the session no longer exists', async () => {
      mockPrisma.userSession.update.mockRejectedValue(new Error('not found'));

      await expect(service.logout('sess-unknown')).resolves.toBeUndefined();
    });
  });

  // ─── createGuestToken ─────────────────────────────────────────────────────

  describe('createGuestToken', () => {
    it('returns an accessToken with GUEST role', async () => {
      const result = await service.createGuestToken();

      expect(result.accessToken).toBe('signed-token');
      expect(result.guestId).toMatch(/^guest_/);
      expect(result.expiresIn).toBe(900);
    });

    it('signs the token with isGuest: true and role: GUEST', async () => {
      await service.createGuestToken();

      expect(mockJwt.signAsync).toHaveBeenCalledWith(
        expect.objectContaining({ role: 'GUEST', isGuest: true }),
        expect.any(Object),
      );
    });
  });
});
