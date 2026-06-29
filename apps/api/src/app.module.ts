import { randomUUID } from 'node:crypto';

import { Module, RequestMethod } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerModule } from '@nestjs/throttler';
import { trace } from '@opentelemetry/api';
import { PrometheusModule } from '@willsoto/nestjs-prometheus';
import { LoggerModule } from 'nestjs-pino';

import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { skipUnlessUrl } from './auth/throttle-skip-if';
import { ThrottlerBehindProxyGuard } from './auth/throttler-behind-proxy.guard';
import { AuditModule } from './common/audit/audit.module';
import { CacheModule } from './common/cache/cache.module';
import { CircuitBreakerModule } from './common/circuit-breaker/circuit-breaker.module';
import { GlobalExceptionFilter } from './common/filters/global-exception.filter';
import { AuditLogInterceptor } from './common/interceptors/audit-log.interceptor';
import { CacheControlInterceptor } from './common/interceptors/cache-control.interceptor';
import { PresenceInterceptor } from './common/interceptors/presence.interceptor';
import { MinioModule } from './common/minio/minio.module';
import { StorageModule } from './common/storage/storage.module';
import { DeprecationHeadersInterceptor } from './common/versioning/deprecation-headers.interceptor';
import { validateEnv } from './config/env.validation';
import { EmailModule } from './email/email.module';
import { HealthModule } from './health/health.module';
import { MetricsModule } from './metrics/metrics.module';
import { ActivityModule } from './modules/activity/activity.module';
import { AiModule } from './modules/ai/ai.module';
import { AnalyticsModule } from './modules/analytics/analytics.module';
import { AnnotationModule } from './modules/annotation/annotation.module';
import { ArchiveModule } from './modules/archive/archive.module';
import { BacteriologyModule } from './modules/bacteriology/bacteriology.module';
import { BiblioWatchModule } from './modules/biblio-watch/biblio-watch.module';
import { BudgetModule } from './modules/budget/budget.module';
import { BufferCalcModule } from './modules/buffer-calc/buffer-calc.module';
import { CalendarModule } from './modules/calendar/calendar.module';
import { CellCountModule } from './modules/cell-count/cell-count.module';
import { CellCultureModule } from './modules/cell-culture/cell-culture.module';
import { CollectionModule } from './modules/collection/collection.module';
import { ContactModule } from './modules/contact/contact.module';
import { EntityLinkModule } from './modules/entity-link/entity-link.module';
import { EquipmentModule } from './modules/equipment/equipment.module';
import { FavoritesModule } from './modules/favorites/favorites.module';
import { FeatureFlagsModule } from './modules/feature-flags/feature-flags.module';
import { FileStorageModule } from './modules/file-storage/file-storage.module';
import { IdempotencyModule } from './modules/idempotency/idempotency.module';
import { InspectionModule } from './modules/inspection/inspection.module';
import { InventoryModule } from './modules/inventory/inventory.module';
import { LabelModule } from './modules/label/label.module';
import { MailModule } from './modules/mail/mail.module';
import { MeetingModule } from './modules/meeting/meeting.module';
import { MessagingModule } from './modules/messaging/messaging.module';
import { MetadataVacuumModule } from './modules/metadata-vacuum/metadata-vacuum.module';
import { MicroplateModule } from './modules/microplate/microplate.module';
import { ModuleAccessModule } from './modules/module-access/module-access.module';
import { MycologyModule } from './modules/mycology/mycology.module';
import { NoteModule } from './modules/note/note.module';
import { NotebookModule } from './modules/notebook/notebook.module';
import { NotificationModule } from './modules/notification/notification.module';
import { OosAlertModule } from './modules/oos-alert/oos-alert.module';
import { OrganizationModule } from './modules/organization/organization.module';
import { PdfToolkitModule } from './modules/pdf-toolkit/pdf-toolkit.module';
import { PhylogenyModule } from './modules/phylogeny/phylogeny.module';
import { PresenceModule } from './modules/presence/presence.module';
import { ProgressModule } from './modules/progress/progress.module';
import { ProjectModule } from './modules/project/project.module';
import { QuickShareModule } from './modules/quickshare/quickshare.module';
import { ReferenceModule } from './modules/reference/reference.module';
import { ReservationModule } from './modules/reservation/reservation.module';
import { SignaturesModule } from './modules/signatures/signatures.module';
import { SignetModule } from './modules/signet/signet.module';
import { SopModule } from './modules/sop/sop.module';
import { StorageLocationModule } from './modules/storage-location/storage-location.module';
import { SupplierModule } from './modules/supplier/supplier.module';
import { SupportModule } from './modules/support/support.module';
import { ValidationModule } from './modules/validation/validation.module';
import { VideoCallModule } from './modules/video-call/video-call.module';
import { VirologyModule } from './modules/virology/virology.module';
import { PrismaModule } from './prisma/prisma.module';
import { UserModule } from './user/user.module';

@Module({
  imports: [
    // Config (env validation via Zod — refuses to start if a var is missing/invalid, AgDR-0065)
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnv,
    }),

    // Structured JSON logging (Pino via nestjs-pino, AgDR-0128).
    LoggerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        forRoutes: [{ path: '{*path}', method: RequestMethod.ALL }],
        pinoHttp: {
          level: config.get<string>('LOG_LEVEL', 'info'),
          autoLogging: true,
          // W3C trace-context cross-correlation per AgDR-0122: reuse the
          // incoming traceparent / x-request-id as the log request id so Loki
          // logs correlate with Tempo traces; echo it back on the response.
          genReqId: (
            req: { headers: Record<string, string | string[] | undefined> },
            res: { setHeader: (name: string, value: string) => void },
          ): string => {
            const incoming = req.headers['x-request-id'] ?? req.headers.traceparent;
            const id =
              typeof incoming === 'string' && incoming.length > 0 ? incoming : randomUUID();
            res.setHeader('x-request-id', id);
            return id;
          },
          customProps: () => ({
            service: config.get<string>('OTEL_SERVICE_NAME', 'ols-backend'),
            env: config.get<string>('NODE_ENV', 'development'),
          }),
          // AgDR-0128 deviation table (mandatory) + AgDR-0122 observability
          // umbrella: emit `trace.id` + `span.id` as top-level log fields from
          // the active OTel span so Loki can derive the Tempo trace link. No-op
          // when tracing is off (no active span), so it is safe even when
          // OTEL_EXPORTER_OTLP_ENDPOINT is empty.
          mixin() {
            const span = trace.getActiveSpan();
            if (!span) return {};
            const { traceId, spanId } = span.spanContext();
            return { 'trace.id': traceId, 'span.id': spanId };
          },
          // AgDR-0128 (logging) + AgDR-0133 §7 (GDPR redaction): redact secrets
          // from logs. OLS-specific newPassword/currentPassword + the spr
          // wildcard set (token/secret/set-cookie) merged — set-cookie matters
          // because auth/session cookies would otherwise surface in response logs.
          redact: {
            paths: [
              'req.headers.authorization',
              'req.headers.cookie',
              'req.body.password',
              'req.body.newPassword',
              'req.body.currentPassword',
              'req.body.token',
              'req.body.secret',
              'req.query.token',
              'res.headers["set-cookie"]',
              '*.user.email',
            ],
            censor: '[REDACTED]',
          },
          serializers: {
            req(req: { method: string; url: string; id: string }) {
              return {
                method: req.method,
                // AgDR-0133 §7 — the `redact` paths above only sanitise the
                // structured req.query object, NOT this raw URL string. The
                // email-verification (GET /auth/verify-email?token=…) and
                // password-reset links carry a single-use token in the query
                // string; logging req.url verbatim would persist that token in
                // Loki. Replace any `token` query value with [REDACTED].
                url: req.url.replace(/([?&]token=)[^&]+/gi, '$1[REDACTED]'),
                id: req.id,
              };
            },
          },
          ...(config.get<string>('NODE_ENV') === 'production'
            ? {}
            : {
                transport: {
                  target: 'pino-pretty',
                  options: { singleLine: true, colorize: true },
                },
              }),
        },
      }),
    }),

    // Cache (AgDR-0092 — thin CacheService over node-redis, no cache-manager)
    CacheModule,

    // Rate limiting (@nestjs/throttler, AgDR-0095) — only the `standard` tier is global.
    // The other tiers (auth, sensitive-*, quickshare-public, user-post) apply ONLY via
    // @Throttle() on the relevant endpoints: defining every tier in forRoot would apply
    // them to ALL endpoints, causing 429s on legitimate calls (notifications, presence,
    // modules).
    ThrottlerModule.forRoot([
      { name: 'standard', ttl: 60_000, limit: 300 },
      // auth/sensitive-hour/quickshare-public tiers: defined with skipIf so they apply only
      // to the relevant endpoints. @Throttle() can override them per endpoint. Without forRoot,
      // @Throttle({ auth: {...} }) has no effect (the guard doesn't know the tier).
      {
        name: 'auth',
        ttl: 60_000,
        limit: 10,
        skipIf: skipUnlessUrl((url) =>
          // revoke-session is public + password-verifying (argon2) → a brute-force
          // target, so it MUST be in the `auth` tier (10/min). @nestjs/throttler
          // evaluates the tier's skipIf BEFORE the @Throttle() override, so the
          // route has to match here or the decorator is silently nullified (#194).
          /\/auth\/(register|login|revoke-session|oauth2\/google|oauth2\/google\/callback|cas\/login|cas\/callback)/.test(
            url,
          ),
        ),
      },
      // Separate refresh tier: higher limit (a multi-tab SPA may refresh frequently)
      {
        name: 'auth-refresh',
        ttl: 60_000,
        limit: 30,
        skipIf: skipUnlessUrl((url) => url.includes('/auth/refresh')),
      },
      {
        name: 'sensitive-hour',
        ttl: 3_600_000,
        limit: 10,
        skipIf: skipUnlessUrl((url) =>
          /\/auth\/(resend-verification|forgot-password|reset-password)/.test(url),
        ),
      },
      {
        name: 'quickshare-public',
        ttl: 3_600_000,
        limit: 30,
        skipIf: skipUnlessUrl((url) => url.includes('/quickshare/d/')),
      },
      // search tier: defined here so @Throttle({ search }) can reference it. skipIf disables
      // this tier on all endpoints EXCEPT those whose URL contains /search, preventing the
      // 10/min limit from applying globally (bug found during API testing). On /search
      // endpoints, @Throttle({ search: {...} }) takes precedence and applies the limit.
      {
        name: 'search',
        ttl: 60_000,
        limit: 10,
        skipIf: skipUnlessUrl((url) => url.includes('/search')),
      },
    ]),

    // Scheduled tasks (@nestjs/schedule)
    ScheduleModule.forRoot(),

    // In-process event bus (@nestjs/event-emitter) — the live trigger for the
    // notification SSE push (#109, AgDR-0096). NotificationService emits
    // `notification.created`; NotificationOutboxService appends it to the
    // recipient's replayable Valkey stream for Last-Event-ID SSE replay.
    EventEmitterModule.forRoot(),

    // Database (Prisma — global)
    PrismaModule,

    // Object storage — global. MinioService is the low-level S3 client (minio
    // SDK; targets MinIO in local dev, SeaweedFS in staging/prod per AgDR-0090).
    // StorageModule provides the backend-neutral FileStoragePort over it.
    MinioModule,
    StorageModule,

    // Circuit breaker (global — resilience for external calls)
    CircuitBreakerModule,

    // Immutable audit log (AgDR-0136 — append-only hash-chain) — global
    AuditModule,

    // Product-analytics domain-event outbox (AgDR-0149 — event_log, read by Metabase) — global
    ActivityModule,
    AnalyticsModule,

    // Feature flags (AgDR-0148 — native unleash-client SDK; NoOp when unconfigured) — global
    FeatureFlagsModule,

    // Idempotency-Key dedup for side-effecting POSTs (AgDR-0078) — global, opt-in via @Idempotent
    IdempotencyModule,

    // Business modules
    ArchiveModule,
    PhylogenyModule,
    BacteriologyModule,
    MycologyModule,
    VirologyModule,
    CellCountModule,
    OosAlertModule,
    ValidationModule,
    AnnotationModule,
    EntityLinkModule,
    SignetModule,
    MetadataVacuumModule,
    SopModule,
    NotificationModule,
    ContactModule,
    CalendarModule,
    CollectionModule,
    OrganizationModule,
    SupportModule,
    BudgetModule,
    MicroplateModule,
    NotebookModule,
    InspectionModule,
    SupplierModule,
    ReferenceModule,
    MeetingModule,
    ReservationModule,
    NoteModule,
    QuickShareModule,
    ProjectModule,
    CellCultureModule,
    BufferCalcModule,
    StorageLocationModule,
    FileStorageModule,
    PdfToolkitModule,
    EquipmentModule,
    InventoryModule,
    ModuleAccessModule,
    PresenceModule,
    ProgressModule,
    FavoritesModule,
    BiblioWatchModule,
    MessagingModule,
    VideoCallModule,
    LabelModule,
    MailModule,
    AiModule,
    SignaturesModule,

    // Email (global)
    EmailModule,

    // Auth and users
    AuthModule,
    UserModule,

    // Health checks
    HealthModule,

    // Prometheus metrics — collection only (the route is exposed directly on Express in main.ts)
    PrometheusModule.register({
      global: true,
      defaultMetrics: { enabled: true },
    }),
    // HTTP request latency histogram + interceptor (AgDR-0130 SLO SLI source).
    MetricsModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    { provide: APP_FILTER, useClass: GlobalExceptionFilter },
    { provide: APP_GUARD, useClass: ThrottlerBehindProxyGuard },
    // Audit logging (EBSE audit-logging guide: immutable trace of every request)
    { provide: APP_INTERCEPTOR, useClass: AuditLogInterceptor },
    { provide: APP_INTERCEPTOR, useClass: PresenceInterceptor },
    // Cache-Control: no-store on GET responses (AgDR-0076 / OWASP no-PII-caching).
    { provide: APP_INTERCEPTOR, useClass: CacheControlInterceptor },
    // RFC 9745 Deprecation + RFC 8594 Sunset headers on deprecated API versions
    // (AgDR-0077). No-op until a version is listed in DEPRECATED_VERSIONS.
    { provide: APP_INTERCEPTOR, useClass: DeprecationHeadersInterceptor },
  ],
})
export class AppModule {}
