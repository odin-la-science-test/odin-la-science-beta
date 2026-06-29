import { createHash } from 'node:crypto';

import { HttpException, HttpStatus, Logger } from '@nestjs/common';

// Non-injectable utility -- the native NestJS Logger is fine here (no DI context available)
const logger = new Logger('HibpCheck');

/**
 * HIBP k-anonymity: only the first 5 characters of the SHA-1 hash are sent.
 * Zero knowledge of the password on the HIBP side.
 * Source: https://haveibeenpwned.com/API/v3#PwnedPasswords
 */
export async function assertPasswordNotBreached(password: string): Promise<void> {
  // eslint-disable-next-line sonarjs/hashing -- SHA-1 is mandated by the HIBP Pwned Passwords k-anonymity range API (only the 5-char prefix leaves the process)
  const sha1 = createHash('sha1').update(password).digest('hex').toUpperCase();
  const prefix = sha1.slice(0, 5);
  const suffix = sha1.slice(5);

  let text: string;
  try {
    const res = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`, {
      headers: { 'Add-Padding': 'true' },
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) {
      logger.warn(`HIBP API returned ${res.status} — skipping check`);
      return;
    }
    text = await res.text();
  } catch (err) {
    logger.warn(
      `HIBP check failed (${err instanceof Error ? err.message : String(err)}) — skipping check`,
    );
    return;
  }

  const found = text.split('\r\n').some((line) => line.split(':')[0] === suffix);

  if (found) {
    // AgDR-0184: a breach hit is HTTP 422 carrying the canonical
    // `validation.password_pwned` code so clients can programmatically
    // distinguish it (AgDR-0079 error taxonomy).
    throw new HttpException(
      {
        message:
          'This password has appeared in known data breaches. Please choose a different one.',
        code: 'validation.password_pwned',
      },
      HttpStatus.UNPROCESSABLE_ENTITY,
    );
  }
}
