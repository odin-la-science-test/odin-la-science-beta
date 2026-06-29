import type { CallHandler, ExecutionContext } from '@nestjs/common';
import type { Histogram } from 'prom-client';
import { lastValueFrom, of } from 'rxjs';

import { HttpMetricsInterceptor } from './http-metrics.interceptor';

type FinishCb = () => void;

function makeContext(req: unknown, res: unknown, type: 'http' | 'rpc' = 'http'): ExecutionContext {
  return {
    getType: () => type,
    switchToHttp: () => ({ getRequest: () => req, getResponse: () => res }),
  } as unknown as ExecutionContext;
}

const next: CallHandler = { handle: () => of('ok') };

describe('HttpMetricsInterceptor', () => {
  it('records duration with method/route/status on response finish', async () => {
    const endTimer = jest.fn();
    const startTimer = jest.fn().mockReturnValue(endTimer);
    const histogram = { startTimer } as unknown as Histogram<string>;
    const interceptor = new HttpMetricsInterceptor(histogram);

    const finish: FinishCb[] = [];
    const res = {
      statusCode: 201,
      once: (event: string, cb: FinishCb) => {
        if (event === 'finish') finish.push(cb);
      },
    };
    const req = { method: 'POST', route: { path: '/users/:id' } };

    const result = await lastValueFrom(interceptor.intercept(makeContext(req, res), next));
    expect(result).toBe('ok');
    expect(startTimer).toHaveBeenCalledWith({
      method: 'POST',
      route: '/users/:id',
    });
    expect(endTimer).not.toHaveBeenCalled(); // deferred until the finish event
    finish.forEach((cb) => cb());
    expect(endTimer).toHaveBeenCalledWith({ status: '201' });
  });

  it('falls back to route "unknown" for unmatched paths', async () => {
    const endTimer = jest.fn();
    const histogram = {
      startTimer: jest.fn().mockReturnValue(endTimer),
    } as unknown as Histogram<string>;
    const interceptor = new HttpMetricsInterceptor(histogram);

    const finish: FinishCb[] = [];
    const res = {
      statusCode: 404,
      once: (_e: string, cb: FinishCb) => finish.push(cb),
    };
    const req = { method: 'GET', route: undefined };

    await lastValueFrom(interceptor.intercept(makeContext(req, res), next));
    finish.forEach((cb) => cb());
    expect(endTimer).toHaveBeenCalledWith({ status: '404' });
  });

  it('skips non-http execution contexts', () => {
    const startTimer = jest.fn();
    const histogram = { startTimer } as unknown as Histogram<string>;
    const interceptor = new HttpMetricsInterceptor(histogram);

    interceptor.intercept(makeContext({}, {}, 'rpc'), next);
    expect(startTimer).not.toHaveBeenCalled();
  });
});
