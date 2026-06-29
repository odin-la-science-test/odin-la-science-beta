import { Global, Module } from '@nestjs/common';

import { PrismaModule } from '../../prisma/prisma.module';
import { AnalyticsService } from './analytics.service';

/**
 * AgDR-0149 — provides the product-analytics event emitter globally so any
 * domain service can record domain events (the transactional-outbox source
 * Metabase reads). Mirrors AuditModule (AgDR-0136), OLS's other cross-cutting
 * append-only log writer.
 */
@Global()
@Module({
  imports: [PrismaModule],
  providers: [AnalyticsService],
  exports: [AnalyticsService],
})
export class AnalyticsModule {}
