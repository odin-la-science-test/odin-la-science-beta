import { createHmac } from 'node:crypto';

import { ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { TurnCredentialsService } from './turn-credentials.service';

// Test-only fake values (not real credentials).
const SECRET = 'fixture-not-a-real-secret';
const URLS = 'turn:turn.ols.test:3478?transport=udp, turns:turn.ols.test:5349?transport=tcp';

describe('TurnCredentialsService', () => {
  it('throws ServiceUnavailable when TURN is not configured (STUN-only fallback)', () => {
    const svc = new TurnCredentialsService(new ConfigService({}));
    expect(() => svc.mintFor(42n)).toThrow(ServiceUnavailableException);
  });

  it('mints a credential coturn can validate (HMAC-SHA1 over "<expiry>:<userId>")', () => {
    const svc = new TurnCredentialsService(
      new ConfigService({
        TURN_STATIC_AUTH_SECRET: SECRET,
        TURN_URLS: URLS,
        TURN_CRED_TTL_SECONDS: 3600,
      }),
    );

    const creds = svc.mintFor(42n);

    const [expiry, userId] = creds.username.split(':');
    expect(userId).toBe('42');
    expect(Number(expiry)).toBeGreaterThan(Math.floor(Date.now() / 1000));

    // exactly what coturn recomputes to authorise the allocation
    // eslint-disable-next-line sonarjs/hardcoded-secret-signatures -- fixture, not a real secret
    const expected = createHmac('sha1', SECRET).update(creds.username).digest('base64');
    expect(creds.credential).toBe(expected);

    expect(creds.urls).toEqual([
      'turn:turn.ols.test:3478?transport=udp',
      'turns:turn.ols.test:5349?transport=tcp',
    ]);
  });

  it('honours TURN_CRED_TTL_SECONDS for the expiry window', () => {
    const svc = new TurnCredentialsService(
      new ConfigService({
        TURN_STATIC_AUTH_SECRET: SECRET,
        TURN_URLS: URLS,
        TURN_CRED_TTL_SECONDS: 120,
      }),
    );
    const now = Math.floor(Date.now() / 1000);
    const expiry = Number(svc.mintFor(7n).username.split(':')[0]);
    expect(expiry).toBeGreaterThanOrEqual(now + 120 - 2);
    expect(expiry).toBeLessThanOrEqual(now + 120 + 2);
  });
});
