import type { ConfigService } from '@nestjs/config';
import type { Response } from 'express';

/**
 * Single source of truth for the auth-cookie contract (AgDR-0154 DRY).
 *
 * Both AuthController and OAuthController issue the same `access_token` /
 * `refresh_token` cookie pair, and the guest endpoint writes the access cookie
 * alone. Centralising the names, flags (httpOnly, sameSite 'lax', COOKIE_SECURE)
 * and the refresh-cookie path scoping here keeps `setAuthCookies` /
 * `clearAuthCookies` consistent and removes the verbatim duplication that had
 * already drifted (the seconds→ms maxAge bug comment existed in only one copy).
 */

export const ACCESS_COOKIE = 'access_token';
export const REFRESH_COOKIE = 'refresh_token';

/** Refresh cookie is scoped to the refresh route so it is not sent on every request. */
export const REFRESH_COOKIE_PATH = '/api/v1/auth/refresh';

/**
 * JWT TTL fallbacks in seconds — authoritative defaults live in
 * `config/env.validation.ts`; these mirror them only for the
 * `ConfigService.get(...) ?? <default>` belt-and-braces path (AgDR-0069).
 */
export const DEFAULT_JWT_ACCESS_EXPIRATION_S = 900;
export const DEFAULT_JWT_REFRESH_EXPIRATION_S = 604_800;

function isSecure(config: ConfigService): boolean {
  return (config.get<string>('COOKIE_SECURE') ?? 'false') === 'true';
}

/** Access-token TTL in seconds, env-driven with the shared default fallback. */
export function accessTtlSeconds(config: ConfigService): number {
  return Number(
    config.get<string>('JWT_ACCESS_EXPIRATION') ?? String(DEFAULT_JWT_ACCESS_EXPIRATION_S),
  );
}

/** Refresh-token TTL in seconds, env-driven with the shared default fallback. */
export function refreshTtlSeconds(config: ConfigService): number {
  return Number(
    config.get<string>('JWT_REFRESH_EXPIRATION') ?? String(DEFAULT_JWT_REFRESH_EXPIRATION_S),
  );
}

/** Write the access-token cookie. `ttlSeconds` is seconds; maxAge is milliseconds. */
export function setAccessCookie(
  reply: Response,
  config: ConfigService,
  accessToken: string,
  ttlSeconds: number,
): void {
  reply.cookie(ACCESS_COOKIE, accessToken, {
    httpOnly: true,
    secure: isSecure(config),
    sameSite: 'lax',
    path: '/',
    // Express res.cookie maxAge is in MILLISECONDS; the TTLs are seconds.
    // (Bug: `maxAge: ttlSeconds` made the access cookie expire after 900ms,
    // so every authed request right after login 401'd → redirect loop.)
    maxAge: ttlSeconds * 1000,
  });
}

/** Write the access + refresh cookie pair issued by login/register/refresh/OAuth. */
export function setAuthCookies(
  reply: Response,
  config: ConfigService,
  accessToken: string,
  refreshToken: string,
): void {
  setAccessCookie(reply, config, accessToken, accessTtlSeconds(config));
  reply.cookie(REFRESH_COOKIE, refreshToken, {
    httpOnly: true,
    secure: isSecure(config),
    sameSite: 'lax',
    path: REFRESH_COOKIE_PATH,
    maxAge: refreshTtlSeconds(config) * 1000,
  });
}

/** Clear both auth cookies — paths MUST match the ones used when setting them. */
export function clearAuthCookies(reply: Response): void {
  reply.clearCookie(ACCESS_COOKIE, { path: '/' });
  reply.clearCookie(REFRESH_COOKIE, { path: REFRESH_COOKIE_PATH });
}
