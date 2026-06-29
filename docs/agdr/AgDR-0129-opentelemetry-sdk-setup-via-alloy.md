---
id: AgDR-0129
timestamp: 2026-05-07T04:00:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: Apache-2.0
license_osi: true
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/backend/apps/api/src/observability/otel.module.ts
    sha256: 825c31cc580baf2b00ab04338ec16888374083a1854932266bef46e9ec029bf3
  - subject: code
    mechanism: script
    invocation: automated
    script: scripts/fitness/run-opentelemetry-sdk-setup-via-alloy.sh
---

# OpenTelemetry SDK setup with cherry-picked instrumentations, Alloy routing, parent-based 100% sampling, traceparent propagation

> In the context of a Grafana (Prometheus/Loki/Tempo) observability stack, I decided an OTel SDK with cherry-picked instrumentations exporting OTLP to Tempo — directly at small scale, via a Grafana Alloy collector at scale — to achieve unified ingestion, accepting Alloy's younger ecosystem vs upstream OTel Collector.

## Options Considered

### Backend instrumentation strategy

| Option | Pros | Cons |
|--------|------|------|
| **Cherry-pick 5-6 instrumentations** (`http`, `express`, `pino`, `pg`, `ioredis`, `@prisma/instrumentation`) | Minimal bundle; fast cold start; only what we actually use; AI agent reasons about explicit registrations | Manual maintenance when adding new lib (acceptable trade-off) |
| `@opentelemetry/auto-instrumentations-node` bundle | Single dep, "all-in-one" | Pulls 35+ instrumentations (aws-sdk, mongodb, kafkajs, mysql, cassandra, memcached) we don't use; cold-start regression (#1287, #2071); noise; bigger bundle |

### Prisma instrumentation

| Option | Status | Verdict |
|--------|--------|---------|
| **`@prisma/instrumentation`** + `previewFeatures = ["tracing"]` in schema.prisma | Prisma-maintained, stable since 4.2 | **Adopt** — Prisma ships its own; OTel-contrib does NOT have `instrumentation-prisma` |
| `@opentelemetry/instrumentation-prisma` | Does NOT exist | N/A |

### Exporter (OTLP HTTP vs gRPC)

| Option | Pros | Cons |
|--------|------|------|
| **OTLP HTTP** (`@opentelemetry/exporter-trace-otlp-http`) | Simpler; no protobuf-grpc deps; curl-debuggable; works through any proxy; Grafana recommends for Cloud | ~sub-ms latency vs gRPC (irrelevant at our scale) |
| OTLP gRPC | Better perf, binary protocol | Requires HTTP/2; protobuf-grpc deps; harder debug; Caddy gRPC support requires explicit config |

### Routing (App → Tempo direct vs through Alloy)

| Option | Pros | Cons |
|--------|------|------|
| **App → Alloy → Tempo** (reuse AgDR-0125 deployment) | Buffer/retry/batch (Tempo restart safe); future tail_sampling without app code change; single egress for Caddy network policy; swap Tempo without touching apps; ZERO new service | 1 hop additional (~sub-ms latency) |
| App → direct to Tempo | 1 hop less | No buffer (Tempo restart drops in-flight spans); no retry; tightly coupled app↔backend; no future sampling without redeploy |
| App → standalone OTel Collector → Tempo | Standard CNCF pattern | Duplicate Alloy deployment (we already run Alloy for Loki); operational overhead |

### Sampling strategy

| Option | Pros | Cons |
|--------|------|------|
| **`ParentBasedSampler(AlwaysOn)` 100% at v1** | Captures all traces; simple; trivially affordable at B2B SaaS traffic <1M spans/day; trip wire to Alloy tail_sampling when needed | Tempo storage growth at scale (mitigated by trip wire) |
| Static probability 10% | Reduces volume | Misses rare error patterns (Honeycomb/Grafana anti-pattern); arbitrary number |
| Tail-based sampling at v1 | Smart sampling (errors 100%, success 10%) | Requires Alloy `tail_sampling` config + stateful processing — premature complexity for B2B SaaS; defer until traffic justifies |

### Init pattern

| Option | Pros | Cons |
|--------|------|------|
| **`node --import./instrumentation.mjs`** (ESM) | NestJS 11 + TS 5 ESM mainstream 2026; works correctly | Requires Node 20.6+ (we use Node LTS per AgDR-0009) |
| `node --require./instrumentation.js` (CJS) | Older pattern | Works only CJS; mismatch with ESM = silent missing trace_id (#4933); fragile |

### Frontend OpenTelemetry

| Option | Pros | Cons |
|--------|------|------|
| **Grafana Faro Web SDK** (chosen — production-grade B2B SaaS RUM) | Native Grafana stack alignment (already AgDR-0125 Loki + 0038 Tempo + 0034 Prometheus); Real-User Monitoring + Web Vitals + frontend traces + session correlation; ships traceparent header propagation natively; Apache 2.0 OSS; complements GlitchTip (errors) with full RUM | ~30-50 KB bundle increase; 1 additional Grafana stack component (Faro Collector via Alloy) |
| `@opentelemetry/sdk-trace-web` directly | Pure OTel standard | Less integrated than Faro for Grafana stack; requires manual Web Vitals integration; thinner adoption than Faro 2026 |
| GlitchTip + traceparent only (prior verdict) | Minimal | **Loses RUM/Web Vitals/frontend traces** — production-grade B2B SaaS observability standard; GlitchTip covers errors only, not performance; rejected for production-grade framing |

## Decision

Chosen: **Cherry-picked OpenTelemetry instrumentations + `@prisma/instrumentation` + OTLP HTTP exporter through Alloy + `ParentBasedSampler(AlwaysOn)` 100% sampling + `--import` ESM init + traceparent propagation + frontend OTel deferred**, because:

1. **Choose Boring Technology framework rigorously applied** — OpenTelemetry is CNCF Graduated 2024 vendor-neutral standard, replacing proprietary SDKs (Datadog/NewRelic/Sentry/X-Ray); within-OTel-ecosystem boring; Alloy reuse stays within Grafana stack ecosystem.
2. **Glyph 2024 within-ecosystem boring** — Alloy already deployed via AgDR-0125 for Loki; extending with `otelcol.receiver.otlp` + `otelcol.processor.batch` + `otelcol.exporter.otlphttp` to Tempo = ~15 lines HCL, ZERO new service.
3. **Mandatory implementation properties**: override "auto-instrumentations bundle + 100% direct-to-Tempo + CJS init":
 - Cherry-pick instrumentations (avoid 35+ unused, cold-start regression #1287, #2071)
 - `@prisma/instrumentation` mandatory (Prisma ships its own, OTel-contrib doesn't have one)
 - Collector topology is **scale-conditional**: small / single-server / low-volume (< ~1M spans/day, e.g. 0-user) consumers MAY export OTLP **directly to Tempo** (the OTel SDK’s own documented direct topology — the collector is optional); route through **Grafana Alloy** when volume / ops justify it (buffer-retry across Tempo restarts, `tail_sampling` without app code, single egress) — a trip-wire, not a v1 mandate
 - `--import` ESM init (NestJS 11 + TS 5 mainstream 2026; CJS mismatch = silent missing trace_id)
 - 100% sampling at v1 (defer tail_sampling to Alloy when needed)
4. **Frontend OTel adopted via Grafana Faro Web SDK** — production-grade B2B SaaS RUM standard (Real-User Monitoring + Web Vitals + frontend traces + session correlation); Grafana stack alignment (AgDR-0125/0038/0034); Apache 2.0 OSS; complements GlitchTip (errors only) with full RUM. Faro Web SDK ships traceparent propagation natively for end-to-end correlation backend↔frontend.
5. **Sentry/GlitchTip vs OTel split** — backend pure OTel, frontend GlitchTip + traceparent bridge.
6. **AgDR-0128 alignment** — `@opentelemetry/instrumentation-pino` already mandated; this AgDR completes the SDK setup.
7. **Eliminations**: auto-instrumentations bundle (cold-start regression, noise); standalone OTel Collector when Alloy is already deployed (duplicate); 10% static sampling (misses rare errors); CJS init (NestJS 11 ESM); browser SDK at v1 (thin adoption + GlitchTip doublon).
8. **Zero McKinley innovation token spent**.
9. **Trade-offs accepted**: cherry-pick maintenance when adding lib (~1 line per addition); ~sub-ms Alloy hop latency (irrelevant); deferred tail_sampling complexity (intentional defer).

## Consequences

### Dependencies (every paved-road backend project)

```jsonc
// dependencies
{
 "@opentelemetry/api": "^1",
 "@opentelemetry/sdk-node": "^0.5x",
 "@opentelemetry/exporter-trace-otlp-http": "^0.5x",
 "@opentelemetry/instrumentation-http": "^0.5x",
 "@opentelemetry/instrumentation-express": "^0.5x",
 "@opentelemetry/instrumentation-pino": "^0.5x", // already in AgDR-0128
 "@opentelemetry/instrumentation-pg": "^0.5x",
 "@opentelemetry/instrumentation-ioredis": "^0.5x", // for Valkey AgDR-0091
 "@prisma/instrumentation": "^7" // Prisma-maintained NOT OTel-contrib
}
```

### `instrumentation.mjs` (loaded via `node --import`)

```ts
// instrumentation.mjs
import { NodeSDK } from '@opentelemetry/sdk-node';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
import { Resource } from '@opentelemetry/resources';
import { SemanticResourceAttributes } from '@opentelemetry/semantic-conventions';
import { ParentBasedSampler, AlwaysOnSampler } from '@opentelemetry/sdk-trace-base';
import { HttpInstrumentation } from '@opentelemetry/instrumentation-http';
import { ExpressInstrumentation } from '@opentelemetry/instrumentation-express';
import { PinoInstrumentation } from '@opentelemetry/instrumentation-pino';
import { PgInstrumentation } from '@opentelemetry/instrumentation-pg';
import { IORedisInstrumentation } from '@opentelemetry/instrumentation-ioredis';
import { PrismaInstrumentation } from '@prisma/instrumentation';
import pkg from './package.json' with { type: 'json' };

const sdk = new NodeSDK({
 resource: new Resource({
 [SemanticResourceAttributes.SERVICE_NAME]: process.env.OTEL_SERVICE_NAME ?? 'api',
 [SemanticResourceAttributes.SERVICE_VERSION]: pkg.version,
 [SemanticResourceAttributes.DEPLOYMENT_ENVIRONMENT]: process.env.NODE_ENV ?? 'development',
 }),
 traceExporter: new OTLPTraceExporter({
 url: process.env.OTEL_EXPORTER_OTLP_ENDPOINT ?? 'http://alloy:4318/v1/traces', <!-- # agdr-skip-url-check -->
 }),
 sampler: new ParentBasedSampler({ root: new AlwaysOnSampler }),
 instrumentations: [
 new HttpInstrumentation(),
 new ExpressInstrumentation(),
 new PinoInstrumentation(),
 new PgInstrumentation(),
 new IORedisInstrumentation(),
 new PrismaInstrumentation(),
 ],
});

sdk.start();

process.on('SIGTERM', () => sdk.shutdown().finally(() => process.exit(0)));
```

### `package.json` script (init via `--import`)

```jsonc
{
 "scripts": {
 "start:prod": "node --import./instrumentation.mjs./dist/main.js"
 }
}
```

### `schema.prisma` (Prisma tracing preview)

```prisma
generator client {
 provider = "prisma-client-js"
 previewFeatures = ["tracing"]
}
```

### Alloy config extension (AgDR-0125 update)

```hcl
// /etc/alloy/config.alloy — add OTLP receiver + Tempo exporter
otelcol.receiver.otlp "default" {
 http {
 endpoint = "0.0.0.0:4318"
 }
 output {
 traces = [otelcol.processor.batch.default.input]
 }
}

otelcol.processor.batch "default" {
 output {
 traces = [otelcol.exporter.otlphttp.tempo.input]
 }
}

otelcol.exporter.otlphttp "tempo" {
 client {
 endpoint = "http://tempo:4318" <!-- # agdr-skip-url-check -->
 }
}
```

### Tenant_id as span attribute (NestJS interceptor)

```ts
// src/observability/tenant-span.interceptor.ts
import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { trace } from '@opentelemetry/api';

@Injectable()
export class TenantSpanInterceptor implements NestInterceptor {
 intercept(context: ExecutionContext, next: CallHandler) {
 const req = context.switchToHttp().getRequest();
 const tenantId = req.user?.tenantId;
 if (tenantId) {
 trace.getActiveSpan()?.setAttribute('app.tenant_id', tenantId);
 }
 return next.handle();
 }
}
```

Registered globally in `AppModule` providers + `APP_INTERCEPTOR`.

### Frontend traceparent propagation (axios interceptor ~10 LoC)

```ts
// src/api/axios.ts
import axios from 'axios';
import { trace, propagation, context } from '@opentelemetry/api';
// NOTE: api package only — NOT full SDK (defers full browser OTel)

axios.interceptors.request.use((config) => {
 // If GlitchTip/Sentry attaches trace context, propagation reads it; otherwise no-op
 propagation.inject(context.active(), config.headers);
 return config;
});
```

GlitchTip Sentry-compatible SDK v8+ emits `sentry-trace` AND `traceparent` headers — backend OTel reads `traceparent` automatically.

### CORS configuration (Caddy must allow traceparent header)

```caddy
@api {
 path /api/*
}
handle @api {
 header Access-Control-Allow-Headers "Authorization, Content-Type, traceparent, tracestate, baggage"
 reverse_proxy backend:3000
}
```

### Trip wires for evolution

- **Tail-based sampling** at Alloy when traffic >50 RPS OR Tempo storage cost concern
- **Frontend OTel SDK** when GlitchTip insufficient for deep performance debug (e.g., user reports "page slow" without backend trace correlation)
- **OTLP gRPC** if HTTP throughput becomes bottleneck (unlikely at our scale)
- **Standalone OTel Collector** if Alloy abandons OTel features (low risk, Grafana-backed)

### Re-evaluation triggers

- OpenTelemetry 1.x stable spec changes break SDK compatibility
- CNCF deprecates OTel (no realistic risk)
- Alloy abandons OTel Collector compatibility (low risk)
- Prisma drops `tracing` preview feature (would require alternative DB instrumentation)

### Migration path if superseded

- App SDK swap: `@opentelemetry/sdk-node` → vendor SDK = full reinstrumentation = anti-pattern (don't do unless forced)
- Backend swap: change Alloy exporter target only (`otelcol.exporter.otlphttp.tempo` → `otelcol.exporter.X`) — app code unchanged
- Spec: OTLP is W3C standard, future-proof

### OLS reference

OLS uses `@opentelemetry/sdk-node ^0.216.0` + `auto-instrumentations-node ^0.74.0` + `exporter-trace-otlp-http`. Paved road **diverges from OLS auto-instrumentations bundle** to cherry-pick (avoid cold-start regression + noise) and **adds Alloy routing** (OLS may direct-to-Tempo currently).

## Baseline & Deviations

**Baseline:** [OpenTelemetry JS — Getting started + SDK Node docs](https://opentelemetry.io/docs/languages/js/getting-started/nodejs/) + [Prisma OpenTelemetry tracing docs](https://www.prisma.io/docs/orm/prisma-client/observability-and-logging/opentelemetry-tracing) + [Grafana Alloy — Collect OpenTelemetry data](https://grafana.com/docs/alloy/latest/collect/opentelemetry-data/) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260419062713/https://opentelemetry.io/docs/languages/js/getting-started/nodejs/
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Instrumentation packaging | OTel Getting Started prescribes `@opentelemetry/auto-instrumentations-node` meta-package | Cherry-pick six packages (`http`, `express`, `pino`, `pg`, `ioredis`, plus `@prisma/instrumentation`) | Meta-package pulls 35+ instrumentations for libraries we don't use (aws-sdk, mongodb, kafkajs, mysql, cassandra, memcached) — measurable cold-start regression (open-telemetry/opentelemetry-js-contrib#1287, #2071) |
| Init mechanism | Vendor docs show `node --require./instrumentation.js` (CJS) examples as a first-class option | `node --import./instrumentation.mjs` (ESM) mandatory | NestJS 11 + TS 5 + ESM mainstream in 2026; CJS/ESM mismatch causes silent missing `trace_id` (opentelemetry-js#4933); requires Node ≥20.6 per AgDR-0009 |
| Export topology | Vendor examples export OTLP directly from app SDK to backend (Tempo/Jaeger/etc.) | Export to Alloy (`otelcol.receiver.otlp` on `:4318`) then to Tempo | Alloy adds batch/retry/buffer (Tempo restart drops in-flight spans without it); enables future `tail_sampling` without app code change; single egress for Caddy network policy; reuses AgDR-0125 deployment, zero new service |
| Sampling | OTel docs document multiple sampling strategies neutrally; `ParentBasedSampler(AlwaysOn)` and probability samplers are equally valid | `ParentBasedSampler(AlwaysOn)` 100% at v1; tail-sampling deferred to Alloy when traffic justifies | Honeycomb/Grafana docs flag static-probability head sampling as anti-pattern (misses rare error patterns); 100% is trivially affordable at B2B SaaS traffic <1M spans/day; defer tail sampling until needed (McKinley discipline) |
| Prisma instrumentation | OTel JS contrib registry has no `instrumentation-prisma` package | `@prisma/instrumentation` (Prisma-maintained) + `previewFeatures = ["tracing"]` in `schema.prisma` | Aligned with Prisma's documented OpenTelemetry tracing baseline (prisma/prisma#16500); not a deviation from OTel, but a divergence from the "OTel-contrib covers everything" assumption |
| Exporter protocol | Vendor docs treat OTLP/HTTP and OTLP/gRPC as equally valid | OTLP/HTTP (`@opentelemetry/exporter-trace-otlp-http`) | Simpler (no protobuf-grpc deps), curl-debuggable, works through any proxy, Grafana recommends OTLP/HTTP for Cloud; gRPC perf edge irrelevant at our scale |

## Artifacts

- This AgDR
- OpenTelemetry official: <https://opentelemetry.io>
- @opentelemetry/sdk-node: <https://www.npmjs.com/package/@opentelemetry/sdk-node>
- @opentelemetry/exporter-trace-otlp-http: <https://www.npmjs.com/package/@opentelemetry/exporter-trace-otlp-http>
- @opentelemetry/instrumentation-pino (AgDR-0128): <https://www.npmjs.com/package/@opentelemetry/instrumentation-pino>
- @opentelemetry/instrumentation-nestjs-core: <https://www.npmjs.com/package/@opentelemetry/instrumentation-nestjs-core>
- @prisma/instrumentation: <https://www.npmjs.com/package/@prisma/instrumentation>
- Prisma OpenTelemetry tracing docs (preview feature): <https://www.prisma.io/docs/orm/prisma-client/observability-and-logging/opentelemetry-tracing>
- prisma/prisma#16500 (Prisma instrumentation registration): <https://github.com/prisma/prisma/issues/16500>
- OTel-contrib auto-instrumentations cold-start regressions: <https://github.com/open-telemetry/opentelemetry-js-contrib/issues/1287>, <https://github.com/open-telemetry/opentelemetry-js-contrib/issues/2071>
- OTel ESM init issue (#4933): <https://github.com/open-telemetry/opentelemetry-js/issues/4933>
- Grafana Alloy — Collect OpenTelemetry data: <https://grafana.com/docs/alloy/latest/collect/opentelemetry-data/>
- Grafana Alloy `otelcol.processor.tail_sampling`: <https://grafana.com/docs/alloy/latest/reference/components/otelcol/otelcol.processor.tail_sampling/>
- OpenTelemetry Semantic Conventions: <https://opentelemetry.io/docs/specs/semconv/>
- OTLP specification: <https://opentelemetry.io/docs/specs/otlp/>
- W3C Trace Context: <https://www.w3.org/TR/trace-context/>
- Sentry OpenTelemetry support (developer docs): <https://develop.sentry.dev/sdk/telemetry/traces/opentelemetry/>
- SigNoz NestJS OpenTelemetry guide 2026: <https://signoz.io/blog/opentelemetry-nestjs/>
- Choose Boring Technology (McKinley 2015): <https://mcfunley.com/choose-boring-technology>
- Glyph 2024 — Against Innovation Tokens: <https://blog.glyph.im/2024/07/against-innovation-tokens.html>
- Related: [AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md) (AI agent SARIF correlation across signals via trace_id), [AgDR-0009](AgDR-0009-nodejs-lts-as-canonical-runtime.md) (Node 20.6+ for --import flag), [AgDR-0064](AgDR-0064-nestjs-with-express-adapter-as-backend-framework.md) (NestJS + Express instrumentation), [AgDR-0084](AgDR-0084-prisma-as-the-orm.md) (Prisma 7 + tracing preview), [AgDR-0103](AgDR-0103-caddy-as-the-edge-reverse-proxy.md) (Caddy CORS for traceparent header), [AgDR-0123](AgDR-0123-prometheus-as-metrics-collector.md) (Prometheus exemplars from OTel trace_id), [AgDR-0124](AgDR-0124-grafana-as-dashboards-and-alerting.md) (Grafana derived fields trace_id → Tempo), [AgDR-0125](AgDR-0125-loki-as-logs-aggregator.md) (Alloy reuse for OTel Collector), [AgDR-0126](AgDR-0126-glitchtip-as-error-tracking.md) (GlitchTip frontend Sentry-compatible + traceparent bridge), [AgDR-0127](AgDR-0127-tempo-as-tracing-backend.md) (Tempo backend), [AgDR-0091](AgDR-0091-valkey-as-in-memory-store.md) (Valkey via ioredis instrumentation), [AgDR-0128](AgDR-0128-pino-as-logging-stack.md) (Pino instrumentation + AsyncLocalStorage trace_id injection)
- OLS reference: OLS line 173 — OLS uses `@opentelemetry/sdk-node ^0.216.0` + `auto-instrumentations-node ^0.74.0` + `exporter-trace-otlp-http`. Paved road diverges (cherry-pick + Alloy routing) for cold-start perf + future tail_sampling.
