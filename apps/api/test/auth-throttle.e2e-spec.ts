// Tests : vérification que le rate limiting retourne 429 sur /auth/login
// Module test isolé pour ne pas dépendre de Redis ni de la DB.

import { type INestApplication, UnauthorizedException, VersioningType } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { Test, type TestingModule } from '@nestjs/testing';
import { ThrottlerModule } from '@nestjs/throttler';
import request from 'supertest';
import type { App } from 'supertest/types';

import { AuthController } from '../src/auth/auth.controller';
import { AuthService } from '../src/auth/auth.service';
import { EmailVerificationService } from '../src/auth/email-verification.service';
import { PasswordResetService } from '../src/auth/password-reset.service';
import { ThrottlerBehindProxyGuard } from '../src/auth/throttler-behind-proxy.guard';
import { AppValidationPipe } from '../src/common/validation/app-validation.pipe';
import { PrismaService } from '../src/prisma/prisma.service';

jest.mock('otplib', () => ({
  authenticator: { options: {}, generate: jest.fn(), verify: jest.fn() },
}));

// Mock login rejects avec UnauthorizedException (HttpException → 401, pas 500)
const mockAuthService = {
  login: jest.fn().mockRejectedValue(new UnauthorizedException()),
  register: jest.fn().mockRejectedValue(new UnauthorizedException()),
  logout: jest.fn(),
  refresh: jest.fn().mockRejectedValue(new UnauthorizedException()),
  createGuestToken: jest.fn(),
};

const mockPrisma = { user: { findUnique: jest.fn() } };
const mockConfig = {
  get: jest.fn((k: string, d?: unknown) => d ?? ''),
  getOrThrow: jest.fn(),
};

describe('Auth — throttling (429 rate limiting)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [
        // Le ThrottlerModule.forRoot fournit le storage in-memory.
        // Le handler a @Throttle({ auth: { limit: 10 } }) — on en a besoin de 11 pour 429.
        ThrottlerModule.forRoot([{ name: 'auth', ttl: 60_000, limit: 10 }]),
      ],
      controllers: [AuthController],
      providers: [
        { provide: AuthService, useValue: mockAuthService },
        {
          provide: EmailVerificationService,
          useValue: { verifyEmail: jest.fn(), resendVerification: jest.fn() },
        },
        {
          provide: PasswordResetService,
          useValue: {
            requestPasswordReset: jest.fn(),
            resetPassword: jest.fn(),
          },
        },
        { provide: PrismaService, useValue: mockPrisma },
        { provide: ConfigService, useValue: mockConfig },
        { provide: APP_GUARD, useClass: ThrottlerBehindProxyGuard },
      ],
    }).compile();

    app = module.createNestApplication();
    // Mirror main.ts (AgDR-0077): 'api' prefix + URI versioning → /api/v1/.
    app.setGlobalPrefix('api');
    app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
    // Prod parity (AgDR-0065): the Zod pipe, not class-validator's (#253).
    app.useGlobalPipes(new AppValidationPipe());
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('POST /api/v1/auth/login retourne 429 après 10 tentatives (auth tier)', async () => {
    const payload = { email: 'throttle@ols.fr', password: 'WrongPass1!' };
    const statuses: number[] = [];

    // 12 requêtes séquentielles — les 10 premières → 401, la 11e → 429
    for (let i = 0; i < 12; i++) {
      const res = await request(app.getHttpServer()).post('/api/v1/auth/login').send(payload);
      statuses.push(res.status);
    }

    const got429 = statuses.includes(429);
    expect(got429).toBe(true);
    // Les premières requêtes retournent 401 (mock UnauthorizedException)
    const firstFew = statuses.slice(0, 3);
    expect(firstFew.every((s) => s === 401)).toBe(true);
  });
}, 30_000);
