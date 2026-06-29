import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import type { Job } from 'bullmq';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';

import { METADATA_VACUUM_QUEUE } from './metadata-vacuum.constants';
import { MetadataVacuumService } from './metadata-vacuum.service';

/**
 * Worker for the nightly metadata-vacuum queue (#110, AgDR-0094). Runs the vacuum
 * off any request thread; the scheduler (see metadata-vacuum.scheduler.ts) enqueues
 * it on a cron. The job is idempotent (AgDR-0071), so BullMQ retries are safe.
 */
@Processor(METADATA_VACUUM_QUEUE)
export class MetadataVacuumProcessor extends WorkerHost {
  constructor(
    @InjectPinoLogger(MetadataVacuumProcessor.name)
    private readonly logger: PinoLogger,
    private readonly vacuum: MetadataVacuumService,
  ) {
    super();
  }

  async process(_job: Job): Promise<void> {
    await this.vacuum.vacuum();
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job | undefined, err: Error): void {
    this.logger.error(`metadata-vacuum job ${job?.id ?? '?'} failed after retries: ${err.message}`);
  }
}
