import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MailerService } from '@nestjs-modules/mailer';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';

import { CircuitBreakerService } from '../common/circuit-breaker/circuit-breaker.service';

export interface SendEmailOptions {
  to: string;
  subject: string;
  template: string;
  context: Record<string, unknown>;
}

@Injectable()
export class EmailService {
  private readonly sendWithBreaker: (opts: SendEmailOptions) => Promise<void>;

  constructor(
    @InjectPinoLogger(EmailService.name)
    private readonly logger: PinoLogger,
    private readonly mailer: MailerService,
    private readonly config: ConfigService,
    private readonly circuitBreaker: CircuitBreakerService,
  ) {
    this.sendWithBreaker = this.circuitBreaker.wrap(
      'smtp',
      (opts: SendEmailOptions) =>
        this.mailer.sendMail({
          to: opts.to,
          subject: opts.subject,
          template: opts.template,
          context: opts.context,
        }),
      { timeout: 10000, errorThresholdPercentage: 50, resetTimeout: 60000 },
    );
  }

  async sendEmail(options: SendEmailOptions): Promise<void> {
    const enabled = this.config.get<boolean>('MAIL_ENABLED') ?? false;
    if (!enabled) {
      this.logger.info(
        `[DEV] Email not sent (MAIL_ENABLED=false). subject=${options.subject} template=${options.template}`,
      );
      return;
    }
    try {
      await this.sendWithBreaker(options);
    } catch (err) {
      this.logger.error(
        `Failed to send email (template=${options.template}): ${err instanceof Error ? err.message : String(err)}`,
      );
      throw err;
    }
  }
}
