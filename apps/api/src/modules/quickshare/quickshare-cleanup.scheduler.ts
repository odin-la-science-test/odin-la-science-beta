import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';

import { QuickShareService } from './quickshare.service';

/**
 * Nightly purge of expired / download-limit-reached quickshare file shares.
 * Enforces the AgDR-LOCAL-0018 trip-wire (c) retention at the application layer
 * (rather than as an S3 lifecycle rule, since SeaweedFS S3 lifecycle support is
 * partial). Idempotent + N-fold-safe: soft-deleting an already-stale share twice
 * is harmless (mirrors IdempotencyCleanupScheduler, AgDR-0071).
 */
@Injectable()
export class QuickShareCleanupScheduler {
  private readonly logger = new Logger(QuickShareCleanupScheduler.name);

  constructor(private readonly quickShareService: QuickShareService) {}

  @Cron(CronExpression.EVERY_DAY_AT_3AM)
  async cleanup(): Promise<void> {
    const purged = await this.quickShareService.purgeExpired(new Date());
    if (purged > 0) {
      this.logger.log(`Purged ${purged} expired/limit-reached share(s)`);
    }
  }
}
