---
id: AgDR-0122
timestamp: 2026-05-08T12:00:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/backend/apps/api/src/common/observability/observability.module.ts
    sha256: 9be8dae6a3adba3f29a21412a2594e42c62534e7042663cf91cd9772dac014a8
  - subject: code
    mechanism: script
    invocation: automated
    script: scripts/fitness/run-observability-cross-correlation-otel-semantic-conventions-w3c-trace-context.sh
---

# Observability cross-correlation — OpenTelemetry Semantic Conventions + W3C Trace Context as canonical attribute spec (umbrella)

> In the context of a paved-road observability stack needing cross-correlation across metrics/logs/traces, where OpenTelemetry Semantic Conventions + W3C Trace Context provide the standards for cross-correlation, I decided OTel SemConv + W3C Trace Context as the cross-correlation baseline, to achieve unified trace_id across services, accepting OTel SemConv version churn.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **OTel SemConv + W3C Trace Context** | Cross-vendor standard; W3C Recommendation; aligns with our LGTM stack; 0 tokens | Requires SDK config + redaction discipline |
| Datadog Universal Service Tagging | Comprehensive | Vendor-specific; we self-host |
| Elastic Common Schema (ECS) | Mature schema | Elastic-specific; ECS now aligning with OTel anyway |
| Bespoke dictionary | Custom fit | Re-invents OTel; cross-tool drift |
| `X-Request-ID` only | Simple | Non-standard; request-only not span-aware |

## Decision

Adopt **OpenTelemetry Semantic Conventions v1.x + W3C Trace Context** as the canonical cross-signal observability standard, **because** OTel SemConv is the cross-vendor industry standard for attribute naming across logs/metrics/traces (Datadog, New Relic, Honeycomb, AWS X-Ray, Azure Monitor all interoperate with it) and W3C Trace Context is the W3C Recommendation for `traceparent` propagation; alternatives are vendor-specific (Datadog UST), product-specific (Elastic ECS), bespoke (re-invents OTel), or non-standard request-only (`X-Request-ID`) — only OTel + W3C Trace Context lets our self-hosted LGTM stack (per AgDR-0123/0036/0038) interoperate with future tools without a migration. 0 tokens.

### 1. Canonical ID dictionary

| Attribute | Source | Surfaces |
|---|---|---|
| `service.name` | env (`api`, `web`, `worker`) | logs, metrics, traces, errors |
| `service.version` | semver (AgDR-0015) | all |
| `deployment.environment` | env (`production` etc.) | all |
| `trace.id` | W3C `traceparent` | all |
| `span.id` | OTel SDK | traces, logs |
| `user.id` | session (UUID) | logs, traces, audit, errors |
| `user.role` | CASL (AgDR-0135) | logs, audit |
| `tenant.id` | RLS context (AgDR-0135) | logs, traces, audit, analytics, errors |
| `correlation.id` | inbound `X-Correlation-ID` | logs (pass-through only) |
| `event.id` | analytics event UUID (AgDR-0149) | logs, analytics |
| `idempotency.key` | inbound header (AgDR-0078) | logs, traces |
| `error.type` | error code (AgDR-0079 U4) | logs, errors, metrics |
| `http.request.method` | HTTP | logs, traces, metrics |
| `http.response.status_code` | HTTP | logs, traces, metrics |
| `http.route` | NestJS route pattern | logs, traces, metrics |
| `db.system` | `postgresql` | traces |
| `db.statement` | sanitized SQL | traces (with redaction) |

### 2. W3C `traceparent` propagation

OTel HTTP auto-instrumentation handles inbound + outbound `traceparent` automatically. Verify in AgDR-0129 SDK config that:

```ts
// apps/api/src/observability/otel-sdk.ts (extends AgDR-0129)
import { W3CTraceContextPropagator } from '@opentelemetry/core';
import { propagation } from '@opentelemetry/api';

propagation.setGlobalPropagator(new W3CTraceContextPropagator);
```

### 3. Pino auto-injection (extends AgDR-0128)

```ts
// apps/api/src/observability/pino-otel.ts
import pino from 'pino';
import { trace, context } from '@opentelemetry/api';

export const logger = pino({
 mixin() {
 const span = trace.getActiveSpan();
 if (!span) return {};
 const ctx = span.spanContext();
 return {
 'trace.id': ctx.traceId,
 'span.id': ctx.spanId,
 };
 },
 redact: { /* per AgDR-0128 + add OTel-attribute paths */ },
});
```

### 4. Grafana derived fields (cross-link Loki ↔ Tempo ↔ GlitchTip)

```yaml
# deploy/grafana/datasources/loki.yaml (extends AgDR-0124)
datasources:
 - name: Loki
 type: loki
 jsonData:
 derivedFields:
 - name: trace_id
 matcherRegex: '"trace.id":"([^"]+)"'
 url: '$${__value.raw}'
 datasourceUid: tempo-uid
```

### 5. Audit + analytics include `trace.id` + `tenant.id`

```ts
// apps/api/src/audit/audit.service.ts (extends AgDR-0136)
async record(event: AuditEvent) {
 const span = trace.getActiveSpan();
 await this.prisma.auditLog.create({
 data: {
...event,
 traceId: span?.spanContext().traceId ?? null,
 tenantId: this.requestContext.tenantId,
 },
 });
}
```

### 6. Sensitive attribute redaction

OTel SDK span processor configured (per AgDR-0129) to redact attributes matching:
- `*.password*`, `*.token*`, `*.secret*`, `*.apikey*`
- `db.statement` values containing email patterns

### 7. Alerting tier policy (pulled up from AgDR-0128 split)

| Tier | Response | Channel | Examples |
|---|---|---|---|
| P1 | 5 min | PagerDuty / Opsgenie | API down, DB unavailable, error rate > 5% |
| P2 | 30 min | Slack #alerts | Latency p95 > SLO, queue depth high |
| P3 | 1 business day | Ticket | Disk usage > 80%, slow query candidate |

Documented in `deploy/prometheus/alerts.yaml`.

### 8. Trip wires

- **OTel SemConv breaking change v2.x**: when published, mechanical migration via OTel migration guide
- **GraphQL adoption**: OTel has GraphQL semantic conventions; reuse
- **Multi-region**: `cloud.region` resource attribute mandatory per region

## Consequences

### Cost

OTel + W3C Trace Context = **€0/mo** (open standards). Zero new vendor.

### Anti-patterns explicitly forbidden

- Using `tenantId` (camelCase) instead of `tenant.id` (OTel dot-naming)
- Bespoke trace IDs instead of W3C `traceparent`
- Logs without `trace.id` injection
- Errors / audit / analytics without `tenant.id` + `trace.id`
- `X-Request-ID` as primary correlation (non-standard)
- `db.statement` exported with raw PII (must redact)
- Vendor-specific tags (Datadog UST, Elastic ECS) on top of OTel

### Token budget

McKinley innovation tokens spent: **0**. OTel SemConv is the cross-vendor industry standard; W3C Trace Context is W3C Recommendation.

## Baseline & Deviations

**Baseline:** [OpenTelemetry Semantic Conventions v1.x](https://opentelemetry.io/docs/specs/semconv/) + [W3C Trace Context (Recommendation 2021)](https://www.w3.org/TR/trace-context/) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260510143310/https://opentelemetry.io/docs/specs/semconv/
**SourceTier:** vendor-docs
**Alignment:** Full

**Verified aspects:**
- **Attribute naming (OTel SemConv general):** `service.name`, `service.version`, `deployment.environment`, `user.id`, `user.role`, `tenant.id`, `error.type`, `event.id`, `idempotency.key` all use OTel dot-notation verbatim — no camelCase deviations.
- **HTTP semantic conventions:** `http.request.method`, `http.response.status_code`, `http.route` adopted as canonical request/response attribute names.
- **Database semantic conventions:** `db.system: postgresql`, `db.statement` (with redaction span processor) adopted.
- **Resource vs span attributes:** resource attributes (`service.name`, `service.version`, `deployment.environment`) set at SDK init; per-request attributes (`user.id`, `tenant.id`, `http.route`) attached per span via NestJS interceptor — matches OTel split.
- **W3C `traceparent` propagation:** `W3CTraceContextPropagator` configured globally; trace-id 32-hex / span-id 16-hex format consumed unchanged across NestJS HTTP boundaries and downstream `@nestjs/axios` / `fetch` calls.
- **`tracestate` header:** propagated as-is by OTel auto-instrumentation per W3C spec (vendor pass-through).
- **Log correlation:** Pino mixin injects `trace.id` + `span.id` into every log line per OTel logging conventions; Loki ↔ Tempo derived fields wired in Grafana datasource.

## Artifacts

- ID dictionary: section 1 of this AgDR
- OTel SDK config: `apps/api/src/observability/otel-sdk.ts` (extends AgDR-0129)
- Pino-OTel bridge: `apps/api/src/observability/pino-otel.ts`
- Grafana derived fields: `deploy/grafana/datasources/loki.yaml`
- Alerting tiers: `deploy/prometheus/alerts.yaml`
- Extends: AgDR-0123, 0036, 0038, 0056, 0057, 0074, 0080

External sources:

- [OpenTelemetry Semantic Conventions v1.x](https://opentelemetry.io/docs/specs/semconv/)
- [W3C Trace Context (Recommendation 2021)](https://www.w3.org/TR/trace-context/)
- [OTel HTTP semantic conventions](https://opentelemetry.io/docs/specs/semconv/http/)
- [OTel database semantic conventions](https://opentelemetry.io/docs/specs/semconv/database/)
- [Grafana derived fields documentation](https://grafana.com/docs/grafana/latest/datasources/loki/configure-loki-data-source/#derived-fields)
- [Pino + OpenTelemetry integration](https://github.com/pinojs/pino/blob/master/docs/help.md#opentelemetry)
