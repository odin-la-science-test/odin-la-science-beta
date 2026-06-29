/**
 * Cryptographically-strong base36 random string of `length` characters.
 *
 * Drop-in replacement for `Math.random().toString(36).substring(2, n)` in id
 * generation — uses the Web Crypto CSPRNG (sonarjs/pseudo-random). The modulo
 * is biased by < 1 part in 36, which is irrelevant for opaque element ids.
 */
export function randomBase36(length: number): string {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  let out = '';
  for (const b of bytes) out += (b % 36).toString(36);
  return out;
}
