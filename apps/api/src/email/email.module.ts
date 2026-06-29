import { join } from 'node:path';

import { BullModule } from '@nestjs/bullmq';
import { Global, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MailerModule } from '@nestjs-modules/mailer';
import { HandlebarsAdapter } from '@nestjs-modules/mailer/adapters/handlebars.adapter';

import { EmailProcessor } from './email.processor';
import { EmailService } from './email.service';
import { EMAIL_QUEUE, EmailQueueService } from './email-queue.service';

@Global()
@Module({
  imports: [
    // BullMQ over Valkey/Redis (AgDR-0094 + AgDR-0091): transactional email runs
    // off the request thread. Connection reuses the REDIS_* config.
    BullModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        connection: {
          host: config.get<string>('REDIS_HOST') ?? 'localhost',
          port: config.get<number>('REDIS_PORT') ?? 6379,
          password: config.get<string>('REDIS_PASSWORD'),
        },
      }),
    }),
    BullModule.registerQueue({ name: EMAIL_QUEUE }),
    MailerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        transport: {
          host: config.get<string>('SMTP_HOST') ?? 'localhost',
          port: Number(config.get<string>('SMTP_PORT') ?? '587'),
          secure: false,
          // STARTTLS is mandatory (AgDR-0093: mail.infomaniak.com:587, STARTTLS
          // required). Without requireTLS, nodemailer falls back to plaintext if
          // the server (or a MITM stripping the STARTTLS capability) does not
          // advertise STARTTLS — leaking SMTP credentials, message bodies and
          // password-reset URLs. requireTLS makes the send fail-closed instead.
          requireTLS: true,
          auth: {
            user: config.get<string>('SMTP_USER') ?? '',
            pass: config.get<string>('SMTP_PASSWORD') ?? '',
          },
        },
        defaults: {
          from: `"${config.get<string>('MAIL_FROM_NAME') ?? 'Odin La Science'}" <${
            config.get<string>('MAIL_FROM_ADDRESS') ?? 'noreply@odinlascience.fr'
          }>`,
        },
        template: {
          dir: join(__dirname, 'templates'),
          adapter: new HandlebarsAdapter(),
          options: { strict: true },
        },
      }),
    }),
  ],
  providers: [EmailService, EmailQueueService, EmailProcessor],
  exports: [EmailService, EmailQueueService],
})
export class EmailModule {}
