import { validateEnv } from './env.validation';

// AgDR-0065 — characterises the env validation contract after the
// Joi → Zod migration. Pins in particular: the `z.coerce.boolean` trap ('false' must
// produce false, not true), defaults, required fields, the conditional
// MAIL_ENABLED → SMTP_HOST, numeric coercion, the DATABASE_URL scheme, and the
// fact that out-of-schema variables pass through (z.looseObject).

/** Minimal set of required variables (without defaults) for a valid boot. */
function minimalEnv(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    DATABASE_URL: 'postgresql://user:pass@localhost:5432/ols',
    REDIS_PASSWORD: 'redis-secret',
    JWT_SECRET: 'x'.repeat(32),
    FRONTEND_URL: 'http://localhost:3000',
    TOTP_ENCRYPTION_KEY: 'a'.repeat(64),
    MINIO_ROOT_USER: 'minio-access',
    MINIO_ROOT_PASSWORD: 'minio-secret',
    ...overrides,
  };
}

describe('validateEnv', () => {
  it('accepts a minimal environment and applies defaults', () => {
    const env = validateEnv(minimalEnv());

    expect(env.PORT).toBe(3000);
    expect(env.NODE_ENV).toBe('development');
    expect(env.LOG_LEVEL).toBe('info');
    expect(env.REDIS_HOST).toBe('localhost');
    expect(env.REDIS_PORT).toBe(6379);
    expect(env.JWT_ACCESS_EXPIRATION).toBe(900);
    expect(env.JWT_REFRESH_EXPIRATION).toBe(604800);
    expect(env.MAIL_FROM_ADDRESS).toBe('noreply@odinlascience.fr');
    expect(env.OTEL_SERVICE_NAME).toBe('ols-backend');
  });

  describe('booleans from strings (z.coerce.boolean trap)', () => {
    it("treats 'false' as false (and NOT true)", () => {
      const env = validateEnv(minimalEnv({ COOKIE_SECURE: 'false' }));
      expect(env.COOKIE_SECURE).toBe(false);
    });

    it("treats 'true' as true", () => {
      const env = validateEnv(minimalEnv({ COOKIE_SECURE: 'true' }));
      expect(env.COOKIE_SECURE).toBe(true);
    });

    it('uses the boolean default when the variable is absent', () => {
      const env = validateEnv(minimalEnv());
      expect(env.COOKIE_SECURE).toBe(false);
      expect(env.MAIL_ENABLED).toBe(false);
      expect(env.SWAGGER_ENABLED).toBe(false);
    });

    it('rejects an unrecognised boolean value', () => {
      expect(() => validateEnv(minimalEnv({ COOKIE_SECURE: 'yes' }))).toThrow(/COOKIE_SECURE/);
    });
  });

  describe('numeric coercion', () => {
    it('converts a string to a number', () => {
      const env = validateEnv(minimalEnv({ PORT: '8081' }));
      expect(env.PORT).toBe(8081);
    });

    it('rejects an out-of-range port', () => {
      expect(() => validateEnv(minimalEnv({ PORT: '70000' }))).toThrow(/PORT/);
    });
  });

  describe('required fields', () => {
    it.each([
      'DATABASE_URL',
      'REDIS_PASSWORD',
      'JWT_SECRET',
      'FRONTEND_URL',
      'TOTP_ENCRYPTION_KEY',
      'MINIO_ROOT_USER',
      'MINIO_ROOT_PASSWORD',
    ])('refuses to start if %s is missing', (key) => {
      const env = minimalEnv();
      delete env[key];
      expect(() => validateEnv(env)).toThrow(new RegExp(key));
    });

    it('rejects a JWT_SECRET that is too short (< 32 chars)', () => {
      expect(() => validateEnv(minimalEnv({ JWT_SECRET: 'short' }))).toThrow(/JWT_SECRET/);
    });

    it('rejects a non-hexadecimal TOTP_ENCRYPTION_KEY', () => {
      expect(() => validateEnv(minimalEnv({ TOTP_ENCRYPTION_KEY: 'z'.repeat(64) }))).toThrow(
        /TOTP_ENCRYPTION_KEY/,
      );
    });

    it('rejects a TOTP_ENCRYPTION_KEY of wrong length', () => {
      expect(() => validateEnv(minimalEnv({ TOTP_ENCRYPTION_KEY: 'a'.repeat(32) }))).toThrow(
        /TOTP_ENCRYPTION_KEY/,
      );
    });
  });

  describe('DATABASE_URL scheme', () => {
    it('accepts postgres:// and postgresql://', () => {
      expect(() => validateEnv(minimalEnv({ DATABASE_URL: 'postgres://h/db' }))).not.toThrow();
      expect(() => validateEnv(minimalEnv({ DATABASE_URL: 'postgresql://h/db' }))).not.toThrow();
    });

    it('rejects a different scheme', () => {
      expect(() => validateEnv(minimalEnv({ DATABASE_URL: 'mysql://h/db' }))).toThrow(
        /DATABASE_URL/,
      );
    });
  });

  describe('conditional MAIL_ENABLED → SMTP_HOST', () => {
    it('requires SMTP_HOST when MAIL_ENABLED=true', () => {
      expect(() => validateEnv(minimalEnv({ MAIL_ENABLED: 'true' }))).toThrow(/SMTP_HOST/);
    });

    it('accepts MAIL_ENABLED=true with a SMTP_HOST', () => {
      const env = validateEnv(minimalEnv({ MAIL_ENABLED: 'true', SMTP_HOST: 'smtp.example.com' }));
      expect(env.MAIL_ENABLED).toBe(true);
      expect(env.SMTP_HOST).toBe('smtp.example.com');
    });

    it('does not require SMTP_HOST when MAIL_ENABLED=false', () => {
      expect(() => validateEnv(minimalEnv())).not.toThrow();
    });
  });

  describe('optional URL accepting an empty string', () => {
    it('accepts an empty string for SENTRY_DSN', () => {
      const env = validateEnv(minimalEnv({ SENTRY_DSN: '' }));
      expect(env.SENTRY_DSN).toBe('');
    });

    it('accepts a valid URL for SENTRY_DSN', () => {
      const env = validateEnv(minimalEnv({ SENTRY_DSN: 'https://key@glitchtip.example.com/1' }));
      expect(env.SENTRY_DSN).toBe('https://key@glitchtip.example.com/1');
    });
  });

  describe('z.looseObject — out-of-schema variables', () => {
    it('lets unknown variables through (otherwise ConfigService loses them)', () => {
      const env = validateEnv(minimalEnv({ SOME_UNRELATED_VAR: 'keep-me' }));
      expect(env.SOME_UNRELATED_VAR).toBe('keep-me');
    });
  });

  it('reports all errors at once (equivalent to abortEarly:false)', () => {
    const env = minimalEnv();
    delete env.DATABASE_URL;
    delete env.REDIS_PASSWORD;
    expect(() => validateEnv(env)).toThrow(/DATABASE_URL/);
    expect(() => validateEnv(env)).toThrow(/REDIS_PASSWORD/);
  });
});
