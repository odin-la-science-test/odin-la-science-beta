import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';

import { IdempotencyInterceptor } from './idempotency.interceptor';
import { IdempotencyStore } from './idempotency.store';
import { IdempotencyCleanupScheduler } from './idempotency-cleanup.scheduler';

/**
 * Idempotency module (AgDR-0078). Registers the interceptor globally — it is a no-op on
 * routes without `@Idempotent`, so opt-in stays per-endpoint — plus the Postgres-backed
 * store and the nightly cleanup scheduler. Depends on the global PrismaModule and
 * ScheduleModule (both registered in AppModule).
 */
@Module({
  providers: [
    IdempotencyStore,
    IdempotencyCleanupScheduler,
    { provide: APP_INTERCEPTOR, useClass: IdempotencyInterceptor },
  ],
  exports: [IdempotencyStore],
})
export class IdempotencyModule {}
