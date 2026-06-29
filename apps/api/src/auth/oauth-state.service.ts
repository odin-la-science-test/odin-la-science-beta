import { Injectable } from '@nestjs/common';

import { CacheService } from '../common/cache/cache.service';

const TTL_MS = 10 * 60 * 1000; // 10 minutes

/**
 * Bridges the OIDC authorization-code handshake across the redirect → callback
 * request boundary (AgDR-0187): stores the PKCE code_verifier keyed by the
 * one-time `state`, then consumes it on callback. The `state` itself is the CSRF
 * token (a missing/expired entry on callback = rejected).
 */
@Injectable()
export class OAuthStateService {
  constructor(private readonly cache: CacheService) {}

  async store(state: string, codeVerifier: string): Promise<void> {
    await this.cache.set(`oauth:pkce:${state}`, codeVerifier, TTL_MS);
  }

  /** Returns the stored code_verifier and deletes it (one-time use), or null. */
  async consume(state: string): Promise<string | null> {
    const key = `oauth:pkce:${state}`;
    const codeVerifier = await this.cache.get<string>(key);
    if (!codeVerifier) return null;
    await this.cache.del(key);
    return codeVerifier;
  }
}
