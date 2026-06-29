import type { CallHandler, ExecutionContext } from '@nestjs/common';
import { lastValueFrom, of } from 'rxjs';

import { CacheControlInterceptor } from './cache-control.interceptor';

function makeContext(
  method: string,
  store: Record<string, string> = {},
  type: 'http' | 'rpc' = 'http',
): ExecutionContext {
  const res = {
    getHeader: (name: string) => store[name.toLowerCase()],
    setHeader: (name: string, value: string) => {
      store[name.toLowerCase()] = value;
    },
  };
  return {
    getType: () => type,
    switchToHttp: () => ({
      getRequest: () => ({ method }),
      getResponse: () => res,
    }),
  } as unknown as ExecutionContext;
}

const next: CallHandler = { handle: () => of('ok') };

describe('CacheControlInterceptor', () => {
  it('sets Cache-Control: no-store on GET responses', async () => {
    const store: Record<string, string> = {};
    const result = await lastValueFrom(
      new CacheControlInterceptor().intercept(makeContext('GET', store), next),
    );
    expect(result).toBe('ok');
    expect(store['cache-control']).toBe('no-store');
  });

  it('does not set Cache-Control on non-GET methods', async () => {
    const store: Record<string, string> = {};
    await lastValueFrom(new CacheControlInterceptor().intercept(makeContext('POST', store), next));
    expect(store['cache-control']).toBeUndefined();
  });

  it('does not overwrite a Cache-Control header already set by the handler', async () => {
    const store: Record<string, string> = {
      'cache-control': 'private, max-age=300',
    };
    await lastValueFrom(new CacheControlInterceptor().intercept(makeContext('GET', store), next));
    expect(store['cache-control']).toBe('private, max-age=300');
  });

  it('is a no-op for non-http execution contexts', async () => {
    const store: Record<string, string> = {};
    await lastValueFrom(
      new CacheControlInterceptor().intercept(makeContext('GET', store, 'rpc'), next),
    );
    expect(store['cache-control']).toBeUndefined();
  });
});
