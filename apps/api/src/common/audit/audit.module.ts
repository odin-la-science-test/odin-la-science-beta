import { Global, Module } from '@nestjs/common';

import { PrismaModule } from '../../prisma/prisma.module';
import { AuditService } from './audit.service';

/**
 * AgDR-0136 — provides the immutable audit log writer globally so the global
 * AuditLogInterceptor (and any service) can record entries.
 */
@Global()
@Module({
  imports: [PrismaModule],
  providers: [AuditService],
  exports: [AuditService],
})
export class AuditModule {}
