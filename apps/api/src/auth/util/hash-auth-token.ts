import { createHash } from 'node:crypto';

/**
 * Hash a single-use opaque auth token for storage-at-rest lookup — the shared
 * primitive behind the refresh, email-verification and password-reset tokens
 * (AgDR-0186 / AgDR-0188 high-entropy token). Single source of the at-rest hashing
 * rule: a future change (pepper, HMAC-SHA256, algorithm migration) updates every
 * token path at once.
 *
 * NOT for the audit row-chain, signature-content, or idempotency request-body
 * digests — those are distinct knowledge and must not be unified here.
 */
export function hashAuthToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}
