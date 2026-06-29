import { z } from 'zod';

/**
 * Single source of truth for the client-side password policy
 * (min 12 chars + uppercase + digit + special).
 *
 * The same policy was previously hand-encoded twice inside register-page.tsx
 * (the live-checklist array AND the zod schema) and had drifted in
 * reset-password-page.tsx (which only enforced the length) — #831. The actual
 * policy values live here once; both the live checklist and the zod field below
 * derive from them, so a policy change happens in one place.
 *
 * NOTE: this is the UX/feedback layer only — authoritative validation is enforced
 * server-side (positive validation, ASVS V5.1.x). This is not the security
 * boundary; it keeps the two client representations in sync.
 */
export const PASSWORD_MIN_LENGTH = 12;
const UPPERCASE = /[A-Z]/;
const DIGIT = /\d/;
const SPECIAL = /[^A-Za-z0-9]/;

/** Ordered policy rules for the live "password requirements" checklist. */
export const PASSWORD_RULES = [
  { key: 'auth.passwordMin', test: (p: string) => p.length >= PASSWORD_MIN_LENGTH },
  { key: 'auth.passwordUppercase', test: (p: string) => UPPERCASE.test(p) },
  { key: 'auth.passwordNumber', test: (p: string) => DIGIT.test(p) },
  { key: 'auth.passwordSpecial', test: (p: string) => SPECIAL.test(p) },
] as const;

/** A zod string field enforcing the full password policy (same i18n message keys). */
export const passwordField = z
  .string()
  .min(PASSWORD_MIN_LENGTH, 'auth.passwordMin')
  .regex(UPPERCASE, 'auth.passwordUppercase')
  .regex(DIGIT, 'auth.passwordNumber')
  .regex(SPECIAL, 'auth.passwordSpecial');
