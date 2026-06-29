import { Controller, Get, InternalServerErrorException, Query, Req, Res } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';

import { setAuthCookies } from './auth-cookies';
import { OAuthAuthService } from './oauth-auth.service';
import { OAuthStateService } from './oauth-state.service';
import { OidcService } from './oidc.service';
import { extractDeviceInfo, extractIpAddress } from './util/device-info';

@ApiTags('Auth')
@Controller('auth')
export class OAuthController {
  constructor(
    @InjectPinoLogger(OAuthController.name)
    private readonly logger: PinoLogger,
    private readonly oauthAuthService: OAuthAuthService,
    private readonly oauthStateService: OAuthStateService,
    private readonly oidc: OidcService,
    private readonly config: ConfigService,
  ) {}

  // ---------- GOOGLE ----------

  @Get('oauth2/google')
  @Throttle({ auth: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: 'Initiate Google OAuth login' })
  async googleLogin(@Res() reply: Response): Promise<void> {
    const frontend = this.config.get<string>('FRONTEND_URL') ?? '';
    if (!this.oidc.isConfigured('google')) {
      return this.redirectError(
        reply,
        frontend,
        'google_not_configured',
        'Connexion Google non disponible',
      );
    }
    try {
      // openid-client (AgDR-0187): discovery + PKCE + state. The verifier is
      // persisted keyed by state until the callback.
      const { url, state, codeVerifier } = await this.oidc.buildAuthUrl('google');
      await this.oauthStateService.store(state, codeVerifier);
      void reply.redirect(url);
    } catch (err) {
      this.logger.error('Google login init failed', err);
      this.redirectError(reply, frontend, 'google_error', 'Erreur initialisation OAuth Google');
    }
  }

  @Get('oauth2/google/callback')
  @Throttle({ auth: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: 'Google OAuth callback' })
  async googleCallback(
    @Query('code') code: string,
    @Query('state') state: string,
    @Req() req: Request,
    @Res() reply: Response,
  ): Promise<void> {
    const frontend = this.config.get<string>('FRONTEND_URL') ?? '';
    try {
      if (!code || !state) {
        return this.redirectError(reply, frontend, 'google_error', 'Parametres manquants');
      }
      const codeVerifier = await this.oauthStateService.consume(state);
      if (!codeVerifier) {
        return this.redirectError(reply, frontend, 'google_error', 'State invalide ou expire');
      }
      const claims = await this.oidc.exchangeCode('google', code, state, codeVerifier);
      const { device, ip } = this.extractClient(req);
      const result = await this.oauthAuthService.authenticateWithGoogle(claims, device, ip, req);
      setAuthCookies(reply, this.config, result.accessToken, result.refreshToken);
      void reply.redirect(`${frontend}/oauth-callback?status=success`);
    } catch (err) {
      this.logger.error('Google callback failed', err);
      this.redirectError(reply, frontend, 'google_error', 'Erreur connexion OAuth Google');
    }
  }

  // ---------- CAS ----------

  @Get('cas/login')
  @Throttle({ auth: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: 'Initiate CAS login' })
  casLogin(@Res() reply: Response): void {
    try {
      const casServer = this.requireConfig('CAS_SERVER_URL');
      const serviceUrl = this.requireConfig('CAS_SERVICE_URL');
      const url = `${casServer}/login?service=${encodeURIComponent(serviceUrl)}`;
      void reply.redirect(url);
    } catch (err) {
      this.logger.error('CAS login init failed', err);
      throw new InternalServerErrorException('CAS login init failed');
    }
  }

  @Get('cas/callback')
  @Throttle({ auth: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: 'CAS callback' })
  async casCallback(
    @Query('ticket') ticket: string,
    @Req() req: Request,
    @Res() reply: Response,
  ): Promise<void> {
    const frontend = this.config.get<string>('FRONTEND_URL') ?? '';
    try {
      if (!ticket) {
        return this.redirectError(reply, frontend, 'cas_error', 'Ticket manquant');
      }
      const { device, ip } = this.extractClient(req);
      const result = await this.oauthAuthService.authenticateWithCas(ticket, device, ip, req);
      setAuthCookies(reply, this.config, result.accessToken, result.refreshToken);
      void reply.redirect(`${frontend}/oauth-callback?status=success`);
    } catch (err) {
      this.logger.error('CAS callback failed', err);
      this.redirectError(reply, frontend, 'cas_error', 'Erreur connexion CAS');
    }
  }

  // ---------- helpers ----------

  private requireConfig(key: string): string {
    const value = this.config.get<string>(key);
    if (!value) {
      throw new InternalServerErrorException(`Missing environment variable: ${key}`);
    }
    return value;
  }

  private extractClient(req: Request): { device: string; ip: string } {
    return { device: extractDeviceInfo(req), ip: extractIpAddress(req) };
  }

  private redirectError(reply: Response, frontend: string, error: string, message: string): void {
    const url =
      `${frontend}/login?error=${encodeURIComponent(error)}` +
      `&message=${encodeURIComponent(message ?? '')}`;
    void reply.redirect(url);
  }
}
