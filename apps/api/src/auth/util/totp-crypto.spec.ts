import { HttpException, InternalServerErrorException } from '@nestjs/common';

import { decryptTotpSecret, encryptTotpSecret } from './totp-crypto';

// A valid 32-byte (64 hex char) key.
const KEY = '0'.repeat(64);

describe('totp-crypto', () => {
  it('round-trips a secret (encrypt then decrypt)', () => {
    const secret = 'JBSWY3DPEHPK3PXP';
    const decrypted = decryptTotpSecret(encryptTotpSecret(secret, KEY), KEY);
    expect(decrypted).toBe(secret);
  });

  // #727 item 1 — apps/api/CONVENTIONS.md §Services bans raw `Error`: these must be
  // HttpException subclasses so GlobalExceptionFilter maps them to a clean 500.
  it('throws an HttpException (not a raw Error) for a wrong-length key', () => {
    expect(() => encryptTotpSecret('s', 'deadbeef')).toThrow(InternalServerErrorException);
    expect(() => encryptTotpSecret('s', 'deadbeef')).toThrow(HttpException);
  });

  it('throws an HttpException (not a raw Error) for a malformed ciphertext', () => {
    expect(() => decryptTotpSecret('only-one-part', KEY)).toThrow(InternalServerErrorException);
    expect(() => decryptTotpSecret('only-one-part', KEY)).toThrow(HttpException);
  });
});
