import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { makeHistogramProvider } from '@willsoto/nestjs-prometheus';

import { HttpMetricsInterceptor } from './http-metrics.interceptor';

/**
 * HTTP request metrics (AgDR-0130 SRE SLOs / AgDR-0123 Prometheus histograms).
 * Registers the `http_request_duration_seconds` histogram and a global
 * interceptor that feeds it. `PrometheusModule` is registered globally in
 * `AppModule`, so the metric lands in the shared registry exposed at `/metrics`
 * (a direct Express route in main.ts that bypasses the global API prefix).
 * Providing `APP_INTERCEPTOR` here registers it app-wide.
 */
@Module({
  providers: [
    makeHistogramProvider({
      name: 'http_request_duration_seconds',
      help: 'Inbound HTTP request latency in seconds — SLI source for AgDR-0130 SLOs.',
      labelNames: ['method', 'route', 'status'],
      // Buckets straddle the AgDR-0130 tier targets (p95/p99 at 0.5s/1.5s/3s/5s).
      buckets: [0.025, 0.05, 0.1, 0.25, 0.5, 1, 1.5, 3, 5, 10],
    }),
    { provide: APP_INTERCEPTOR, useClass: HttpMetricsInterceptor },
  ],
})
export class MetricsModule {}
