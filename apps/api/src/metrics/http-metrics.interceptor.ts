import {
  type CallHandler,
  type ExecutionContext,
  Injectable,
  type NestInterceptor,
} from '@nestjs/common';
import { InjectMetric } from '@willsoto/nestjs-prometheus';
import type { Request, Response } from 'express';
import type { Histogram } from 'prom-client';
import type { Observable } from 'rxjs';

/**
 * Records inbound HTTP request latency into `http_request_duration_seconds`,
 * labelled by method, matched route pattern, and final status code. This is the
 * SLI source for the AgDR-0130 SRE SLOs (the prom-client default metrics only
 * cover the Node process, not request latency/error rate).
 *
 * - `route` uses the Express matched-route pattern (e.g. `/users/:id`), never
 *   the raw URL — this keeps label cardinality bounded by the number of routes.
 * - `status` is read on the response `finish` event so it reflects the value the
 *   global exception filter (AgDR-0079) ultimately wrote, not the in-flight one.
 */
@Injectable()
export class HttpMetricsInterceptor implements NestInterceptor {
  constructor(
    @InjectMetric('http_request_duration_seconds')
    private readonly histogram: Histogram<string>,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') return next.handle();

    const http = context.switchToHttp();
    const req = http.getRequest<Request>();
    const res = http.getResponse<Response>();

    const method = req.method;
    // Express types `req.route` as `any`; narrow it to read the matched pattern.
    const route = (req.route as { path?: string } | undefined)?.path ?? 'unknown';
    const endTimer = this.histogram.startTimer({ method, route });

    res.once('finish', () => {
      endTimer({ status: String(res.statusCode) });
    });

    return next.handle();
  }
}
