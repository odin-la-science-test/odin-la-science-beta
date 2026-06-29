import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
import { resourceFromAttributes } from '@opentelemetry/resources';
import { NodeSDK } from '@opentelemetry/sdk-node';
import { ATTR_SERVICE_NAME, ATTR_SERVICE_VERSION } from '@opentelemetry/semantic-conventions';
import { PrismaInstrumentation } from '@prisma/instrumentation';

const otlpEndpoint = process.env.OTEL_EXPORTER_OTLP_ENDPOINT;

const sdk = new NodeSDK({
  resource: resourceFromAttributes({
    [ATTR_SERVICE_NAME]: process.env.OTEL_SERVICE_NAME ?? 'ols-backend',
    [ATTR_SERVICE_VERSION]: process.env.npm_package_version ?? '0.0.0',
  }),
  ...(otlpEndpoint
    ? {
        traceExporter: new OTLPTraceExporter({
          url: `${otlpEndpoint}/v1/traces`,
        }),
      }
    : {}),
  instrumentations: [
    getNodeAutoInstrumentations({
      '@opentelemetry/instrumentation-fs': { enabled: false },
    }),
    // AgDR-0129 — Prisma query spans (auto-instrumentations-node does not cover
    // Prisma; tracing is GA in Prisma 7 so no preview feature is required).
    new PrismaInstrumentation(),
  ],
});

if (otlpEndpoint) {
  sdk.start();
  // AgDR-0129 — flush the BatchSpanProcessor on shutdown so the tail of each
  // deployment's traces is not dropped on SIGTERM. Do NOT process.exit() here:
  // main.ts owns the single shutdown sequence (readiness-flip → drain → app.close
  // → exit, AgDR-0070). Exiting from this handler would kill the process mid-drain,
  // before Caddy observes /health/ready 503 and stops routing — dropping in-flight
  // requests on every deploy (#767). This flush runs concurrently within the drain
  // window (sdk.shutdown() completes well under SHUTDOWN_DRAIN_MS).
  const shutdown = (): void => {
    sdk.shutdown().catch((err: unknown) => {
      console.error('OTel SDK shutdown failed', err);
    });
  };
  process.once('SIGTERM', shutdown);
  process.once('SIGINT', shutdown);
}
