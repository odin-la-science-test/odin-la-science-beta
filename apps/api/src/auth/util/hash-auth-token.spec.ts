import { hashAuthToken } from './hash-auth-token';

describe('hashAuthToken', () => {
  it('returns the hex SHA-256 of the token (canonical empty-string vector)', () => {
    expect(hashAuthToken('')).toBe(
      'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    );
  });

  it('is deterministic — the verify/refresh path re-derives the same at-rest hash', () => {
    expect(hashAuthToken('high-entropy-token')).toBe(hashAuthToken('high-entropy-token'));
  });

  it('produces a 64-char hex digest', () => {
    expect(hashAuthToken('x')).toMatch(/^[0-9a-f]{64}$/);
  });
});
