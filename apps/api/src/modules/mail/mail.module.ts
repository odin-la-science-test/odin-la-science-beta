import { Module } from '@nestjs/common';

import { NotificationModule } from '../notification/notification.module';
import { MailController } from './mail.controller';
import { MailService } from './mail.service';

@Module({
  imports: [NotificationModule],
  controllers: [MailController],
  providers: [MailService],
})
export class MailModule {}
