import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, type OnApplicationBootstrap } from '@nestjs/common';
import { Queue } from 'bullmq';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';

import {
  METADATA_VACUUM_CRON,
  METADATA_VACUUM_JOB,
  METADATA_VACUUM_QUEUE,
  METADATA_VACUUM_SCHEDULER_ID,
} from './metadata-vacuum.constants';

/**
 * Registers the nightly metadata-vacuum trigger (#110, AgDR-0071 §2: BullMQ
 * JobScheduler with `upsertJobScheduler` for the exactly-one-pending guarantee —
 * idempotent across restarts and safe on multiple replicas, so no leader election
 * is needed). The actual work runs in MetadataVacuumProcessor.
 */
@Injectable()
export class MetadataVacuumScheduler implements OnApplicationBootstrap {
  constructor(
    @InjectQueue(METADATA_VACUUM_QUEUE) private readonly queue: Queue,
    @InjectPinoLogger(MetadataVacuumScheduler.name)
    private readonly logger: PinoLogger,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    await this.queue.upsertJobScheduler(
      METADATA_VACUUM_SCHEDULER_ID,
      { pattern: METADATA_VACUUM_CRON },
      {
        name: METADATA_VACUUM_JOB,
        opts: {
          attempts: 2,
          backoff: { type: 'exponential', delay: 60_000 },
          removeOnComplete: true,
        },
      },
    );
    this.logger.info(`metadata-vacuum scheduler registered (cron '${METADATA_VACUUM_CRON}')`);
  }
}
