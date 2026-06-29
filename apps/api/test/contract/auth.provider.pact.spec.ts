import { VersioningType } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { type NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { Verifier } from '@pact-foundation/pact';
import * as argon2 from 'argon2';
import cookieParser from 'cookie-parser';
import type { Server } from 'http';
import path from 'path';

import { AppModule } from '../../src/app.module';
import { CacheService } from '../../src/common/cache/cache.service';
import { AppValidationPipe } from '../../src/common/validation/app-validation.pipe';
import { EmailProcessor } from '../../src/email/email.processor';
import { MetadataVacuumProcessor } from '../../src/modules/metadata-vacuum/metadata-vacuum.processor';
import { MetadataVacuumScheduler } from '../../src/modules/metadata-vacuum/metadata-vacuum.scheduler';
import { NotificationOutboxService } from '../../src/modules/notification/notification.outbox.service';
import { PrismaService } from '../../src/prisma/prisma.service';

// The provider CI job only runs a postgres service. CacheService.onModuleInit
// does a blocking `redis.connect()`, so booting the full AppModule there hangs
// on ECONNREFUSED 127.0.0.1:6379 until the hook times out. Cache is an
// implementation detail not in the consumer contract, so stub it out with a
// no-op — no Redis needed, no prod behaviour change. (Throttler uses in-memory
// storage; MinIO init is already try/caught — Redis was the only boot blocker.)
const cacheStub = {
  onModuleInit: (): Promise<void> => Promise.resolve(),
  onModuleDestroy: (): Promise<void> => Promise.resolve(),
  get: (): Promise<undefined> => Promise.resolve(undefined),
  set: (): Promise<void> => Promise.resolve(),
  del: (): Promise<void> => Promise.resolve(),
  invalidateUser: (): Promise<void> => Promise.resolve(),
};

// MetadataVacuumScheduler.onApplicationBootstrap eagerly calls
// queue.upsertJobScheduler (a BullMQ/Redis op) at boot — the same ECONNREFUSED
// 6379 boot-blocker class as CacheService above. The nightly vacuum is not part
// of the HTTP contract, so stub the bootstrap to a no-op (#110).
const schedulerStub = {
  onApplicationBootstrap: (): Promise<void> => Promise.resolve(),
};

// The BullMQ processors (EmailProcessor, MetadataVacuumProcessor) are WorkerHosts
// that open a Redis connection on bootstrap; in the Redis-less provider CI they
// retry-connect, adding boot latency/noise — a flake source for this provider
// verification. They are not part of the HTTP contract, so stub them so no Worker
// starts (same rationale as CacheService / MetadataVacuumScheduler above).
const workerStub = {
  onApplicationBootstrap: (): void => undefined,
  onModuleDestroy: (): Promise<void> => Promise.resolve(),
};

// NotificationOutboxService.onModuleInit opens a Redis subscriber and — fail-open
// per AgDR-0096 — KEEPS RETRYING the connection when Redis is down (the Redis-less
// provider CI). That retry loop is an open handle that never lets the test process
// exit, so the provider job hung to its 30-min timeout (red on main + every PR).
// The outbox is not part of the HTTP contract, so stub its lifecycle to no-ops —
// same rationale as CacheService / the BullMQ workers above.
const outboxStub = {
  onModuleInit: (): Promise<void> => Promise.resolve(),
  onModuleDestroy: (): Promise<void> => Promise.resolve(),
};

/**
 * Provider verification: vérifie que le provider OLS-Backend respecte les
 * contrats générés par le consumer OLS-Frontend (pact files dans apps/web/pacts/).
 *
 * Prérequis: exécuter les consumer tests d'abord pour générer le pact file.
 * Commande: pnpm test:contract
 */
describe('OLS-Backend contract verification (provider)', () => {
  let app: NestExpressApplication;
  let server: Server;
  let prisma: PrismaService;
  let jwtService: JwtService;
  let authToken = '';

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(CacheService)
      .useValue(cacheStub)
      .overrideProvider(MetadataVacuumScheduler)
      .useValue(schedulerStub)
      .overrideProvider(EmailProcessor)
      .useValue(workerStub)
      .overrideProvider(MetadataVacuumProcessor)
      .useValue(workerStub)
      .overrideProvider(NotificationOutboxService)
      .useValue(outboxStub)
      .compile();

    // Express is NestJS' default adapter (the app migrated off Fastify in Cat C);
    // mirror the production bootstrap in main.ts (global prefix + ValidationPipe + cookie-parser).
    app = moduleRef.createNestApplication<NestExpressApplication>();
    // Mirror main.ts (AgDR-0077): 'api' prefix + URI versioning → /api/v1/.
    app.setGlobalPrefix('api');
    app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
    // Mirror main.ts exactly: the app uses Zod DTOs (nestjs-zod, AgDR-0065)
    // validated by AppValidationPipe. The stock class-validator ValidationPipe
    // with whitelist:true strips every field of a Zod DTO (no class-validator
    // decorators), so the login DTO's email was undefined → handler 500.
    app.useGlobalPipes(new AppValidationPipe());
    // NestFactory.create (main.ts) enables the JSON body parser by default, but
    // the testing createNestApplication() does not — without it req.body is
    // empty. Enable it explicitly so POST bodies bind.
    app.useBodyParser('json');
    app.use(cookieParser());
    await app.listen(0);
    server = app.getHttpServer();

    prisma = app.get(PrismaService);
    jwtService = app.get(JwtService);
  }, 60_000);

  afterAll(async () => {
    await app.close();
  });

  it('vérifie les contrats consumer OLS-Frontend', async () => {
    const pactDir = path.resolve(__dirname, '../../../web/pacts');

    // In CI (PACT_BROKER_BASE_URL set; the provider job joins ols_ci_net) verify
    // the pacts FROM the broker and publish the verification results back, keyed
    // on the provider git SHA — this is what lets `pact-broker can-i-deploy`
    // gate the deploy (AgDR-0119). Locally (no broker) verify the committed pact
    // file directly, so the suite stays runnable offline.
    const brokerUrl = process.env.PACT_BROKER_BASE_URL;
    const pactSource = brokerUrl
      ? {
          pactBrokerUrl: brokerUrl,
          pactBrokerUsername: process.env.PACT_BROKER_USERNAME,
          pactBrokerPassword: process.env.PACT_BROKER_PASSWORD,
          consumerVersionSelectors: [{ latest: true }],
          publishVerificationResult: true,
          providerVersion: process.env.GITHUB_SHA ?? 'dev',
          providerVersionBranch: process.env.GITHUB_REF_NAME ?? 'main',
        }
      : { pactUrls: [`${pactDir}/OLS-Frontend-OLS-Backend.json`] };

    const verifier = new Verifier({
      provider: 'OLS-Backend',
      providerBaseUrl: `http://localhost:${(server.address() as { port: number }).port}`,
      ...pactSource,
      requestFilter: (req, _res, next) => {
        if (req.headers.authorization === 'Bearer token') {
          req.headers.authorization = `Bearer ${authToken}`;
        }
        next();
      },
      stateHandlers: {
        'un utilisateur test@ols.fr existe': async () => {
          const hash = await argon2.hash('password123');
          const user = await prisma.user.upsert({
            where: { email: 'test@ols.fr' },
            create: {
              email: 'test@ols.fr',
              password: hash,
              firstName: 'Test',
              lastName: 'User',
              role: 'USER',
              emailVerified: true,
            },
            update: { password: hash },
          });
          // The login interaction creates a real session each run; clear them so
          // repeated runs don't trip OLS's per-user session limit (would 409).
          await prisma.userSession.deleteMany({ where: { userId: user.id } });
        },
        'un utilisateur est authentifie': async () => {
          const hash = await argon2.hash('password123');
          const user = await prisma.user.upsert({
            where: { email: 'test@ols.fr' },
            create: {
              email: 'test@ols.fr',
              password: hash,
              firstName: 'Test',
              lastName: 'User',
              role: 'USER',
              emailVerified: true,
            },
            update: { password: hash },
          });
          // JwtStrategy.validate() requires a valid session in DB (session-based revocation).
          // Clean up any stale pact sessions before creating a fresh one.
          await prisma.userSession.deleteMany({
            where: { userId: user.id, deviceInfo: 'Pact Test' },
          });
          const session = await prisma.userSession.create({
            data: {
              userId: user.id,
              refreshTokenHash: 'pact-test-token',
              deviceInfo: 'Pact Test',
              ipAddress: '127.0.0.1',
              expiresAt: new Date(Date.now() + 3600_000),
            },
          });
          authToken = await jwtService.signAsync({
            sub: user.id.toString(),
            email: user.email,
            role: user.role,
            sessionId: session.id,
          });
        },
        'aucun état particulier': async () => {},
        'aucun etat particulier': async () => {},
      },
      logLevel: 'warn',
    });

    await verifier.verifyProvider();
    // 240s (not 120s): the verification boots the full Nest app + argon2-hashes
    // in each state handler; under concurrent-push CI load on the single runner
    // it ran 125s and tripped the old 120s ceiling (provider job flaked red).
  }, 240_000);
});
