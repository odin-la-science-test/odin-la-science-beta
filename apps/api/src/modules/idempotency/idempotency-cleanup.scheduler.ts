import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';

import { IdempotencyStore } from './idempotency.store';

/**
 * Nightly purge of expired idempotency keys (AgDR-0078). `@nestjs/schedule` is allowed
 * here per AgDR-0071: the job is idempotent and N-fold-safe (deleting already-expired
 * rows is harmless if it runs twice). Trip-wire to a BullMQ JobScheduler with leader
 * election if the API ever runs multiple replicas.
 */
@Injectable()
export class IdempotencyCleanupScheduler {
  private readonly logger = new Logger(IdempotencyCleanupScheduler.name);

  constructor(private readonly store: IdempotencyStore) {}

  @Cron(CronExpression.EVERY_DAY_AT_3AM)
  async cleanup(): Promise<void> {
    const purged = await this.store.purgeExpired();
    if (purged > 0) {
      this.logger.log(`Purged ${purged} expired idempotency key(s)`);
    }
  }
}
