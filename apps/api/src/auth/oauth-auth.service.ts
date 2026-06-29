import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { User } from '@prisma/client';
import { AuthProvider } from '@prisma/client';
import type { Request } from 'express';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';

import { PrismaService } from '../prisma/prisma.service';
import { AuthService, TokenBundle } from './auth.service';
import { CasClient } from './cas.client';
import { AuthProviderConflictException } from './exceptions/auth-provider-conflict.exception';
import type { OidcClaims } from './oidc.service';

export interface OAuthLoginResult extends TokenBundle {
  user: User;
}

@Injectable()
export class OAuthAuthService {
  constructor(
    @InjectPinoLogger(OAuthAuthService.name)
    private readonly logger: PinoLogger,
    private readonly prisma: PrismaService,
    private readonly authService: AuthService,
    private readonly casClient: CasClient,
    private readonly config: ConfigService,
  ) {}

  // Claims come from OidcService.exchangeCode (openid-client, AgDR-0187) — the
  // OIDC handshake (PKCE/state) is done in the controller; here we map the
  // verified identity to an OLS user + session.
  async authenticateWithGoogle(
    claims: OidcClaims,
    deviceInfo: string,
    ipAddress: string,
    request?: Request,
  ): Promise<OAuthLoginResult> {
    if (!claims.email) {
      throw new BadRequestException('Google account has no email claim');
    }

    const user = await this.findOrCreateOAuthUser(
      claims.email,
      AuthProvider.GOOGLE,
      claims.sub,
      claims.given_name ?? '',
      claims.family_name ?? '',
    );

    const tokens = await this.authService.createSessionForUser(
      user,
      deviceInfo,
      ipAddress,
      request,
    );
    return { user, ...tokens };
  }

  async authenticateWithCas(
    ticket: string,
    deviceInfo: string,
    ipAddress: string,
    request?: Request,
  ): Promise<OAuthLoginResult> {
    const serviceUrl = this.config.get<string>('CAS_SERVICE_URL') ?? '';
    const info = await this.casClient.validateTicket(ticket, serviceUrl);

    const user = await this.findOrCreateOAuthUser(
      info.email,
      AuthProvider.CAS_UNIV_LILLE,
      info.uid,
      info.firstName,
      info.lastName,
    );

    const tokens = await this.authService.createSessionForUser(
      user,
      deviceInfo,
      ipAddress,
      request,
    );
    return { user, ...tokens };
  }

  async findOrCreateOAuthUser(
    email: string,
    provider: AuthProvider,
    externalId: string,
    firstName: string,
    lastName: string,
  ): Promise<User> {
    const normalizedEmail = email.toLowerCase();
    const existing = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existing) {
      if (existing.authProvider !== provider) {
        throw new AuthProviderConflictException(existing.authProvider);
      }
      if (!existing.externalId && externalId) {
        return this.prisma.user.update({
          where: { id: existing.id },
          data: { externalId },
        });
      }
      return existing;
    }

    return this.prisma.user.create({
      data: {
        email: normalizedEmail,
        firstName,
        lastName,
        authProvider: provider,
        externalId,
        emailVerified: true,
        password: null,
      },
    });
  }
}
