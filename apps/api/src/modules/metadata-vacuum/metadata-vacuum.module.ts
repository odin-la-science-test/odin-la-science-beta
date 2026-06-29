import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';

import { EntityExistenceResolver } from './entity-existence.resolver';
import { METADATA_VACUUM_QUEUE } from './metadata-vacuum.constants';
import { MetadataVacuumProcessor } from './metadata-vacuum.processor';
import { MetadataVacuumScheduler } from './metadata-vacuum.scheduler';
import { MetadataVacuumService } from './metadata-vacuum.service';

/**
 * Metadata-vacuum job (#110, AgDR-LOCAL-0008 trip-wire b). Nightly soft-deletes
 * cross-module metadata rows whose `(entityType, entityId)` target has been
 * hard-deleted. The BullMQ root connection is configured globally by EmailModule
 * (AgDR-0094 / AgDR-0091); this module only registers its own queue.
 */
@Module({
  imports: [BullModule.registerQueue({ name: METADATA_VACUUM_QUEUE })],
  providers: [
    EntityExistenceResolver,
    MetadataVacuumService,
    MetadataVacuumProcessor,
    MetadataVacuumScheduler,
  ],
  exports: [MetadataVacuumService],
})
export class MetadataVacuumModule {}
