---
id: AgDR-0072
timestamp: 2026-05-07T21:00:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: MIT
license_osi: true
cost_model: free-self-host
boring_choice: boring
synthesis_kind: meta-policy
user_validated_date: 2026-05-07
user_validated_by: Gabriel
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/backend/apps/api/src/common/health/health.module.ts
    sha256: 34eaa1f50e4e444b6010a034b4e232a1e1a623453a7407bddb2379c0fe5dbcf9
---

# `@nestjs/terminus` as the health check stack with `/health/live` + `/health/ready` split

> In the context of a NestJS backend behind a load balancer needing health checks, where @nestjs/terminus with /health/live + /health/ready split is NestJS health-check pattern, I decided @nestjs/terminus with live/ready split as the health check stack, to achieve proper liveness vs readiness semantics, accepting terminus's dependency-check verbosity.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **`@nestjs/terminus` + `/health/live` + `/health/ready` split + caching + minimal response** | NestJS-org official; ~1.55M weekly DL (~8x alternative); Kubernetes-canonical live/ready split; 503-flip pattern enables AgDR-0070 graceful shutdown; custom Prisma indicator pattern; minimal response + verbose IP-restricted balances probes vs info disclosure | Custom Prisma indicator needed (PrismaHealthIndicator not built-in per issue #1510); Compose has only single healthcheck (uses /live, /ready served via Caddy) |
| Single `/health` endpoint (NestJS Terminus default recipe) | Simplest; matches NestJS tutorial | Loses 503-flip pattern for graceful shutdown; can't separate restart-decision (live) from traffic-decision (ready) |
| `/livez` + `/readyz` (Kubernetes API server convention) | K8s-canonical | K8s API server-internal naming; not endorsed for user apps; less common in NestJS shops |
| Custom HealthController without Terminus | Zero deps | Reinvents Terminus response shape; switching cost when monitoring tools expect Terminus format; lose ecosystem |
| `@godaddy/terminus` direct | Underlying graceful-shutdown library | Different lineage; `@nestjs/terminus` removed runtime dep since v7 |
| Include externals (Stripe/Mistral/Bedrock) in `/ready` | "Comprehensive" health | Cascading failure anti-pattern per Google SRE Book ch. 22; user-facing outage from non-critical external |
| OVH Secret Manager in `/health/ready` | Verifies secrets manager continuously | Bootstrap-checked at startup is sufficient; runtime check adds latency without value (cached secrets keep serving) |
| BullMQ worker indicator on API `/ready` | Single endpoint surface | Workers run separate Compose service with own healthcheck; coupling API readiness to worker availability is wrong layering |
| Memory + Disk indicators v1 | "Defense in depth" | OVH container limits + kernel OOM handle memory; disk-on-container = noise; trip wire if real incident class |
| Auth on health endpoints | Prevents info leak | Probes need no-auth path; minimal response + IP-restricted verbose is the boring middle ground |

## Decision

Adopt the following health check stack (paved road v1) **because** `@nestjs/terminus` is the NestJS-org official module with overwhelming adoption and zero contested alternatives, the live/ready split is Kubernetes-canonical and required for AgDR-0070 graceful shutdown 503-flip pattern, and the cascading-failure exclusion of externals + indicator caching + minimal response are sourceable production-grade defaults:

1. **Tool**: `@nestjs/terminus` v11.x
2. **`/health/live`** — process up only, always 200 `{ status: 'ok' }`. NO indicator checks. Used by Compose `healthcheck:` for restart policy + `depends_on: service_healthy` semantics.
3. **`/health/ready`** — process + Postgres + Valkey indicators. Returns 200 healthy / 503 unhealthy. Production response = minimal `{ status: 'ok' | 'error' }` (info/error/details stripped). Used by Caddy `health_uri` for traffic routing decision + AgDR-0070 graceful shutdown 503-flip pattern.
4. **`/health/full?verbose=1`** — verbose response with full Terminus `info` + `error` + `details` per indicator. **IP-restricted via Caddy `@internal` matcher** (RFC 1918 ranges only). For monitoring/debugging.
5. **Indicators v1** (custom Prisma indicator since not built-in per issue #1510):
 - `PrismaHealthIndicator` → `await prisma.$queryRaw\`SELECT 1\``
 - `ValkeyHealthIndicator` → `await client.ping`
6. **Indicator caching** = 1-2s (NestJS interceptor or in-indicator memoize). Terminus doesn't cache by default; mitigates DB pressure at fast Caddy intervals × N replicas.
7. **Excluded from `/ready` v1**:
 - **External APIs** (Stripe / Mistral / Bedrock) — cascading failure anti-pattern; circuit breakers in business logic instead
 - **OVH Secret Manager** — bootstrap-checked at startup `OnModuleInit` per AgDR-0069; runtime check adds latency without value
 - **BullMQ workers** — separate Compose service with own healthcheck; correct layering
 - **Memory / Disk** — OVH container limits + kernel OOM; trip wire if real incident class
8. **Compose `healthcheck:`** → `/health/live` (process restart decision)
9. **Caddy `health_uri`** → `/health/ready` with `health_interval: 10s` + `health_passes: 2` + `health_fails: 2` + `health_timeout: 3s` + `health_status: 200`
10. **Trip wires documented**:
 - Custom worker probe for BullMQ workers (separate /worker-health endpoint on worker process)
 - Multiple DB replicas → custom indicator listing each
 - K8s migration → rename to `/livez` + `/readyz` per K8s API convention OR keep current per Terminus-idiomatic
 - Memory/Disk indicators if real incident class on OVH host

## Consequences

### NestJS HealthController

```typescript
// apps/api/src/health/health.controller.ts
import { Controller, Get, Query } from '@nestjs/common';
import { HealthCheck, HealthCheckService } from '@nestjs/terminus';
import { PrismaHealthIndicator } from './prisma.indicator';
import { ValkeyHealthIndicator } from './valkey.indicator';

@Controller('health')
export class HealthController {
 constructor(
 private health: HealthCheckService,
 private prismaIndicator: PrismaHealthIndicator,
 private valkeyIndicator: ValkeyHealthIndicator,
 ) {}

 @Get('live')
 live {
 return { status: 'ok' };
 }

 @Get('ready')
 @HealthCheck()
 async ready() {
 // No CacheInterceptor (no @nestjs/cache-manager per AgDR-0092).
 // The 1-2s indicator caching mandated by §6 lives inside each indicator
 // via the single-flight memoize helper (see prisma.indicator.ts below).
 const result = await this.health.check([
 () => this.prismaIndicator.isHealthy('postgres'),
 () => this.valkeyIndicator.isHealthy('valkey'),
 ]);
 // strip details for prod minimal response
 return { status: result.status };
 }

 @Get('full')
 @HealthCheck()
 async full(@Query('verbose') verbose?: string) {
 return this.health.check([
 () => this.prismaIndicator.isHealthy('postgres'),
 () => this.valkeyIndicator.isHealthy('valkey'),
 ]);
 }
}
```

### In-indicator single-flight memoize (caching mechanism)

Per §6, the 1-2s indicator cache is an **in-indicator memoize**, NOT a `@nestjs/cache-manager` `CacheInterceptor` (the `@nestjs/cache-manager` abstraction is forbidden by AgDR-0092). A ~10-line single-flight TTL memoize keeps the result hot between probes and collapses concurrent probes onto one in-flight check, so fast Caddy intervals × N replicas don't multiply DB pressure:

```typescript
// apps/api/src/health/single-flight.ts
// ~10-line single-flight + TTL memoize (no @nestjs/cache-manager per AgDR-0092)
export function singleFlightTtl<T>(fn: () => Promise<T>, ttlMs = 2000) {
 let inFlight: Promise<T> | null = null;
 let cached: { at: number; value: T } | null = null;
 return async (): Promise<T> => {
 if (cached && Date.now() - cached.at < ttlMs) return cached.value;
 if (inFlight) return inFlight;
 inFlight = fn()
 .then((value) => { cached = { at: Date.now(), value }; return value; })
 .finally(() => { inFlight = null; });
 return inFlight;
 };
}
```

### Custom Prisma indicator

```typescript
// apps/api/src/health/prisma.indicator.ts
import { Injectable } from '@nestjs/common';
import { HealthIndicator, HealthIndicatorResult, HealthCheckError } from '@nestjs/terminus';
import { PrismaService } from '../prisma/prisma.service';
import { singleFlightTtl } from './single-flight';

@Injectable()
export class PrismaHealthIndicator extends HealthIndicator {
 // in-indicator memoize: caches the SELECT 1 result ~2s, single-flights concurrent probes
 private readonly probe = singleFlightTtl(() => this.prisma.$queryRaw`SELECT 1`, 2000);

 constructor(private readonly prisma: PrismaService) { super(); }

 async isHealthy(key: string): Promise<HealthIndicatorResult> {
 try {
 await this.probe();
 return this.getStatus(key, true);
 } catch (e) {
 throw new HealthCheckError('Prisma check failed', this.getStatus(key, false));
 }
 }
}
```

### Compose `healthcheck:`

```yaml
# infra/compose/api.yml (excerpt)
services:
 api:
 healthcheck:
 test: ["CMD", "wget", "-qO-", "http://localhost:3000/health/live"]
 interval: 30s
 timeout: 5s
 retries: 3
 start_period: 30s
```

### Caddy `health_uri`

```caddy
# infra/caddy/api.caddy (excerpt)
api.example.com {
 @internal client_ip 10.0.0.0/8 172.16.0.0/12 192.168.0.0/16

 # IP-restricted verbose health
 handle /health/full {
 @public not client_ip 10.0.0.0/8 172.16.0.0/12 192.168.0.0/16
 respond @public 403
 reverse_proxy api:3000
 }

 reverse_proxy api:3000 {
 health_uri /health/ready
 health_interval 10s
 health_passes 2
 health_fails 2
 health_timeout 3s
 health_status 200
 }
}
```

### Token budget

McKinley innovation tokens spent: **0**. `@nestjs/terminus` is NestJS-org official single npm devDep; zero new infrastructure (NestJS + Caddy + Compose already committed).

## Baseline & Deviations

**Baseline:** [NestJS — Terminus recipe](https://docs.nestjs.com/recipes/terminus) + [Kubernetes — Liveness, Readiness, Startup probes](https://kubernetes.io/docs/concepts/configuration/liveness-readiness-startup-probes/) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260428064742/https://docs.nestjs.com/recipes/terminus
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Endpoint structure | NestJS Terminus recipe shows single `/health` endpoint | Split `/health/live` + `/health/ready` + `/health/full` | Enables 503-flip pattern for AgDR-0070 graceful shutdown; separates restart decision (Compose) from traffic decision (Caddy) |
| Response shape | Terminus default returns `{ status, info, error, details }` per indicator | Production endpoints return minimal `{ status }`; verbose details only on IP-restricted `/health/full?verbose=1` | CWE-200 / OWASP API8:2023 — default response leaks DB versions, internal hostnames, driver versions |
| Indicator caching | Terminus does not cache indicator results by default | 1-2s cache via an in-indicator single-flight memoize (no `@nestjs/cache-manager` per AgDR-0092) | At Caddy `health_interval: 10s` × N replicas × indicators, default uncached creates avoidable DB pressure |
| Prisma health indicator | Terminus ships TypeOrm/Mongoose/Sequelize indicators; no built-in Prisma indicator (issue #1510) | Custom `PrismaHealthIndicator` running `await prisma.$queryRaw\`SELECT 1\`` | Required gap fill; shallow ping minimal blast radius |
| External API checks | Terminus `HttpHealthIndicator` allows checking arbitrary HTTP endpoints | Externals (Stripe, Bedrock, Mistral) excluded from `/health/ready`; handled by circuit breakers (AgDR-0073) | Google SRE Book ch. 22 cascading failure anti-pattern; user-facing outage from non-critical external dependency |
| Caddy health intervals | Caddy `reverse_proxy` defaults `interval: 30s` + `health_passes: 1` + `health_fails: 1` | `interval: 10s` + `passes: 2` + `fails: 2` + `timeout: 3s` | Defaults too conservative for B2B SaaS needing fast failover; aligns with AgDR-0070 30s graceful shutdown window |

## Artifacts

- HealthController: `apps/api/src/health/health.controller.ts`
- Single-flight memoize helper: `apps/api/src/health/single-flight.ts`
- Custom indicators: `apps/api/src/health/prisma.indicator.ts`, `apps/api/src/health/valkey.indicator.ts`
- HealthModule: `apps/api/src/health/health.module.ts`
- Compose healthcheck: `infra/compose/api.yml`
- Caddy snippet: `infra/caddy/api.caddy`
- Runbook: `docs/runbooks/health-checks.md` (indicator triage, Caddy threshold tuning, verbose endpoint access)

External sources:

- [NestJS — Terminus recipe](https://docs.nestjs.com/recipes/terminus)
- [@nestjs/terminus GitHub (NestJS-org official)](https://github.com/nestjs/terminus)
- [@nestjs/terminus npm](https://www.npmjs.com/package/@nestjs/terminus)
- [npmtrends — @godaddy/terminus vs @nestjs/terminus](https://npmtrends.com/@godaddy/terminus-vs-@nestjs/terminus)
- [nestjs/terminus issue #1510 (PrismaHealthIndicator request)](https://github.com/nestjs/terminus/issues/1510)
- [nestjs/terminus issue #340 (@godaddy/terminus dep removed v7)](https://github.com/nestjs/terminus/issues/340)
- [Kubernetes — Liveness, Readiness, Startup probes](https://kubernetes.io/docs/concepts/configuration/liveness-readiness-startup-probes/)
- [Kubernetes API server health endpoints (`/livez`, `/readyz`)](https://kubernetes.io/docs/reference/using-api/health-checks/)
- [Caddy — reverse_proxy directive (health_*)](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy)
- [Docker Compose — healthcheck](https://docs.docker.com/reference/compose-file/services/#healthcheck)
- [Microservices.io — Health Check API pattern (Chris Richardson)](https://microservices.io/patterns/observability/health-check-api.html)
- [Google SRE Book — Chapter 22 Addressing Cascading Failures](https://sre.google/sre-book/addressing-cascading-failures/)
- [CWE-200 — Exposure of Sensitive Information](https://cwe.mitre.org/data/definitions/200.html)
- [Sentry — self-hosted reverse proxy / health endpoint pattern](https://develop.sentry.dev/self-hosted/production-enhancements/reverse-proxy/)
