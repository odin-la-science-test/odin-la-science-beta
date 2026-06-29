import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

import { InternalServerErrorException } from '@nestjs/common';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12;

function resolveKey(encryptionKey: string): Buffer {
  const key = Buffer.from(encryptionKey, 'hex');
  if (key.length !== 32) {
    // apps/api/CONVENTIONS.md §Services: never throw a raw `Error` — always an
    // HttpException subclass. A misconfigured TOTP_ENCRYPTION_KEY is a server-side
    // misconfiguration, not client input → 500 (the global filter never leaks the message).
    throw new InternalServerErrorException('TOTP_ENCRYPTION_KEY must be 32 bytes (64 hex chars)');
  }
  return key;
}

export function encryptTotpSecret(secret: string, encryptionKey: string): string {
  const key = resolveKey(encryptionKey);
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, key, iv, { authTagLength: 16 });
  const encrypted = Buffer.concat([cipher.update(secret, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

export function decryptTotpSecret(encryptedSecret: string, encryptionKey: string): string {
  const parts = encryptedSecret.split(':');
  // apps/api/CONVENTIONS.md §Services: HttpException subclass, never a raw `Error`. A
  // malformed stored ciphertext is a server-side data-integrity fault (the column is never
  // client-supplied), so 500 is correct; MfaService callers wrap this in a bare `catch`.
  if (parts.length !== 3)
    throw new InternalServerErrorException('Invalid encrypted TOTP secret format');
  const key = resolveKey(encryptionKey);
  const iv = Buffer.from(parts[0]!, 'hex');
  const tag = Buffer.from(parts[1]!, 'hex');
  const data = Buffer.from(parts[2]!, 'hex');
  const decipher = createDecipheriv(ALGORITHM, key, iv, { authTagLength: 16 });
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
}
