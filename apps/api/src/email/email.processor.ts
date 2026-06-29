import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import type { Job } from 'bullmq';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';

import { EmailService, type SendEmailOptions } from './email.service';
import { EMAIL_QUEUE } from './email-queue.service';

/**
 * Worker for the transactional-email queue (AgDR-0094). Runs the actual SMTP
 * send (circuit-breaker-wrapped in EmailService) off the request thread. BullMQ
 * retries (3× exponential) handle transient SMTP failures.
 */
@Processor(EMAIL_QUEUE)
export class EmailProcessor extends WorkerHost {
  constructor(
    @InjectPinoLogger(EmailProcessor.name)
    private readonly logger: PinoLogger,
    private readonly emailService: EmailService,
  ) {
    super();
  }

  async process(job: Job<SendEmailOptions>): Promise<void> {
    await this.emailService.sendEmail(job.data);
  }

  // BullMQ surfaces failures here after all retry attempts are exhausted.
  @OnWorkerEvent('failed')
  onFailed(job: Job<SendEmailOptions> | undefined, err: Error): void {
    // The recipient address (PII, AgDR-0133) is deliberately omitted from the
    // message: it would bypass the pino `*.user.email` redact path and land in
    // Loki in cleartext. The job id is sufficient to correlate.
    this.logger.error(`Email job ${job?.id ?? '?'} failed after retries: ${err.message}`);
  }
}
