import { Module } from '@nestjs/common';

import { NotificationModule } from '../notification/notification.module';
import { SignaturesModule } from '../signatures/signatures.module';
import { ValidationController } from './validation.controller';
import { ValidationService } from './validation.service';

@Module({
  imports: [SignaturesModule, NotificationModule],
  controllers: [ValidationController],
  providers: [ValidationService],
  exports: [ValidationService],
})
export class ValidationModule {}
