// Prevents the otplib ESM import chain (auth.service → mfa.service → otplib)
import { NotFoundException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, type TestingModule } from '@nestjs/testing';

import { PrismaService } from '../prisma/prisma.service';
import { UserDto } from '../user/dto/user.dto';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { EmailVerificationService } from './email-verification.service';
import { PasswordResetService } from './password-reset.service';

jest.mock('otplib', () => ({
  authenticator: { options: {}, generate: jest.fn(), verify: jest.fn() },
}));
jest.mock('./mfa.service');
jest.mock('./auth.service');

// ─── Mocks ───────────────────────────────────────────────────────────────────

function mockReply() {
  return { cookie: jest.fn(), clearCookie: jest.fn() } as any;
}

function mockReq(overrides: Record<string, unknown> = {}) {
  return {
    cookies: {},
    headers: { 'user-agent': 'test-agent' },
    socket: { remoteAddress: '127.0.0.1' },
    ...overrides,
  } as any;
}

const mockAuthService = {
  register: jest.fn(),
  login: jest.fn(),
  logout: jest.fn(),
  refresh: jest.fn(),
  createGuestToken: jest.fn(),
};

const mockEmailVerificationService = {
  verifyEmail: jest.fn(),
  resendVerification: jest.fn(),
};

const mockPasswordResetService = {
  requestPasswordReset: jest.fn(),
  resetPassword: jest.fn(),
};

const mockPrisma = {
  user: { findUnique: jest.fn() },
};

const mockConfig = {
  get: jest.fn((key: string, fallback?: unknown) => fallback ?? '900'),
};

// ─── Factory ─────────────────────────────────────────────────────────────────

async function buildController(): Promise<AuthController> {
  const module: TestingModule = await Test.createTestingModule({
    controllers: [AuthController],
    providers: [
      { provide: AuthService, useValue: mockAuthService },
      {
        provide: EmailVerificationService,
        useValue: mockEmailVerificationService,
      },
      { provide: PasswordResetService, useValue: mockPasswordResetService },
      { provide: PrismaService, useValue: mockPrisma },
      { provide: ConfigService, useValue: mockConfig },
    ],
  }).compile();
  return module.get(AuthController);
}

// ─── Tests ───────────────────────────────────────────────────────────────────

describe('AuthController', () => {
  let controller: AuthController;

  const testUser = {
    id: 1n,
    email: 'test@ols.fr',
    firstName: 'Test',
    lastName: 'User',
    role: 'STUDENT',
    avatarId: null,
    authProvider: 'LOCAL' as const,
    emailVerified: true,
    mustChangePassword: false,
    password: 'hash',
    externalId: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    controller = await buildController();
  });

  // ─── register ──────────────────────────────────────────────────────────────

  it('register calls authService.register and returns an AuthResponseDto', async () => {
    mockAuthService.register.mockResolvedValue({
      accessToken: 'access',
      refreshToken: 'refresh',
      user: testUser,
    });

    const result = await controller.register(
      {
        email: 'test@ols.fr',
        password: 'Password123!',
        firstName: 'Test',
        lastName: 'User',
      },
      mockReq(),
      mockReply(),
    );

    expect(mockAuthService.register).toHaveBeenCalledTimes(1);
    expect(result.user.email).toBe('test@ols.fr');
    expect(result.expiresIn).toBeDefined();
  });

  // ─── login ─────────────────────────────────────────────────────────────────

  it('login calls authService.login and returns an AuthResponseDto', async () => {
    mockAuthService.login.mockResolvedValue({
      accessToken: 'access',
      refreshToken: 'refresh',
      user: testUser,
    });

    const result = await controller.login(
      { email: 'test@ols.fr', password: 'Password123!' },
      mockReq(),
      mockReply(),
    );

    expect(mockAuthService.login).toHaveBeenCalledTimes(1);
    expect(result.user.email).toBe('test@ols.fr');
  });

  // ─── logout ────────────────────────────────────────────────────────────────

  it('logout calls authService.logout with the sessionId', async () => {
    mockAuthService.logout.mockResolvedValue(undefined);
    const reply = mockReply();

    await controller.logout(
      mockReq({
        user: {
          id: 1n,
          email: 'test@ols.fr',
          role: 'STUDENT',
          sessionId: 'sess-1',
          isGuest: false,
        },
      }),
      reply,
    );

    expect(mockAuthService.logout).toHaveBeenCalledWith('sess-1');
    expect(reply.clearCookie).toHaveBeenCalled();
  });

  it('logout does not throw if user has no sessionId', async () => {
    const reply = mockReply();
    await expect(
      controller.logout(mockReq({ user: { id: 1n, role: 'STUDENT', isGuest: false } }), reply),
    ).resolves.toBeUndefined();
    expect(mockAuthService.logout).not.toHaveBeenCalled();
  });

  // ─── me ────────────────────────────────────────────────────────────────────

  it('me returns the current user profile', async () => {
    mockPrisma.user.findUnique.mockResolvedValue(testUser);

    const result = await controller.me(
      mockReq({
        user: { id: 1n, email: 'test@ols.fr', role: 'STUDENT', isGuest: false },
      }),
    );

    expect(result).toBeInstanceOf(UserDto);
    expect(result.email).toBe('test@ols.fr');
  });

  it('me throws UnauthorizedException for a guest', async () => {
    await expect(
      controller.me(mockReq({ user: { id: 0n, isGuest: true, role: 'GUEST' } })),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('me throws NotFoundException if user was deleted between auth and request', async () => {
    mockPrisma.user.findUnique.mockResolvedValue(null);

    await expect(
      controller.me(mockReq({ user: { id: 99999n, isGuest: false, role: 'STUDENT' } })),
    ).rejects.toThrow(NotFoundException);
  });

  // ─── verifyEmail ───────────────────────────────────────────────────────────

  it('verifyEmail delegates to EmailVerificationService and returns success: true', async () => {
    mockEmailVerificationService.verifyEmail.mockResolvedValue(undefined);

    const result = await controller.verifyEmail('token-abc');

    expect(mockEmailVerificationService.verifyEmail).toHaveBeenCalledWith('token-abc');
    expect(result).toEqual({ success: true });
  });

  // ─── resendVerification ──────────────────────────────────────────────────

  it('resendVerification (public, email-in-body) delegates to the service and returns a generic success', async () => {
    mockEmailVerificationService.resendVerification.mockResolvedValue(undefined);

    const result = await controller.resendVerification({
      email: 'test@ols.fr',
    });

    expect(mockEmailVerificationService.resendVerification).toHaveBeenCalledWith('test@ols.fr');
    expect(result).toEqual({ success: true });
  });

  // ─── forgotPassword ────────────────────────────────────────────────────────

  it('forgotPassword delegates to PasswordResetService and returns success: true', async () => {
    mockPasswordResetService.requestPasswordReset.mockResolvedValue(undefined);

    const result = await controller.forgotPassword({ email: 'test@ols.fr' }, mockReq());

    expect(mockPasswordResetService.requestPasswordReset).toHaveBeenCalledWith(
      'test@ols.fr',
      expect.any(String),
    );
    expect(result).toEqual({ success: true });
  });

  // ─── resetPassword ─────────────────────────────────────────────────────────

  it('resetPassword delegates to PasswordResetService and returns success: true', async () => {
    mockPasswordResetService.resetPassword.mockResolvedValue(undefined);

    const result = await controller.resetPassword(
      { token: 'tok', newPassword: 'NewPass!123' },
      mockReq(),
    );

    expect(mockPasswordResetService.resetPassword).toHaveBeenCalledWith(
      'tok',
      'NewPass!123',
      expect.any(String),
    );
    expect(result).toEqual({ success: true });
  });

  // ─── guest ─────────────────────────────────────────────────────────────────

  it('guest returns a guest token', async () => {
    mockAuthService.createGuestToken.mockResolvedValue({
      accessToken: 'guest-token',
      guestId: 'uuid-guest',
      expiresIn: 3600,
    });

    const result = await controller.guest(mockReply());

    expect(result.user.role).toBe('GUEST');
    expect(result.expiresIn).toBe(3600);
  });
});
