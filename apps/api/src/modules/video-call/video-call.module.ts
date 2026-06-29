import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';

import { TurnCredentialsController } from './turn-credentials.controller';
import { TurnCredentialsService } from './turn-credentials.service';
import { VideoCallGateway } from './video-call.gateway';

@Module({
  imports: [
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_SECRET'),
      }),
    }),
  ],
  controllers: [TurnCredentialsController],
  providers: [VideoCallGateway, TurnCredentialsService],
})
export class VideoCallModule {}
