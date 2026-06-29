import { Module } from '@nestjs/common';

import { SignetController } from './signet.controller';
import { SignetService } from './signet.service';

@Module({
  controllers: [SignetController],
  providers: [SignetService],
  exports: [SignetService],
})
export class SignetModule {}
