import * as argon2 from 'argon2';

/**
 * Canonical Argon2id parameters for every password / recovery-code / secret hash
 * in the system (AgDR-0183, OWASP Password Storage 2024: memory >= 19 MiB,
 * iterations >= 2, parallelism >= 1).
 *
 * Single source of truth — the next OWASP step (memoryCost 24576) is a one-line
 * bump here, not four. A plain const carries no DI/module dependency, so every
 * service can import it directly without coupling to a NestJS provider.
 */
export const ARGON2_OPTIONS = {
  type: argon2.argon2id,
  memoryCost: 19456, // 19 MiB
  timeCost: 2,
  parallelism: 1,
} as const;
