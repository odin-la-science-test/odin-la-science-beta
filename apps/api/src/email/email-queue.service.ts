import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import { Queue } from 'bullmq';

import type { SendEmailOptions } from './email.service';

export const EMAIL_QUEUE = 'email';
export const EMAIL_SEND_JOB = 'send';

/**
 * Producer for the transactional-email queue (AgDR-0094 — outbound email MUST go
 * through a queue, never block the HTTP request thread on the third-party SMTP
 * call). Enqueuing is a fast Redis push; the SMTP send happens in EmailProcessor.
 */
@Injectable()
export class EmailQueueService {
  constructor(@InjectQueue(EMAIL_QUEUE) private readonly queue: Queue) {}

  async enqueue(options: SendEmailOptions): Promise<void> {
    await this.queue.add(EMAIL_SEND_JOB, options, {
      attempts: 3,
      backoff: { type: 'exponential', delay: 2000 },
      removeOnComplete: true,
      removeOnFail: 100,
    });
  }
}
