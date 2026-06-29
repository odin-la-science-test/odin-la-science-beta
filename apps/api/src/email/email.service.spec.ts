import { ConfigService } from '@nestjs/config';
import { Test, type TestingModule } from '@nestjs/testing';
import { MailerService } from '@nestjs-modules/mailer';
import { getLoggerToken } from 'nestjs-pino';

import { CircuitBreakerService } from '../common/circuit-breaker/circuit-breaker.service';
import { EmailService, type SendEmailOptions } from './email.service';

describe('EmailService', () => {
  // The breaker-protected sender returned by CircuitBreakerService.wrap().
  const send = jest.fn<Promise<void>, [SendEmailOptions]>();
  let service: EmailService;
  let config: { get: jest.Mock };

  const opts: SendEmailOptions = {
    to: 'recipient@example.com',
    subject: 'Subject',
    template: 'welcome',
    context: {},
  };

  async function build(): Promise<EmailService> {
    config = { get: jest.fn() };
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EmailService,
        {
          provide: getLoggerToken(EmailService.name),
          useValue: {
            info: jest.fn(),
            warn: jest.fn(),
            error: jest.fn(),
            debug: jest.fn(),
          },
        },
        { provide: MailerService, useValue: { sendMail: jest.fn() } },
        { provide: ConfigService, useValue: config },
        // wrap() returns the breaker-protected sender; mock it to a spy we assert on.
        {
          provide: CircuitBreakerService,
          useValue: { wrap: jest.fn().mockReturnValue(send) },
        },
      ],
    }).compile();
    return module.get<EmailService>(EmailService);
  }

  beforeEach(async () => {
    jest.clearAllMocks();
    service = await build();
  });

  // Regression: MAIL_ENABLED is a boolean in the validated config (env.validation.ts
  // `booleanFromEnv`). The old code did `config.get<string>('MAIL_ENABLED') === 'true'`,
  // so a boolean `true` compared `false` and ALL transactional email (password reset,
  // verification...) was silently dropped in production. See audit issue #63.
  it('sends when MAIL_ENABLED is the boolean true', async () => {
    config.get.mockReturnValue(true);
    await service.sendEmail(opts);
    expect(send).toHaveBeenCalledWith(opts);
  });

  it('does not send when MAIL_ENABLED is false', async () => {
    config.get.mockReturnValue(false);
    await service.sendEmail(opts);
    expect(send).not.toHaveBeenCalled();
  });

  it('does not send when MAIL_ENABLED is unset (defaults to false)', async () => {
    config.get.mockReturnValue(undefined);
    await service.sendEmail(opts);
    expect(send).not.toHaveBeenCalled();
  });

  it('rethrows when the transport fails while enabled', async () => {
    config.get.mockReturnValue(true);
    send.mockRejectedValueOnce(new Error('smtp down'));
    await expect(service.sendEmail(opts)).rejects.toThrow('smtp down');
  });
});
