import './prisma-alias';
import './instrument';

import { createHash, timingSafeEqual } from 'node:crypto';

import { VersioningType } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { type NestExpressApplication } from '@nestjs/platform-express';
import { IoAdapter } from '@nestjs/platform-socket.io';
import { SwaggerModule } from '@nestjs/swagger';
import * as Sentry from '@sentry/node';
import cookieParser from 'cookie-parser';
import type { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import { Logger } from 'nestjs-pino';
import * as client from 'prom-client';

import { AppValidationPipe } from './common/validation/app-validation.pipe';
import { loadSecretManagerSecrets } from './config/load-secret-manager';
import { ReadinessService } from './health/readiness.service';
import { buildOpenApiDocument } from './openapi-document';

// GlitchTip / Sentry — must be initialised before everything else
if (process.env.SENTRY_DSN) {
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    environment: process.env.SENTRY_ENVIRONMENT ?? 'development',
    tracesSampleRate: Number(process.env.SENTRY_TRACES_SAMPLE_RATE ?? 0.2),
    sendDefaultPii: false,
  });
}

async function bootstrap() {
  // AgDR-0069 / AgDR-0105 — fetch app-code secrets from OVHcloud Secret Manager
  // into process.env BEFORE the zod env validation runs. That validation lives in
  // ConfigModule.forRoot({ validate: validateEnv }), which @nestjs/config runs
  // SYNCHRONOUSLY at forRoot() evaluation — i.e. when ./app.module is imported,
  // NOT inside NestFactory.create. So AppModule MUST be imported (dynamically,
  // just below) only AFTER this loader has run; a static top-level import would
  // evaluate forRoot too early and validate before the secrets are present.
  // No-op unless OVH_SECRET_MANAGER_ADDR + _CERT + _KEY are set (mTLS), so this is
  // inert until the cutover (mount cert/key/CA + set the vars + restart).
  await loadSecretManagerSecrets();
  const { AppModule } = await import('./app.module');

  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bufferLogs: true,
  });

  // Trust the X-Forwarded-* headers from the reverse proxy (Caddy) for client IP/proto.
  app.set('trust proxy', true);

  // Structured JSON logging (Pino via nestjs-pino, AgDR-0128).
  app.useLogger(app.get(Logger));

  // Security headers (AgDR-0131: HSTS 1y + preload, restrictive CSP,
  // X-Content-Type-Options, X-Frame-Options DENY, Referrer-Policy, etc.).
  app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: true,
        directives: {
          defaultSrc: ["'self'"],
          baseUri: ["'self'"],
          frameAncestors: ["'none'"],
          objectSrc: ["'none'"],
          imgSrc: ["'self'", 'data:', 'blob:'],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          connectSrc: ["'self'"],
          formAction: ["'self'"],
          upgradeInsecureRequests: [],
        },
      },
      crossOriginEmbedderPolicy: false,
      crossOriginResourcePolicy: { policy: 'same-site' },
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
      strictTransportSecurity: {
        maxAge: 31536000,
        includeSubDomains: true,
        preload: true,
      },
      frameguard: { action: 'deny' },
      noSniff: true,
    }),
  );

  // Cookies (JWT auth in an httpOnly cookie) — cookie-parser Express middleware
  app.use(cookieParser());

  // CORS (front → back, with credentials for the cookies)
  const corsOrigins = (process.env.CORS_ORIGINS ?? 'http://localhost:3000')
    .split(',')
    .map((s) => s.trim());
  app.enableCors({ origin: corsOrigins, credentials: true });

  // Validation — global Zod pipe (AgDR-0065). Validates createZodDto DTOs; primitive
  // params (explicit ParseIntPipe/ParseUUIDPipe) pass through. cf. AppValidationPipe.
  app.useGlobalPipes(new AppValidationPipe());

  // API versioning (AgDR-0077). URI-based versioning via @nestjs/versioning with
  // defaultVersion '1' — enabled from day 1 (cheap future-proofing; routes are
  // addressable as /api/v1/... immediately, and v2 is `@Controller({version:'2'})`
  // with zero migration penalty). The 'api' global prefix + the 'v1' version
  // segment compose to /api/v1/<path>, identical to the prior setGlobalPrefix.
  // Set BEFORE generating the OpenAPI document so the document's paths inherit it.
  app.setGlobalPrefix('api');
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });

  // OpenAPI / Swagger — disabled in prod, Basic-auth-gated when SWAGGER_USER/PASSWORD are set
  if (process.env.SWAGGER_ENABLED === 'true') {
    const swaggerUser = process.env.SWAGGER_USER;
    const swaggerPassword = process.env.SWAGGER_PASSWORD;
    if (swaggerUser && swaggerPassword) {
      app.use('/swagger', (req: Request, res: Response, next: NextFunction): void => {
        const auth = req.headers.authorization ?? '';
        if (!auth.startsWith('Basic ')) {
          res.setHeader('WWW-Authenticate', 'Basic realm="Swagger UI"');
          res.status(401).json({ message: 'Unauthorized' });
          return;
        }
        const [user, pass] = Buffer.from(auth.slice(6), 'base64').toString().split(':');
        const hash = (s: string) => createHash('sha256').update(s).digest();
        const userOk = timingSafeEqual(hash(user ?? ''), hash(swaggerUser));
        const passOk = timingSafeEqual(hash(pass ?? ''), hash(swaggerPassword));
        if (!userOk || !passOk) {
          res.setHeader('WWW-Authenticate', 'Basic realm="Swagger UI"');
          res.status(401).json({ message: 'Unauthorized' });
          return;
        }
        next();
      });
    }
    SwaggerModule.setup('swagger', app, buildOpenApiDocument(app));
  }

  // Prometheus metrics — direct Express route (bypasses the NestJS router + global prefix).
  // @willsoto/nestjs-prometheus does not integrate correctly with a custom prefix.
  const prometheusUser = process.env.PROMETHEUS_USER;
  const prometheusPassword = process.env.PROMETHEUS_PASSWORD;
  app
    .getHttpAdapter()
    .getInstance()
    .get('/metrics', async (req: Request, res: Response): Promise<void> => {
      // Fail-closed (pentest #465): /metrics is NEVER served without valid Basic
      // auth. Previously auth was enforced ONLY when both creds were set, so an
      // env with the creds unset exposed the endpoint unauthenticated. Now an
      // unconfigured/absent/wrong credential always yields a 401 challenge — the
      // endpoint stays locked rather than open. App-level defence complements the
      // Caddy path block (env.validation note); creds MUST be set for Prometheus
      // to scrape (metrics are unavailable, never exposed, when they are not).
      const challenge = (): void => {
        res.setHeader('WWW-Authenticate', 'Basic realm="Prometheus"');
        res.status(401).json({ message: 'Unauthorized' });
      };
      const auth = req.headers.authorization ?? '';
      if (!prometheusUser || !prometheusPassword || !auth.startsWith('Basic ')) {
        challenge();
        return;
      }
      const [user, pass] = Buffer.from(auth.slice(6), 'base64').toString().split(':');
      const hash = (s: string) => createHash('sha256').update(s).digest();
      const userOk = timingSafeEqual(hash(user ?? ''), hash(prometheusUser));
      const passOk = timingSafeEqual(hash(pass ?? ''), hash(prometheusPassword));
      if (!userOk || !passOk) {
        challenge();
        return;
      }
      res.setHeader('Content-Type', client.register.contentType);
      res.send(await client.register.metrics());
    });

  // WebSocket adapter (Socket.io on the underlying HTTP server)
  app.useWebSocketAdapter(new IoAdapter(app));

  // AgDR-0072 — readiness flip on SIGTERM, then a drain delay, then close.
  // /health/ready returns 503 as soon as SIGTERM is observed → the load balancer stops
  // routing to this backend. We then wait SHUTDOWN_DRAIN_MS so the LB actually observes
  // the unready state and stops routing *before* we close, otherwise the flip is
  // theatre — in-flight + freshly-routed requests would still hit a closing server.
  // app.close() (not enableShutdownHooks' own signal listeners) runs the Nest
  // lifecycle hooks; we drive shutdown explicitly so the drain is honoured.
  const readiness = app.get(ReadinessService);
  const drainMs = Number(process.env.SHUTDOWN_DRAIN_MS ?? 5000);
  // enableShutdownHooks([]) registers no OS-signal listeners (avoids racing our
  // handler below), while still wiring onModuleDestroy/onApplicationShutdown so
  // an explicit app.close() runs them.
  app.enableShutdownHooks([]);
  let shuttingDown = false;
  for (const signal of ['SIGTERM', 'SIGINT'] as const) {
    process.once(signal, () => {
      if (shuttingDown) return;
      shuttingDown = true;
      readiness.markNotReady(`${signal} received — draining`);
      void (async () => {
        if (drainMs > 0) {
          await new Promise((resolve) => setTimeout(resolve, drainMs));
        }
        await app.close();
        process.exit(0);
      })();
    });
  }

  await app.listen(process.env.PORT ?? 3000, '0.0.0.0');
}
void bootstrap();
