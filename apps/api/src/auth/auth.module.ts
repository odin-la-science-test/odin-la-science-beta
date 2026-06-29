import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';

import { EmailModule } from '../email/email.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { accessTtlSeconds } from './auth-cookies';
import { CasClient } from './cas.client';
import { CaslAbilityFactory } from './casl/casl-ability.factory';
import { PoliciesGuard } from './casl/policies.guard';
import { DenyGuestGuard } from './deny-guest.guard';
import { EmailVerificationService } from './email-verification.service';
import { JwtStrategy } from './jwt.strategy';
import { JwtAuthGuard } from './jwt-auth.guard';
import { MfaController } from './mfa.controller';
import { MfaService } from './mfa.service';
import { OAuthController } from './oauth.controller';
import { OAuthAuthService } from './oauth-auth.service';
import { OAuthStateService } from './oauth-state.service';
import { OidcService } from './oidc.service';
import { PasswordResetService } from './password-reset.service';
import { SessionCleanupScheduler } from './schedulers/session-cleanup.scheduler';
import { TokenCleanupScheduler } from './schedulers/token-cleanup.scheduler';
import { SessionController } from './session.controller';

@Module({
  imports: [
    EmailModule,
    HttpModule,
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get<string>('JWT_SECRET'),
        signOptions: {
          expiresIn: accessTtlSeconds(config),
        },
      }),
    }),
  ],
  controllers: [AuthController, MfaController, OAuthController, SessionController],
  providers: [
    AuthService,
    MfaService,
    OAuthAuthService,
    OAuthStateService,
    OidcService,
    CasClient,
    EmailVerificationService,
    PasswordResetService,
    JwtStrategy,
    JwtAuthGuard,
    DenyGuestGuard,
    SessionCleanupScheduler,
    TokenCleanupScheduler,
    CaslAbilityFactory,
    PoliciesGuard,
  ],
  exports: [
    AuthService,
    MfaService,
    EmailVerificationService,
    PasswordResetService,
    JwtAuthGuard,
    DenyGuestGuard,
    JwtModule,
    CaslAbilityFactory,
    PoliciesGuard,
  ],
})
export class AuthModule {}
