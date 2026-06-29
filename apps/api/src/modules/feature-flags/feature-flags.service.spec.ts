import { type ConfigService } from '@nestjs/config';
import { initialize } from 'unleash-client';

import { FeatureFlagsService } from './feature-flags.service';

jest.mock('unleash-client');

const mockedInitialize = initialize as jest.MockedFunction<typeof initialize>;

function makeService(env: Record<string, string | undefined>): FeatureFlagsService {
  const config = {
    get: (key: string) => env[key],
  } as unknown as ConfigService;
  return new FeatureFlagsService(config);
}

describe('FeatureFlagsService', () => {
  let mockClient: {
    isEnabled: jest.Mock;
    getVariant: jest.Mock;
    on: jest.Mock;
    destroy: jest.Mock;
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockClient = {
      isEnabled: jest.fn(),
      getVariant: jest.fn(),
      on: jest.fn(),
      destroy: jest.fn(),
    };
    mockedInitialize.mockReturnValue(mockClient);
  });

  describe('when Unleash is not configured (NoOp)', () => {
    it('does not initialize a client', () => {
      const svc = makeService({});
      svc.onModuleInit();
      expect(mockedInitialize).not.toHaveBeenCalled();
    });

    it('bool() returns the caller-supplied default', () => {
      const svc = makeService({});
      svc.onModuleInit();
      expect(svc.bool('any.flag', true)).toBe(true);
      expect(svc.bool('any.flag', false)).toBe(false);
    });

    it('variant() returns a disabled variant', () => {
      const svc = makeService({});
      svc.onModuleInit();
      expect(svc.variant('any.flag')).toEqual({
        name: 'disabled',
        enabled: false,
        feature_enabled: false,
      });
    });

    it('onModuleDestroy() is a no-op when no client was created', () => {
      const svc = makeService({});
      svc.onModuleInit();
      expect(() => svc.onModuleDestroy()).not.toThrow();
      expect(mockClient.destroy).not.toHaveBeenCalled();
    });
  });

  describe('when Unleash is configured', () => {
    const env = {
      // Internal-network Unleash URL (not TLS); a fixture string for the mock,
      // no real connection is made.
      // eslint-disable-next-line sonarjs/no-clear-text-protocols -- test fixture, internal-network URL
      UNLEASH_URL: 'http://ols-unleash:4242/api',
      UNLEASH_API_TOKEN: 'default:development.token',
      OTEL_SERVICE_NAME: 'ols-backend',
    };

    it('initializes the client with the auth header and app name', () => {
      const svc = makeService(env);
      svc.onModuleInit();
      expect(mockedInitialize).toHaveBeenCalledWith(
        expect.objectContaining({
          url: env.UNLEASH_URL,
          appName: 'ols-backend',
          customHeaders: { Authorization: 'default:development.token' },
        }),
      );
      // An 'error' listener must be attached so the EventEmitter never crashes.
      expect(mockClient.on).toHaveBeenCalledWith('error', expect.any(Function));
    });

    it('bool() delegates to client.isEnabled with the default as fallback', () => {
      mockClient.isEnabled.mockReturnValue(true);
      const svc = makeService(env);
      svc.onModuleInit();
      const ctx = { userId: '42' };
      expect(svc.bool('new.ui', false, ctx)).toBe(true);
      expect(mockClient.isEnabled).toHaveBeenCalledWith('new.ui', ctx, false);
    });

    it('variant() delegates to client.getVariant', () => {
      const resolved = { name: 'B', enabled: true, feature_enabled: true };
      mockClient.getVariant.mockReturnValue(resolved);
      const svc = makeService(env);
      svc.onModuleInit();
      expect(svc.variant('experiment.flag')).toEqual(resolved);
      expect(mockClient.getVariant).toHaveBeenCalledWith(
        'experiment.flag',
        {},
        expect.objectContaining({ name: 'disabled' }),
      );
    });

    it('onModuleDestroy() destroys the client', () => {
      const svc = makeService(env);
      svc.onModuleInit();
      svc.onModuleDestroy();
      expect(mockClient.destroy).toHaveBeenCalledTimes(1);
    });
  });
});
