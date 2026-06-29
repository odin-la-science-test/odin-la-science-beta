---
id: AgDR-0128
timestamp: 2026-05-06T17:30:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: MIT
license_osi: true
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/backend/apps/api/src/observability/logger.module.ts
    sha256: 8c9ba134633f1cf922e66f365a52a13f870d6f9802df16d54ce947b55296e557
  - subject: code
    mechanism: script
    invocation: automated
    script: scripts/fitness/run-pino-as-logging-stack.sh
---

# Logging stack — `pino` v9 (backend) + `nestjs-pino` + `pino-pretty` dev + structured JSON to Loki

> In the context of a NestJS backend needing structured logging with low overhead, where pino v9 is Node logger with nestjs-pino integration and pino-pretty for dev, I decided pino + nestjs-pino + pino-pretty as logging stack, to achieve structured JSON logs plus dev ergonomics, accepting pino's child-logger setup boilerplate.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **pino v9 + nestjs-pino + JSON to Loki** | ~30M weekly dl; ~5× faster than Winston; native NestJS integration; 0 tokens | None for our context |
| Winston | Mature | ~5× slower; less NestJS-native |
| Bunyan | Once popular | Abandoned 2019 |
| @nestjs/common Logger default | Built-in | Text format; not Loki-compatible |
| console.log | Trivial | Anti-pattern; no levels; no structure |
| @opentelemetry/sdk-logs direct | OTel-native | Still development for Node.js May 2026 |

## Decision

Adopt **`pino` v9 + `nestjs-pino` + `pino-pretty` (dev only) + structured JSON to stdout → Grafana Alloy → Loki + OTel context auto-injection via `mixin`**, **because** Pino is the canonical Node.js fast-JSON logger (~30M weekly dl), nestjs-pino is the canonical NestJS integration with AsyncLocalStorage request context, structured JSON is the Loki ingest contract, and OTel context injection enables cross-signal correlation (AgDR-0122). PII redaction policy and alerting tier policy delegated to umbrellas where they architecturally belong. 0 tokens.

### 1. Install

```bash
pnpm add pino nestjs-pino
pnpm add -D pino-pretty
```

### 2. Module config (with OTel mixin + redact via AgDR-0133)

```ts
// apps/api/src/observability/logger.module.ts
import { LoggerModule } from 'nestjs-pino';
import { trace } from '@opentelemetry/api';
import { PII_REDACT_PATHS } from '@/privacy/pii-redact-paths'; // per AgDR-0133

export const loggerModule = LoggerModule.forRoot({
 pinoHttp: {
 level: process.env.LOG_LEVEL ?? 'info',
 transport: process.env.LOG_PRETTY === 'true'
 ? { target: 'pino-pretty' }
 : undefined,
 redact: { paths: PII_REDACT_PATHS, censor: '[REDACTED]' },
 mixin() {
 const span = trace.getActiveSpan();
 if (!span) return {};
 const { traceId, spanId } = span.spanContext();
 return { 'trace.id': traceId, 'span.id': spanId };
 },
 formatters: {
 level: (label) => ({ level: label }),
 },
 timestamp: () => `,"time":"${new Date().toISOString()}"`,
 },
});
```

### 3. Wire as NestJS Logger

```ts
// apps/api/src/main.ts
import { NestFactory } from '@nestjs/core';
import { Logger } from 'nestjs-pino';

const app = await NestFactory.create(AppModule, { bufferLogs: true });
app.useLogger(app.get(Logger));
```

### 4. Per-module child logger

```ts
// apps/api/src/modules/auth/auth.service.ts
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';

@Injectable()
export class AuthService {
 constructor(@InjectPinoLogger(AuthService.name) private readonly logger: PinoLogger) {}

 async login(input: LoginDto) {
 this.logger.info({ email: '[REDACTED]', userId: '...' }, 'Login attempt');
 }
}
```

### 5. Production transport: stdout → Grafana Alloy → Loki

Grafana Alloy config (per AgDR-0125) tails container stdout; Loki indexes by `service.name` + `level` + `trace.id` (per AgDR-0122).

### 6. Frontend logging

Out of scope for this AgDR. See AgDR-0126 (GlitchTip for JS errors) + AgDR-0130 (RUM Web Vitals).

### 7. Trip wires

- **OTel logs when stable** (currently development for Node.js): mechanical migration via `@opentelemetry/sdk-logs` once stable
- **Sampling for high-traffic endpoints**: if log volume excessive, Pino sampling at child-logger level
- **Structured tracing alternative**: if Pino + OTel context insufficient, evaluate `@opentelemetry/instrumentation-pino` for full bridging

## Consequences

### Cost

pino MIT + nestjs-pino MIT + pino-pretty MIT = **€0/mo**. Zero new vendor.

### Anti-patterns explicitly forbidden

- `console.log` in NestJS code (use injected logger)
- Text logging in production (must be JSON)
- Logging without OTel context (loses Tempo cross-link per AgDR-0122)
- PII in logs without redaction (AgDR-0133 violation)
- Defining redact paths per-service (must come from AgDR-0133 PII_REDACT_PATHS canonical list)
- Defining alerting tiers in this AgDR (lives in AgDR-0122)
- Winston / Bunyan / default Logger (slower or text-only)

### Token budget

McKinley innovation tokens spent: **0**.

## Baseline & Deviations

**Baseline:** [Pino v9 documentation](https://getpino.io/) + [nestjs-pino](https://github.com/iamolegga/nestjs-pino) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260503084332/https://getpino.io/
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| OTel context injection | Pino docs document `mixin` as a generic extension hook; OTel context not prescribed | Mandatory `mixin` callback emitting `trace.id` + `span.id` as top-level fields from `trace.getActiveSpan` | AgDR-0122 observability umbrella requires Tempo cross-correlation; without injection Loki cannot derive the trace link |
| Redaction paths source | Pino docs let `redact.paths` be set inline per logger | Mandatory consumption of canonical `PII_REDACT_PATHS` constant defined in AgDR-0133 (privacy/GDPR umbrella) | Per-service inline paths drift between privacy policy and logging config; AgDR-0133 owns the single source |
| Dev vs prod transport | Pino docs treat `pino-pretty` as an optional dev convenience | Mandatory raw JSON in production, `pino-pretty` only when `LOG_PRETTY=true` (dev only) | Grafana Alloy → Loki ingest contract requires structured JSON; pretty output in production would break label parsing |
| Logger access in NestJS modules | nestjs-pino docs show `Logger` injection at module level | Mandatory per-module child logger via `@InjectPinoLogger(ServiceName.name)` for context attribution | Per-request child logger + per-module subloggers enable filtering by service in Loki without app-side label gymnastics |

## Artifacts

- Logger module: `apps/api/src/observability/logger.module.ts`
- PII redact paths source: AgDR-0133 (`PII_REDACT_PATHS` constant)
- Alerting tier policy: AgDR-0122
- Loki ingest: AgDR-0125 + Grafana Alloy config
- Cross-references: AgDR-0122 (OTel context), AgDR-0133 (redact policy), AgDR-0125 (Loki), AgDR-0126 (GlitchTip frontend errors)

External sources:

- [pino v9 documentation](https://getpino.io/)
- [nestjs-pino integration](https://github.com/iamolegga/nestjs-pino)
- [pino-pretty (dev formatter)](https://github.com/pinojs/pino-pretty)
- [Pino vs Winston benchmark](https://github.com/pinojs/pino/blob/main/docs/benchmarks.md)
- [OpenTelemetry Logs (development status)](https://opentelemetry.io/docs/specs/otel/logs/)
- [Grafana Alloy (Loki collector)](https://grafana.com/docs/alloy/latest/)
