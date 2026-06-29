import { createHmac } from 'node:crypto';

import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { TurnCredentialsDto } from './dto/turn-credentials.dto';

/**
 * Mints ephemeral TURN credentials per the coturn `use-auth-secret` REST scheme
 * (draft-uberti-behave-turn-rest): coturn and this service share ONE
 * `TURN_STATIC_AUTH_SECRET`; coturn validates statelessly by recomputing the HMAC,
 * so no per-user state is synced. The raw secret never leaves the server — only
 * the short-lived derived pair is returned (#635 / AgDR-LOCAL-0014 trip-wire a).
 *
 * Absence of config (no TURN_STATIC_AUTH_SECRET / TURN_URLS) is a 503 the frontend
 * treats as "STUN-only fallback" — preserving the pre-TURN behaviour (calls still
 * work for the ~90% of peers that don't need a relay).
 */
@Injectable()
export class TurnCredentialsService {
  constructor(private readonly config: ConfigService) {}

  mintFor(userId: bigint): TurnCredentialsDto {
    const secret = this.config.get<string>('TURN_STATIC_AUTH_SECRET');
    const urlsRaw = this.config.get<string>('TURN_URLS');
    if (!secret || !urlsRaw) {
      // Not configured → caller falls back to STUN-only (#635 keeps TURN optional).
      throw new ServiceUnavailableException('TURN relay not configured');
    }

    const ttl = this.config.get<number>('TURN_CRED_TTL_SECONDS') ?? 3600;
    const expiry = Math.floor(Date.now() / 1000) + ttl;
    const username = `${expiry}:${userId.toString()}`;
    const credential = createHmac('sha1', secret).update(username).digest('base64');

    const urls = urlsRaw
      .split(',')
      .map((u) => u.trim())
      .filter((u) => u.length > 0);

    const dto = new TurnCredentialsDto();
    dto.urls = urls;
    dto.username = username;
    dto.credential = credential;
    return dto;
  }
}
