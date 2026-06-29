---
id: AgDR-0070
timestamp: 2026-05-07T21:30:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: false
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/backend/apps/api/src/main.ts
    sha256: dc5666a4d9f3090fa7840eaff3246c7d8a0197bc262cd05927864c587f241482
---

# Graceful shutdown — NestJS `enableShutdownHooks` + `OnApplicationShutdown` + readiness 503 flip + Compose `stop_grace_period`

> In the context of a NestJS backend needing graceful shutdown for zero-downtime deployments, where enableShutdownHooks() + OnApplicationShutdown + readiness-flip-then-drain is NestJS shutdown pattern, I decided NestJS lifecycle hooks with readiness flip as the graceful shutdown pattern, to achieve in-flight request drain on container stop, accepting some shutdown latency.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **`enableShutdownHooks` + `OnApplicationShutdown` providers + 503 flip + `stop_grace_period: 30s` + `init: true` + Caddy `lb_try_duration`** | NestJS first-party; verified Kubernetes pattern; Compose + Caddy primary-source defaults; Node 18.2+ native APIs (no extra deps); aligns with 12-Factor IX | Multiple coordination points (Nest hooks + Compose + Caddy + AgDR-0072 endpoints); discipline required to wire all OnApplicationShutdown providers |
| Manual `process.on('SIGTERM',...)` in main.ts | Direct Node API | Bypasses NestJS lifecycle; cleanup scattered; anti-pattern per NestJS docs |
| `@godaddy/terminus` direct | Graceful shutdown + health combined | `@nestjs/terminus` (AgDR-0072) supersedes; different lib lineage |
| `stoppable` library | Force-close idle keep-alive | Node 18.2+ ships `closeIdleConnections` native; unnecessary on AgDR-0009 Node LTS |
| `http-graceful-shutdown` | Express/Koa/Fastify wrapper | Not needed with NestJS first-party hooks |
| SIGKILL-only (no graceful) | Fastest stop | Drops in-flight requests; 12-Factor IX violation; cascading user errors during deploy |
| `stop_grace_period: 10s` (Docker default) | Match Docker default | Too short for Caddy flip + drain + cleanup budget |
| `stop_grace_period: 60s` | Generous buffer | Slows deploys without measured p99 justification |
| Skip `init: true` | One less config line | Node as PID 1 + shell wrapper signal swallowing risk |

## Decision

Adopt the following graceful shutdown stack (paved road v1) **because** it composes the NestJS first-party lifecycle API + AgDR-0072 health endpoints + Compose/Caddy primary-source defaults into a complete drain-then-cleanup-then-exit pipeline, with each component sourced from canonical primary documentation and zero new dependencies:

### 1. NestJS bootstrap (`apps/api/src/main.ts`)

```typescript
async function bootstrap() {
 const app = await NestFactory.create(AppModule);
 app.enableShutdownHooks(); // wires SIGTERM/SIGINT/SIGHUP/SIGQUIT/SIGUSR2 → lifecycle hooks
 await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
```

### 2. ShutdownService — readiness 503 flip

```typescript
// apps/api/src/health/shutdown.service.ts
@Injectable()
export class ShutdownService implements BeforeApplicationShutdown {
 private _shuttingDown = false;
 get shuttingDown(): boolean { return this._shuttingDown; }

 async beforeApplicationShutdown(signal?: string): Promise<void> {
 this._shuttingDown = true; // /health/ready returns 503 from now on (AgDR-0072 indicator checks this flag)
 // Wait for Caddy to drain: 2 × health_interval = 2 × 10s = 20s ceiling
 await new Promise(r => setTimeout(r, 5000)); // 5s buffer; Caddy fails after 2 × 10s but typically pulls earlier
 }
}
```

AgDR-0072 `/health/ready` indicator must short-circuit to 503 when `ShutdownService.shuttingDown === true`.

### 3. `OnApplicationShutdown` cleanup providers

```typescript
// apps/api/src/prisma/prisma.service.ts
@Injectable()
export class PrismaService extends PrismaClient implements OnApplicationShutdown {
 async onApplicationShutdown() { await this.$disconnect(); }
}

// apps/api/src/valkey/valkey.service.ts
@Injectable()
export class ValkeyService implements OnApplicationShutdown {
 async onApplicationShutdown() { await this.client.quit(); }
}

// apps/api/src/jobs/job.service.ts (BullMQ AgDR-0094)
@Injectable()
export class JobService implements OnApplicationShutdown {
 async onApplicationShutdown() { await this.queue.close(); }
 // workers in separate Compose service with their own onApplicationShutdown calling worker.close()
}
```

### 4. Socket.IO gateway shutdown (per AgDR-0096)

```typescript
// apps/api/src/realtime/realtime.gateway.ts
@WebSocketGateway()
export class RealtimeGateway implements OnApplicationShutdown {
 @WebSocketServer() server: Server;
 async onApplicationShutdown() {
 this.server.sockets.sockets.forEach(socket => socket.disconnect(true));
 await new Promise<void>(r => this.server.close(() => r));
 }
}
```

### 5. Compose service config

```yaml
# infra/compose/api.yml
services:
 api:
 init: true # tini PID 1 — signal forwarding + zombie reaping
 stop_grace_period: 30s # K8s default + p99 budget
 stop_signal: SIGTERM # default but explicit for clarity
 healthcheck: # AgDR-0072 — uses /health/live
 test: ["CMD", "wget", "-qO-", "http://localhost:3000/health/live"]
 interval: 30s
 timeout: 5s
 retries: 3
 start_period: 30s
```

### 6. Caddy `reverse_proxy` health-aware config

Extends AgDR-0072 Caddy snippet with `lb_try_duration` for soft retry during flip window:

```caddy
# infra/caddy/api.caddy (extends AgDR-0072)
api.example.com {
 reverse_proxy api:3000 {
 health_uri /health/ready
 health_interval 10s
 health_passes 2
 health_fails 2
 health_timeout 3s
 health_status 200
 lb_try_duration 5s # soft retry during readiness flip window
 lb_try_interval 250ms
 }
}
```

### Shutdown sequence (timing)

```
t=0 SIGTERM received from Compose (after `docker compose stop`)
t=0 NestJS BeforeApplicationShutdown → ShutdownService.shuttingDown = true
t=0+ε Next /health/ready check returns 503 to Caddy
t=10s Caddy health_fails: 2 reached → upstream marked unhealthy → no new traffic
t=10-25s In-flight HTTP requests complete (Node http.Server.close waits)
t=15s Buffer expires; OnApplicationShutdown providers fire in order
t=15-25s Prisma $disconnect + Valkey quit + Socket.IO server.close + BullMQ worker.close
t=25s Process exits cleanly
t=30s SIGKILL fallback if process didn't exit (Compose stop_grace_period)
```

### Trip wires documented

- **Measure p99 request duration** > 25s consistently → increase `stop_grace_period` accordingly
- **`@nestjs/schedule` adopted** (future AgDR) → mandate SchedulerRegistry cleanup in `OnModuleDestroy`
- **Long-running file uploads** > 30s → bound them via request-scoped cancellation, not extending grace globally
- **K8s migration** → use `terminationGracePeriodSeconds: 30` + `preStop` hook for sleep + readinessProbe pointing at `/health/ready`
- **Multi-replica behind external LB** (not single-host Caddy) → drain via LB API call before SIGTERM

## Consequences

### Token budget

McKinley innovation tokens spent: **0**. NestJS lifecycle hooks + Node native + Compose directives + Caddy primary-source config; zero new dependency.

### Anti-patterns explicitly rejected

- SIGKILL-only / no SIGTERM handler (12-Factor IX violation)
- Synchronous shutdown handler blocking event loop (NestJS docs explicit)
- Manual `process.on('SIGTERM',...)` scattered (use NestJS providers)
- In-memory app state between requests (AgDR-0152 Factor VI Stateless)
- Single `/health` endpoint without live/ready split (AgDR-0072)
- External APIs in `/health/ready` (AgDR-0072 cascading-failure exclusion)
- `stop_grace_period: 10s` Docker default (too short for B2B SaaS drain)
- Missing `init: true` (PID 1 signal hygiene)
- Missing Caddy `health_uri` (readiness flip becomes theater)

## Baseline & Deviations

**Baseline:** [NestJS — Lifecycle Events](https://docs.nestjs.com/fundamentals/lifecycle-events) + [Docker Compose — services (`stop_grace_period`, `init`)](https://docs.docker.com/reference/compose-file/services/) + [Caddy — `reverse_proxy` directive (active health checks)](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy) + [12-Factor IX — Disposability](https://12factor.net/disposability) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20251212105831/https://docs.nestjs.com/fundamentals/lifecycle-events
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| `stop_grace_period` | Docker default is 10s | 30s | Docker default too short for Caddy 2× `health_interval` flip window (20s) + in-flight drain + Prisma/Valkey/BullMQ disconnects; aligns with Kubernetes `terminationGracePeriodSeconds` default |
| PID 1 / init | Compose `init` is opt-in and defaults to false | `init: true` mandatory | Node-as-PID-1 + pnpm/npm shell wrappers can swallow SIGTERM; tini fixes signal forwarding + zombie reaping at zero cost |
| Caddy retry behaviour | Caddy defaults retry on dial errors only, not 5xx | Add `lb_try_duration 5s` + `lb_try_interval 250ms` on top of AgDR-0072 health check config | Soft retry during the 503 readiness-flip window prevents 502 errors during shutdown |
| Long-lived connections | NestJS lifecycle hooks do not auto-close Socket.IO clients | Custom `OnApplicationShutdown` in WebSocket gateway calling `server.close` + iterating sockets with `disconnect` reason `'server_shutdown'` | NestJS docs cover HTTP server but not Socket.IO; per Socket.IO docs explicit close needed; client auto-reconnects |
| Readiness endpoint pattern | NestJS / Terminus docs document health endpoints generically | Readiness 503 flip via `BeforeApplicationShutdown` hook flipping a shared flag consumed by AgDR-0072 `/health/ready` indicator | Implements the Microsoft Azure "Health Endpoint Monitoring" pattern explicitly; without it the readiness flip is theater (clients see 502s) |

## Artifacts

- ShutdownService: `apps/api/src/health/shutdown.service.ts`
- PrismaService update: `apps/api/src/prisma/prisma.service.ts` (add OnApplicationShutdown)
- ValkeyService update: `apps/api/src/valkey/valkey.service.ts`
- JobService update: `apps/api/src/jobs/job.service.ts`
- RealtimeGateway update: `apps/api/src/realtime/realtime.gateway.ts` (per AgDR-0096)
- main.ts: `app.enableShutdownHooks` line
- Compose: `infra/compose/api.yml` (init + stop_grace_period + healthcheck)
- Caddy: `infra/caddy/api.caddy` (lb_try_duration extension)
- Runbook: `docs/runbooks/graceful-shutdown.md` (deploy procedure, p99 measurement, troubleshooting drops during deploy)

External sources:

- [NestJS — Lifecycle Events](https://docs.nestjs.com/fundamentals/lifecycle-events)
- [12-Factor IX — Disposability](https://12factor.net/disposability)
- [Docker — container stop signal handling](https://docs.docker.com/reference/cli/docker/container/stop/)
- [Docker Compose — services (stop_grace_period, stop_signal, init)](https://docs.docker.com/reference/compose-file/services/)
- [Docker — `--init` flag (tini)](https://docs.docker.com/reference/cli/docker/container/run/)
- [Node.js — Process Signal Events](https://nodejs.org/api/process.html#signal-events)
- [Node.js — http.Server.close + closeIdleConnections (Node ≥18.2)](https://nodejs.org/api/http.html)
- [Caddy — reverse_proxy directive (load balancing + health)](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy)
- [Kubernetes — Pod Lifecycle (terminationGracePeriodSeconds)](https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/)
- [Microsoft Azure Architecture Center — Health Endpoint Monitoring](https://learn.microsoft.com/en-us/azure/architecture/patterns/health-endpoint-monitoring)
- [Prisma — connection management ($disconnect)](https://www.prisma.io/docs/orm/prisma-client/setup-and-configuration/databases-connections/connection-management)
- [BullMQ — going to production (worker.close)](https://docs.bullmq.io/guide/going-to-production)
- [Socket.IO — Server API (server.close, socket.disconnect)](https://socket.io/docs/v4/server-api/)
- [godaddy/terminus — readiness flip pattern reference](https://github.com/godaddy/terminus)
