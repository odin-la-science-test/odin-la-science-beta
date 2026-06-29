import { ConfigModule, ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';

import { validateEnv } from './env.validation';

// AgDR-0065 — validates the boot WIRING (`ConfigModule.forRoot({ validate })`), not
// just the isolated `validateEnv` function. Covers what unit tests miss: that ConfigModule
// does call `validate`, that `ConfigService` exposes COERCED values (number/boolean, not
// the raw string) and that it lets out-of-schema variables through — the raison d'être of
// `z.looseObject` (a `strictObject` would remove them and `ConfigService.get` would lose them).

const REQUIRED_ENV: Record<string, string> = {
  DATABASE_URL: 'postgresql://user:pass@localhost:5432/ols',
  REDIS_PASSWORD: 'redis-secret',
  JWT_SECRET: 'x'.repeat(32),
  FRONTEND_URL: 'http://localhost:3000',
  TOTP_ENCRYPTION_KEY: 'a'.repeat(64),
  MINIO_ROOT_USER: 'minio-access',
  MINIO_ROOT_PASSWORD: 'minio-secret',
};

async function bootConfigService(): Promise<ConfigService> {
  const moduleRef = await Test.createTestingModule({
    imports: [
      ConfigModule.forRoot({
        ignoreEnvFile: true, // use process.env only (deterministic)
        validate: validateEnv,
      }),
    ],
  }).compile();
  return moduleRef.get(ConfigService);
}

describe('ConfigModule + validateEnv (boot wiring)', () => {
  const snapshot = { ...process.env };

  beforeEach(() => {
    for (const key of Object.keys(process.env)) {
      if (!(key in snapshot)) delete process.env[key];
    }
    Object.assign(process.env, snapshot, REQUIRED_ENV);
  });

  afterAll(() => {
    for (const key of Object.keys(process.env)) {
      if (!(key in snapshot)) delete process.env[key];
    }
    Object.assign(process.env, snapshot);
  });

  it('boots and exposes coerced values via ConfigService', async () => {
    process.env.PORT = '8081';
    process.env.COOKIE_SECURE = 'false';

    const config = await bootConfigService();

    // Coercion applied: PORT is a number, not the string '8081'.
    expect(config.get<number>('PORT')).toBe(8081);
    // z.coerce.boolean trap: 'false' must produce false (not true).
    expect(config.get<boolean>('COOKIE_SECURE')).toBe(false);
    expect(config.get<boolean>('MAIL_ENABLED')).toBe(false);
  });

  it('lets out-of-schema variables through (z.looseObject)', async () => {
    process.env.SOME_UNRELATED_VAR = 'keep-me';

    const config = await bootConfigService();

    expect(config.get<string>('SOME_UNRELATED_VAR')).toBe('keep-me');
  });

  it('refuses to boot if a required variable is invalid', async () => {
    process.env.DATABASE_URL = 'mysql://nope/db';

    await expect(bootConfigService()).rejects.toThrow(/DATABASE_URL/);
  });
});
