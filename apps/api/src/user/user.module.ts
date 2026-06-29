import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module';
import { ErasureModule } from '../common/erasure/erasure.module';
import { EmailModule } from '../email/email.module';
import { UserController } from './user.controller';
import { UserService } from './user.service';

@Module({
  imports: [AuthModule, ErasureModule, EmailModule],
  controllers: [UserController],
  providers: [UserService],
  exports: [UserService],
})
export class UserModule {}
