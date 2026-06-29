import { SetMetadata } from '@nestjs/common';

export const IDEMPOTENT_KEY = 'ols:idempotent';

export interface IdempotentOptions {
  /** Seconds the key + captured response are retained for replay. Default 24h (Stripe modal). */
  ttlSeconds?: number;
}

export interface IdempotentMeta {
  ttlSeconds: number;
}

/**
 * Opt-in idempotency for a side-effecting POST (AgDR-0078). When a client sends the same
 * `Idempotency-Key` header within the TTL window, the stored response is replayed instead
 * of re-executing the handler. Apply to payment / irreversible-creation / outbound-
 * communication endpoints — never to natively-idempotent GET/PUT/DELETE. Scoped per user
 * (OLS is single-tenant; the paved-road default scopes per account).
 */
export const Idempotent = (options: IdempotentOptions = {}): MethodDecorator =>
  SetMetadata(IDEMPOTENT_KEY, {
    ttlSeconds: options.ttlSeconds ?? 86_400,
  } satisfies IdempotentMeta);
