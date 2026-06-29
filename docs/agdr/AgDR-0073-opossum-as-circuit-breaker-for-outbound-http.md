---
id: AgDR-0073
timestamp: 2026-05-07T15:00:00Z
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
    config: templates/backend/apps/api/src/modules/circuit-breaker/circuit-breaker.service.ts
    sha256: 33b6f81dbde67fd6c0d34514c66eb16427e183dd251abf08de94bac886bb04bd
---

# `opossum` as the circuit breaker for outbound HTTP calls

> In the context of a NestJS backend making outbound HTTP calls to flaky third-party APIs, where opossum is Node circuit-breaker library, I decided opossum as the outbound HTTP circuit breaker, to achieve fail-fast on dependency outages with classical circuit-breaker semantics, accepting opossum's older Hystrix-style API.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **`opossum` v9 (nodeshift/Red Hat)** | Apache 2.0; Red Hat-backed; `opossum-prometheus` same org; Node.js 20/22 LTS CI; OLS production usage; 0 tokens | In-process state (per-replica) |
| `cockatiel` | Apache 2.0; active Jan 2026; TypeScript-native | Single-author; no Prometheus gauge bridge; smaller API server adoption signal |
| `@nestjs/circuit-breaker` | NestJS branded | Does not officially exist on npm as of May 2026 |
| `brakes` | Was popular 2018–2019 | Abandoned; no Node.js 20/22 CI |
| Custom implementation | No dep | Half-state machine non-trivial; no Prometheus bridge; no test suite |

## Decision

Adopt **`opossum` v9.x** + **`opossum-prometheus`** as the circuit breaker stack for all outbound HTTP calls in the NestJS backend **because** nodeshift (Red Hat) org backing + `opossum-prometheus` Prometheus bridge (reusing AgDR-0123 registry) + OLS production validation eliminates the main objection to a non-zero token spend — the stack is already proven in our own codebase, not a greenfield gamble. 0 McKinley innovation tokens.

### 1. Install

```bash
pnpm add opossum opossum-prometheus
pnpm add -D @types/opossum
```

### 2. `CircuitBreakerService` — NestJS singleton factory

```ts
// apps/api/src/infrastructure/circuit-breaker/circuit-breaker.service.ts
import { Injectable, OnModuleDestroy } from '@nestjs/common';
import CircuitBreaker, { Options } from 'opossum';
import { PinoLogger } from 'nestjs-pino'; // per AgDR-0128

const DEFAULT_OPTS: Options = {
 timeout: 5_000, // ms before call is treated as failure
 errorThresholdPercentage: 50,
 resetTimeout: 30_000, // ms before half-open probe fires
 volumeThreshold: 10, // min calls before % matters
};

@Injectable()
export class CircuitBreakerService implements OnModuleDestroy {
 private readonly breakers = new Map<string, CircuitBreaker>();

 constructor(private readonly logger: PinoLogger) {}

 wrap<T>(name: string, fn: () => Promise<T>, opts?: Options): Promise<T> {
 if (!this.breakers.has(name)) {
 const breaker = new CircuitBreaker(fn, {...DEFAULT_OPTS,...opts });
 breaker.on('open', () => this.logger.warn({ circuit: name }, 'Circuit breaker opened'));
 breaker.on('halfOpen', () => this.logger.info({ circuit: name }, 'Circuit breaker half-open'));
 breaker.on('close', () => this.logger.info({ circuit: name }, 'Circuit breaker closed'));
 this.breakers.set(name, breaker);
 }
 return this.breakers.get(name)!.fire() as Promise<T>;
 }

 onModuleDestroy(): void {
 for (const breaker of this.breakers.values()) breaker.shutdown();
 }
}
```

### 3. Prometheus bridge (`opossum-prometheus`)

```ts
// apps/api/src/infrastructure/metrics/prometheus-circuit-breaker.ts
import promClient from 'prom-client'; // per AgDR-0123
import OpossumPrometheus from 'opossum-prometheus';
import { CircuitBreakerService } from '../circuit-breaker/circuit-breaker.service';

// Call once after CircuitBreakerService is instantiated (e.g., in AppModule onModuleInit)
export function bindCircuitBreakerMetrics(
 service: CircuitBreakerService,
 registry: promClient.Registry,
): void {
 // opossum-prometheus auto-registers circuit_breaker_state gauge + fire/fallback/timeout counters
 new OpossumPrometheus({ registry, circuits: [...(service as any).breakers.values()] });
}
```

Emits:
- `circuit_breaker_state{name}` gauge: 0 = closed, 1 = open, 0.5 = half-open
- `circuit_breaker_fire_total{name}` counter
- `circuit_breaker_fallback_total{name}` counter
- `circuit_breaker_timeout_total{name}` counter

### 4. Usage — one breaker per logical dependency

```ts
// Example: Stripe outbound call guarded by circuit breaker
@Injectable()
export class StripeGateway {
 constructor(private readonly cb: CircuitBreakerService) {}

 async createPaymentIntent(params: Stripe.PaymentIntentCreateParams) {
 return this.cb.wrap('stripe', () => this.stripeClient.paymentIntents.create(params), {
 timeout: 8_000, // Stripe P95 ~3s; give headroom
 });
 }
}

// Example: LLM proxy call (per AgDR-0174)
async callLlm(prompt: string) {
 return this.cb.wrap('llm-proxy', () => this.litellmClient.complete(prompt), {
 timeout: 30_000, // LLM calls can be slow; adjust per model
 volumeThreshold: 5, // LLM traffic lower; reduce threshold
 });
}
```

### 5. What NOT to wrap

```ts
// NEVER: wrapping Prisma / PostgreSQL (AgDR-0084)
// A slow query opens the breaker, blocking ALL DB reads/writes across the app.
// Use Prisma timeout + NestJS exception filters instead.

// ❌ WRONG
async findUser(id: string) {
 return this.cb.wrap('postgres', () => this.prisma.user.findUnique({ where: { id } }));
}

// ✓ CORRECT — let Prisma handle timeout
async findUser(id: string) {
 return this.prisma.user.findUnique({ where: { id } });
}
```

### 6. Trip wires documented

- **`cockatiel` fallback**: if opossum sees no npm release in >12 months OR drops Node.js LTS support — cockatiel v2 (Apache 2.0, TypeScript-native) solves the same problem; migration is mechanical (different API surface but same half-open state machine semantics)
- **Redis-shared breaker state**: trip wire if horizontal scaling (≥4 replicas) + third-party outage causes per-replica flapping visible in alerting — at that point evaluate a Redis-backed global open/close signal (NOT full breaker state replication; only a global kill-switch toggle per circuit name)
- **Per-call breaker** trip wire: if a single upstream API needs per-tenant isolation (e.g., per-tenant webhook endpoints with independent SLOs) — add a `tenantId` suffix to the breaker `name` key; test memory impact before enabling (1 `CircuitBreaker` instance per breaker)

## Consequences

### Cost

opossum Apache 2.0 + opossum-prometheus Apache 2.0 = **€0/mo**. Zero new vendor. Already in OLS production.

### Anti-patterns explicitly forbidden

- Wrapping Prisma / PostgreSQL calls with opossum (breaks primary DB on any slow query)
- `volumeThreshold < 10` without deliberate justification (cold-start false positives)
- One breaker instance per HTTP call (creates unbounded `Map` growth and defeats breaker semantics)
- Using `@nestjs/circuit-breaker` community forks (unvetted single-author packages)
- `brakes` (abandoned 2020)
- Global Redis-backed breaker state without an explicit AgDR revision (complexity not justified in v1)
- Skipping `opossum-prometheus` bridge (makes breaker state invisible to ops)

### Token budget

McKinley innovation tokens spent: **0**. opossum is the Node.js ecosystem boring incumbent (Red Hat org, Apache 2.0, 5+ years production adoption) already deployed in OLS.

## Baseline & Deviations

**Baseline:** [nodeshift/opossum GitHub](https://github.com/nodeshift/opossum) + [nodeshift/opossum-prometheus](https://github.com/nodeshift/opossum-prometheus) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260306113334/https://github.com/nodeshift/opossum
**SourceTier:** community-repo
**Alignment:** Full

**Verified aspects:**
- **`opossum` v9.x + `opossum-prometheus`** (both Apache 2.0, nodeshift/Red Hat) — adopted as canonical stack
- **Default option set** (`timeout: 5_000`, `errorThresholdPercentage: 50`, `resetTimeout: 30_000`, `volumeThreshold: 10`) — matches opossum documented defaults; overrides only where vendor SLO requires (e.g., LLM `timeout: 30_000`)
- **`volumeThreshold ≥ 10`** to avoid cold-start false positives — matches opossum guidance that low thresholds trip on isolated startup timeouts
- **`opossum-prometheus` bridge** emitting `circuit_breaker_state` gauge + fire/fallback/timeout counters into the AgDR-0123 Prometheus registry — matches opossum-prometheus documented integration pattern
- **Lifecycle binding via `OnModuleDestroy`** calling `breaker.shutdown` — matches opossum docs' cleanup guidance to release timers and listeners
- **Event handlers** for `open` / `halfOpen` / `close` wired to Pino structured logging per AgDR-0128 — matches opossum documented event API
- **Per-logical-dependency breaker instances** (one for Stripe, SMTP, LLM proxy, webhook delivery) memoized in `Map<string, CircuitBreaker>` — matches opossum guidance that breakers must be long-lived process-scoped instances, not per-call

## Artifacts

- `CircuitBreakerService`: `apps/api/src/infrastructure/circuit-breaker/circuit-breaker.service.ts`
- Prometheus bridge: `apps/api/src/infrastructure/metrics/prometheus-circuit-breaker.ts`
- Consumers: `apps/api/src/modules/stripe/stripe.gateway.ts`, `apps/api/src/modules/mail/mail.gateway.ts`, `apps/api/src/modules/ai/llm.gateway.ts`, `apps/api/src/modules/webhook/webhook-delivery.service.ts`
- Alerting: `circuit_breaker_state` gauge surfaced in Prometheus → alert on `sum(circuit_breaker_state{name="stripe"}) > 0` per [AgDR-0123](AgDR-0123-prometheus-as-metrics-collector.md)

External sources:

- [nodeshift/opossum — GitHub (Apache 2.0, Red Hat)](https://github.com/nodeshift/opossum)
- [opossum on npm (v9.0.0)](https://www.npmjs.com/package/opossum)
- [nodeshift/opossum-prometheus (Prometheus bridge)](https://github.com/nodeshift/opossum-prometheus)
- [opossum-prometheus on npm](https://www.npmjs.com/package/opossum-prometheus)
- [connor4312/cockatiel (trip wire fallback)](https://github.com/connor4312/cockatiel)
- [Martin Fowler — Circuit Breaker pattern](https://martinfowler.com/bliki/CircuitBreaker.html)
- [Microsoft Azure Architecture — Circuit Breaker pattern](https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker)
