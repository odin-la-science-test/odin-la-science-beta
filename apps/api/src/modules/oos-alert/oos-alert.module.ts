import { Module } from '@nestjs/common';

import { NotificationModule } from '../notification/notification.module';
import { OosAlertController } from './oos-alert.controller';
import { OosAlertService } from './oos-alert.service';

@Module({
  imports: [NotificationModule],
  controllers: [OosAlertController],
  providers: [OosAlertService],
  exports: [OosAlertService],
})
export class OosAlertModule {}
