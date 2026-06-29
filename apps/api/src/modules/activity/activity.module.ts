import { Module } from '@nestjs/common';

import { ActivityController } from './activity.controller';
import { ActivityService } from './activity.service';

/**
 * AgDR-LOCAL-0032 — the Activity (audit-trail) cross-cutting overlay.
 * `kind:'cross-cutting'`: projects the AuditLog (AgDR-0136), owns no write-model.
 */
@Module({
  controllers: [ActivityController],
  providers: [ActivityService],
})
export class ActivityModule {}
