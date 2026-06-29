import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as oidc from 'openid-client';

/**
 * Federated-login via openid-client (AgDR-0187): a single standards-based,
 * OIDC-discovery code path for Google and any generic OIDC issuer, with PKCE by
 * default. Replaces the former hand-rolled Google token/userinfo client. CAS is
 * a different protocol and stays in cas.client.ts.
 *
 * Issuers are configured via env: Google by default (GOOGLE_*); a generic issuer
 * is enabled by populating OIDC_ISSUER_URL/OIDC_CLIENT_ID/OIDC_CLIENT_SECRET/
 * OIDC_REDIRECT_URI. Add more issuers by extending IssuerKey + issuerSettings.
 */
export type OidcIssuer = 'google' | 'generic';

export interface OidcClaims {
  sub: string;
  email?: string;
  given_name?: string;
  family_name?: string;
}

interface IssuerSettings {
  issuerUrl: string;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  scope: string;
}

@Injectable()
export class OidcService {
  // Discovered configurations are cached per issuer (discovery hits the network).
  private readonly configs = new Map<OidcIssuer, Promise<oidc.Configuration>>();

  constructor(private readonly config: ConfigService) {}

  private issuerSettings(issuer: OidcIssuer): IssuerSettings {
    if (issuer === 'google') {
      return {
        issuerUrl: 'https://accounts.google.com',
        clientId: this.config.get<string>('GOOGLE_CLIENT_ID') ?? '',
        clientSecret: this.config.get<string>('GOOGLE_CLIENT_SECRET') ?? '',
        redirectUri: this.config.get<string>('GOOGLE_REDIRECT_URI') ?? '',
        scope: 'openid email profile',
      };
    }
    return {
      issuerUrl: this.config.get<string>('OIDC_ISSUER_URL') ?? '',
      clientId: this.config.get<string>('OIDC_CLIENT_ID') ?? '',
      clientSecret: this.config.get<string>('OIDC_CLIENT_SECRET') ?? '',
      redirectUri: this.config.get<string>('OIDC_REDIRECT_URI') ?? '',
      scope: this.config.get<string>('OIDC_SCOPE') ?? 'openid email profile',
    };
  }

  isConfigured(issuer: OidcIssuer): boolean {
    const s = this.issuerSettings(issuer);
    return Boolean(s.issuerUrl && s.clientId && s.redirectUri);
  }

  private getConfig(issuer: OidcIssuer): Promise<oidc.Configuration> {
    const existing = this.configs.get(issuer);
    if (existing) return existing;
    const s = this.issuerSettings(issuer);
    if (!this.isConfigured(issuer)) {
      throw new InternalServerErrorException(`OIDC issuer '${issuer}' is not configured`);
    }
    const discovered = oidc.discovery(new URL(s.issuerUrl), s.clientId, s.clientSecret);
    this.configs.set(issuer, discovered);
    return discovered;
  }

  /**
   * Build the authorization redirect URL with PKCE + state. The returned
   * `state` and `codeVerifier` MUST be persisted (keyed by state) until the
   * callback so exchangeCode can verify them.
   */
  async buildAuthUrl(
    issuer: OidcIssuer,
  ): Promise<{ url: string; state: string; codeVerifier: string }> {
    const config = await this.getConfig(issuer);
    const s = this.issuerSettings(issuer);
    const codeVerifier = oidc.randomPKCECodeVerifier();
    const codeChallenge = await oidc.calculatePKCECodeChallenge(codeVerifier);
    const state = oidc.randomState();
    const url = oidc.buildAuthorizationUrl(config, {
      redirect_uri: s.redirectUri,
      scope: s.scope,
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
      state,
    });
    return { url: url.href, state, codeVerifier };
  }

  /**
   * Exchange the authorization code (carried on the callback URL) for tokens and
   * return the verified ID-token claims. Reconstructs the callback URL from the
   * configured redirect URI + received params to avoid reverse-proxy host drift.
   */
  async exchangeCode(
    issuer: OidcIssuer,
    code: string,
    expectedState: string,
    codeVerifier: string,
  ): Promise<OidcClaims> {
    const config = await this.getConfig(issuer);
    const s = this.issuerSettings(issuer);
    const currentUrl = new URL(s.redirectUri);
    currentUrl.searchParams.set('code', code);
    currentUrl.searchParams.set('state', expectedState);
    const tokens = await oidc.authorizationCodeGrant(config, currentUrl, {
      pkceCodeVerifier: codeVerifier,
      expectedState,
    });
    const claims = tokens.claims();
    if (!claims?.sub) {
      throw new InternalServerErrorException('OIDC token has no subject (sub)');
    }
    return {
      sub: String(claims.sub),
      email: typeof claims.email === 'string' ? claims.email : undefined,
      given_name: typeof claims.given_name === 'string' ? claims.given_name : undefined,
      family_name: typeof claims.family_name === 'string' ? claims.family_name : undefined,
    };
  }
}
