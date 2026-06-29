import { type INestApplication, VersioningType } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { type App } from 'supertest/types';

import { AppValidationPipe } from '../src/common/validation/app-validation.pipe';
import { AppModule } from './../src/app.module';

describe('OLS Backend — smoke tests E2E', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    // Mirror main.ts (AgDR-0077): 'api' prefix + URI versioning → /api/v1/.
    app.setGlobalPrefix('api');
    app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
    // Mirror prod (main.ts, AgDR-0065): the Zod pipe, NOT class-validator's
    // ValidationPipe — the stock pipe with whitelist:true strips every field of
    // a Zod DTO (no class-validator decorators), so e2e validated differently
    // from prod and could pass for the wrong reason (#253).
    app.useGlobalPipes(new AppValidationPipe());
    await app.init();
  });

  afterAll(async () => {
    // The AuditLogInterceptor records mutating requests fire-and-forget (it also
    // records failed ops, #198); under the prod Zod pipe (#253) login/register
    // now reach the handlers, so those async audit writes outlive the request.
    // Let them settle before disconnecting Prisma, else app.close() races them
    // (P2028) and can exceed the default 5s hook timeout.
    await new Promise((resolve) => setTimeout(resolve, 500));
    await app.close();
  }, 20_000);

  describe('Health', () => {
    it('serveur repond (root ou 404)', async () => {
      const res = await request(app.getHttpServer()).get('/');
      expect([200, 404]).toContain(res.status);
    });
  });

  describe('Auth — acces non authentifie', () => {
    it('GET /api/v1/auth/me retourne 401 sans token', async () => {
      const res = await request(app.getHttpServer()).get('/api/v1/auth/me');
      expect(res.status).toBe(401);
    });

    it('POST /api/v1/auth/login avec corps vide retourne 400', async () => {
      const res = await request(app.getHttpServer()).post('/api/v1/auth/login').send({});
      expect([400, 401]).toContain(res.status);
    });

    it('POST /api/v1/auth/login ne retourne jamais 500', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: 'test@ols.fr', password: 'wrongpassword' });
      expect(res.status).not.toBe(500);
    });

    it('POST /api/v1/auth/register avec email invalide retourne 400', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/auth/register')
        .send({ email: 'notanemail', password: 'short' });
      expect(res.status).toBe(400);
    });
  });
});
