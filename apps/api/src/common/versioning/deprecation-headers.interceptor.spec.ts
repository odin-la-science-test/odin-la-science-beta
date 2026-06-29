import type { CallHandler, ExecutionContext } from '@nestjs/common';
import { lastValueFrom, of } from 'rxjs';

import { DEPRECATED_VERSIONS, type VersionDeprecation } from './deprecated-versions';
import { DeprecationHeadersInterceptor } from './deprecation-headers.interceptor';

function makeContext(
  url: string,
  store: Record<string, string> = {},
  type: 'http' | 'rpc' = 'http',
): ExecutionContext {
  const res = {
    setHeader: (name: string, value: string) => {
      store[name.toLowerCase()] = value;
    },
  };
  return {
    getType: () => type,
    switchToHttp: () => ({
      getRequest: () => ({ originalUrl: url }),
      getResponse: () => res,
    }),
  } as unknown as ExecutionContext;
}

const next: CallHandler = { handle: () => of('ok') };

// Mutable handle to the production (empty) registry so a test can register a
// deprecated version, then clean up — production data stays empty (v1 current).
const registry = DEPRECATED_VERSIONS as Map<string, VersionDeprecation>;

describe('DeprecationHeadersInterceptor', () => {
  const entry: VersionDeprecation = {
    deprecatedSince: new Date('2027-01-01T00:00:00Z'),
    sunset: new Date('2029-01-01T00:00:00Z'),
    deprecationDocsUrl: 'https://docs.ols.example/api/v1/migrate-to-v2',
    sunsetDocsUrl: 'https://docs.ols.example/api/v1/sunset-notice',
  };

  afterEach(() => registry.delete('1'));

  it('is a no-op when the request version is not deprecated', async () => {
    const store: Record<string, string> = {};
    const result = await lastValueFrom(
      new DeprecationHeadersInterceptor().intercept(makeContext('/api/v1/events', store), next),
    );
    expect(result).toBe('ok');
    expect(store).toEqual({});
  });

  it('emits RFC 9745 Deprecation + RFC 8594 Sunset + Link for a deprecated version', async () => {
    registry.set('1', entry);
    const store: Record<string, string> = {};
    await lastValueFrom(
      new DeprecationHeadersInterceptor().intercept(
        makeContext('/api/v1/events?page=0', store),
        next,
      ),
    );
    expect(store.deprecation).toBe(`@${Math.floor(entry.deprecatedSince.getTime() / 1000)}`);
    expect(store.sunset).toBe(entry.sunset.toUTCString());
    expect(store.link).toBe(
      '<https://docs.ols.example/api/v1/migrate-to-v2>; rel="deprecation", ' +
        '<https://docs.ols.example/api/v1/sunset-notice>; rel="sunset"',
    );
  });

  it('omits the sunset Link when no sunsetDocsUrl is configured', async () => {
    registry.set('1', { ...entry, sunsetDocsUrl: undefined });
    const store: Record<string, string> = {};
    await lastValueFrom(
      new DeprecationHeadersInterceptor().intercept(makeContext('/api/v1/events', store), next),
    );
    expect(store.link).toBe('<https://docs.ols.example/api/v1/migrate-to-v2>; rel="deprecation"');
  });

  it('only tags the matching version, not other versions', async () => {
    registry.set('1', entry);
    const store: Record<string, string> = {};
    await lastValueFrom(
      new DeprecationHeadersInterceptor().intercept(makeContext('/api/v2/events', store), next),
    );
    expect(store).toEqual({});
  });

  it('is a no-op for non-http execution contexts', async () => {
    registry.set('1', entry);
    const store: Record<string, string> = {};
    await lastValueFrom(
      new DeprecationHeadersInterceptor().intercept(
        makeContext('/api/v1/events', store, 'rpc'),
        next,
      ),
    );
    expect(store).toEqual({});
  });
});
