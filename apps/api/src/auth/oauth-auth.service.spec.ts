import { ConfigService } from '@nestjs/config';
import { Test, type TestingModule } from '@nestjs/testing';
import { AuthProvider, type User } from '@prisma/client';
import type { Request } from 'express';
import { getLoggerToken } from 'nestjs-pino';

import { PrismaService } from '../prisma/prisma.service';
import { AuthService } from './auth.service';
import { CasClient } from './cas.client';
import { AuthProviderConflictException } from './exceptions/auth-provider-conflict.exception';
import { OAuthAuthService } from './oauth-auth.service';

// Characterization tests pinning the CURRENT OAuth auth behavior ahead of the
// openid-client migration (Cat 2-H, deferred — cf. ALIGNMENT.local.md). The
// token-exchange mechanism (GoogleOAuthClient / CasClient) will be replaced by
// Passport + openid-client, but the account-linking policy in findOrCreateOAuthUser
// and the provider-profile → user field mapping below are OLS business logic the
// migration MUST preserve. These tests are the baseline to diff the migration against.

jest.mock('otplib', () => ({
  authenticator: { options: {}, generate: jest.fn(), verify: jest.fn() },
  generateSecret: jest.fn(() => 'TESTSECRET'),
  generateURI: jest.fn(() => 'otpauth://totp/Test?secret=TESTSECRET'),
  verifySync: jest.fn(),
}));

const TOKENS = {
  accessToken: 'access-tok',
  refreshToken: 'refresh-tok',
  sessionId: 'sess-1',
};

const makeUser = (overrides: Partial<User> = {}): User => {
  const merged: Partial<User> = {
    id: 1n,
    email: 'user@example.com',
    firstName: 'First',
    lastName: 'Last',
    authProvider: AuthProvider.GOOGLE,
    externalId: 'ext-1',
    emailVerified: true,
    password: null,
    ...overrides,
  };
  return merged as User;
};

const fakeRequest = { headers: {} } as unknown as Request;

describe('OAuthAuthService', () => {
  let service: OAuthAuthService;
  let prisma: {
    user: { findUnique: jest.Mock; update: jest.Mock; create: jest.Mock };
  };
  let authService: { createSessionForUser: jest.Mock };
  let casClient: { validateTicket: jest.Mock };
  let config: { get: jest.Mock };

  beforeEach(async () => {
    prisma = {
      user: { findUnique: jest.fn(), update: jest.fn(), create: jest.fn() },
    };
    authService = {
      createSessionForUser: jest.fn().mockResolvedValue(TOKENS),
    };
    casClient = { validateTicket: jest.fn() };
    config = { get: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OAuthAuthService,
        {
          provide: getLoggerToken(OAuthAuthService.name),
          useValue: {
            info: jest.fn(),
            warn: jest.fn(),
            error: jest.fn(),
            debug: jest.fn(),
          },
        },
        { provide: PrismaService, useValue: prisma },
        { provide: AuthService, useValue: authService },
        { provide: CasClient, useValue: casClient },
        { provide: ConfigService, useValue: config },
      ],
    }).compile();

    service = module.get(OAuthAuthService);
  });

  describe('findOrCreateOAuthUser — account-linking policy', () => {
    it('creates a new user with lowercased email, verified flag, and null password', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      const created = makeUser({ email: 'new@example.com' });
      prisma.user.create.mockResolvedValue(created);

      const result = await service.findOrCreateOAuthUser(
        'New@Example.COM',
        AuthProvider.GOOGLE,
        'sub-1',
        'Ada',
        'Lovelace',
      );

      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { email: 'new@example.com' },
      });
      expect(prisma.user.create).toHaveBeenCalledWith({
        data: {
          email: 'new@example.com',
          firstName: 'Ada',
          lastName: 'Lovelace',
          authProvider: AuthProvider.GOOGLE,
          externalId: 'sub-1',
          emailVerified: true,
          password: null,
        },
      });
      expect(result).toBe(created);
    });

    it('returns the existing user untouched when provider matches and externalId is already set', async () => {
      const existing = makeUser({
        authProvider: AuthProvider.GOOGLE,
        externalId: 'ext-1',
      });
      prisma.user.findUnique.mockResolvedValue(existing);

      const result = await service.findOrCreateOAuthUser(
        'user@example.com',
        AuthProvider.GOOGLE,
        'sub-1',
        'F',
        'L',
      );

      expect(prisma.user.update).not.toHaveBeenCalled();
      expect(prisma.user.create).not.toHaveBeenCalled();
      expect(result).toBe(existing);
    });

    it('links the externalId onto the existing user when it was missing', async () => {
      const existing = makeUser({
        id: 7n,
        authProvider: AuthProvider.GOOGLE,
        externalId: null,
      });
      prisma.user.findUnique.mockResolvedValue(existing);
      const updated = makeUser({ id: 7n, externalId: 'sub-1' });
      prisma.user.update.mockResolvedValue(updated);

      const result = await service.findOrCreateOAuthUser(
        'user@example.com',
        AuthProvider.GOOGLE,
        'sub-1',
        'F',
        'L',
      );

      expect(prisma.user.update).toHaveBeenCalledWith({
        where: { id: 7n },
        data: { externalId: 'sub-1' },
      });
      expect(result).toBe(updated);
    });

    it('does not update when externalId is missing on both the account and the profile', async () => {
      const existing = makeUser({
        authProvider: AuthProvider.GOOGLE,
        externalId: null,
      });
      prisma.user.findUnique.mockResolvedValue(existing);

      const result = await service.findOrCreateOAuthUser(
        'user@example.com',
        AuthProvider.GOOGLE,
        '',
        'F',
        'L',
      );

      expect(prisma.user.update).not.toHaveBeenCalled();
      expect(result).toBe(existing);
    });

    it('throws AuthProviderConflictException when the email is registered with a different provider', async () => {
      const existing = makeUser({ authProvider: AuthProvider.CAS_UNIV_LILLE });
      prisma.user.findUnique.mockResolvedValue(existing);

      await expect(
        service.findOrCreateOAuthUser('user@example.com', AuthProvider.GOOGLE, 'sub-1', 'F', 'L'),
      ).rejects.toBeInstanceOf(AuthProviderConflictException);
      expect(prisma.user.update).not.toHaveBeenCalled();
      expect(prisma.user.create).not.toHaveBeenCalled();
    });
  });

  describe('authenticateWithGoogle', () => {
    it('maps the verified Google claims to a user and returns a session bundle', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      const created = makeUser({ email: 'g@example.com' });
      prisma.user.create.mockResolvedValue(created);

      const result = await service.authenticateWithGoogle(
        {
          sub: 'g-sub',
          email: 'g@example.com',
          given_name: 'Grace',
          family_name: 'Hopper',
        },
        'device-x',
        '127.0.0.1',
        fakeRequest,
      );

      expect(prisma.user.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            email: 'g@example.com',
            firstName: 'Grace',
            lastName: 'Hopper',
            authProvider: AuthProvider.GOOGLE,
            externalId: 'g-sub',
          }),
        }),
      );
      expect(authService.createSessionForUser).toHaveBeenCalledWith(
        created,
        'device-x',
        '127.0.0.1',
        fakeRequest,
      );
      expect(result).toEqual({ user: created, ...TOKENS });
    });

    it('defaults missing given_name/family_name to empty strings', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      prisma.user.create.mockResolvedValue(makeUser());

      await service.authenticateWithGoogle(
        { sub: 'g-sub', email: 'g@example.com' },
        'device-x',
        '127.0.0.1',
      );

      expect(prisma.user.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ firstName: '', lastName: '' }),
        }),
      );
    });

    it('rejects a Google account with no email claim', async () => {
      await expect(
        service.authenticateWithGoogle({ sub: 'g-sub' }, 'device-x', '127.0.0.1'),
      ).rejects.toThrow();
    });
  });

  describe('authenticateWithCas', () => {
    it('validates the ticket against CAS_SERVICE_URL, maps the profile, and returns a session bundle', async () => {
      config.get.mockReturnValue('https://app/cas-callback');
      casClient.validateTicket.mockResolvedValue({
        uid: 'u123',
        email: 'c@univ-lille.fr',
        firstName: 'Alan',
        lastName: 'Turing',
      });
      prisma.user.findUnique.mockResolvedValue(null);
      const created = makeUser({
        email: 'c@univ-lille.fr',
        authProvider: AuthProvider.CAS_UNIV_LILLE,
      });
      prisma.user.create.mockResolvedValue(created);

      const result = await service.authenticateWithCas('cas-ticket', 'device-y', '127.0.0.1');

      expect(config.get).toHaveBeenCalledWith('CAS_SERVICE_URL');
      expect(casClient.validateTicket).toHaveBeenCalledWith(
        'cas-ticket',
        'https://app/cas-callback',
      );
      expect(prisma.user.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            email: 'c@univ-lille.fr',
            firstName: 'Alan',
            lastName: 'Turing',
            authProvider: AuthProvider.CAS_UNIV_LILLE,
            externalId: 'u123',
          }),
        }),
      );
      expect(authService.createSessionForUser).toHaveBeenCalledWith(
        created,
        'device-y',
        '127.0.0.1',
        undefined,
      );
      expect(result).toEqual({ user: created, ...TOKENS });
    });

    it('passes an empty service URL when CAS_SERVICE_URL is not configured', async () => {
      config.get.mockReturnValue(undefined);
      casClient.validateTicket.mockResolvedValue({
        uid: 'u1',
        email: 'c@univ-lille.fr',
        firstName: 'A',
        lastName: 'B',
      });
      prisma.user.findUnique.mockResolvedValue(
        makeUser({
          authProvider: AuthProvider.CAS_UNIV_LILLE,
          externalId: 'u1',
        }),
      );

      await service.authenticateWithCas('cas-ticket', 'device-y', '127.0.0.1');

      expect(casClient.validateTicket).toHaveBeenCalledWith('cas-ticket', '');
    });
  });
});
