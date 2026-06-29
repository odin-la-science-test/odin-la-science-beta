import { Module } from '@nestjs/common';

import { PrismaModule } from '../../prisma/prisma.module';
import { ErasureService } from './erasure.service';

/**
 * AgDR-0133 — provides the GDPR erasure service. AuditService (AgDR-0136) is
 * available via the @Global AuditModule.
 */
@Module({
  imports: [PrismaModule],
  providers: [ErasureService],
  exports: [ErasureService],
})
export class ErasureModule {}
