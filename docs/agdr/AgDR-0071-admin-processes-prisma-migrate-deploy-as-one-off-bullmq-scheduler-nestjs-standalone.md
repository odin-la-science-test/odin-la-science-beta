---
id: AgDR-0071
timestamp: 2026-05-07T22:00:00Z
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
  - subject: process
    mechanism: checklist
    invocation: manual
    checklist: docs/runbooks/admin-processes.md
---

# Admin processes — Prisma `migrate deploy` as one-off pre-deploy CI job + BullMQ JobScheduler for cron + NestJS standalone for backfills/REPL

> In the context of a NestJS + Prisma + BullMQ paved-road needing admin/one-off process discipline, where Prisma migrate deploy as a one-off pre-deploy CI job plus BullMQ scheduler plus NestJS standalone scripts is admin-process pattern, I decided that combo as the admin process stack, to achieve 12-factor §12 compliance, accepting three-mechanism overhead.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **`migrate deploy` as one-off pre-deploy GH Actions + BullMQ JobScheduler + NestJS standalone for one-offs + expand/contract** | Verified per Prisma official + Cal.com + Supabase + Sentry + Heroku release phase + 12-Factor XII; 0 new infra; reuses BullMQ AgDR-0094; aligns with all primary sources | Multiple coordination points (CI + Compose + Prisma); requires expand/contract discipline; backfill idempotency checklist required |
| `migrate deploy` at container boot (current AgDR-0084) | Simplest "deploy and forget" | Race conditions on multi-replica boot per Prisma Discussion #13809; crashloops every replica on failure; runtime image often pruned of devDependencies; 12-Factor XII anti-pattern |
| `/admin/migrate` HTTP endpoint | Easy to trigger manually | 12-Factor XII verbatim anti-pattern; auth/audit gap; admin coupled to long-running web process |
| `@nestjs/schedule` as cron default | Zero new infra; in-process simplicity | Fires N times on N replicas (community-verified); NestJS docs silent on distributed coord; lost on restart |
| OS-level cron in container | Familiar Linux pattern | Fights Docker single-process model; extra container; coordination outside app |
| GH Actions schedule for domain cron | No infra app-side | Couples ops to GH; OK only for ops-y jobs (backups verification) not domain logic |
| graphile-worker (Postgres-native scheduler) | No Redis dependency; PG LISTEN/NOTIFY + SKIP LOCKED | Materially smaller adoption than BullMQ; not needed when Valkey already adopted |
| `prisma migrate diff` automated rollback | Down-migration capability | Prisma frames as failed-migration recovery only; not steady-state rollback; expand/contract is canonical |

## Decision

Adopt the following admin processes stack (paved road v1) **because** the verified industry pattern (Cal.com, Supabase, Sentry, Heroku release phase, Prisma official) is uniformly pre-deploy CI step + 12-Factor XII forbids HTTP admin endpoints + multi-replica `@nestjs/schedule` is a community-verified anti-pattern + BullMQ JobScheduler + NestJS standalone reuse already-committed infrastructure with zero new boundary token:

### 1. DB migrations (Prisma)

- **Command**: `prisma migrate deploy`
- **Execution**: pre-deploy CI job running the migration as an **inline one-off** against the release image — canonical form `docker compose run --rm --no-deps --entrypoint sh <api-service> -lc 'node_modules/.bin/prisma migrate deploy'` (`restart: no`). **No dedicated `migrate` compose service or `scripts/admin/migrate-deploy.sh` wrapper is required** (rewrite-over 2026-06-16: both were unbuilt/broken fiction — the wrapper referenced a phantom `api-admin` service + a `tsx` runner absent from the image, with zero callers; the inline one-off satisfies the same pre-deploy-one-off decision, and the deploy-time lint the wrapper attempted is already enforced at pre-commit + CI)
- **Ordering**: migration job → wait for success → `docker compose up -d api` (deploy new code)
- **Concurrency**: GH Actions `concurrency: { group: deploy-prod, cancel-in-progress: false }` to serialize overlapping deploys
- **Pre-migrate backup verification**: AgDR-0087 (WAL-G physical) + AgDR-0088 (pg_back logical) most recent backup verified < 24h old before run
- **Expand/contract MANDATORY**: every migration backwards-compatible with N-1 app version (deploy DDL → deploy code → cleanup DDL in next release)
- **Forward-only rollback**: if migration breaks production = re-deploy old app code (safe because of expand/contract) + roll-forward with corrective migration
- **Long-running migrations escape hatch**: `prisma migrate dev --create-only` + hand-edit SQL with `CREATE INDEX CONCURRENTLY` + `lock_timeout` + `ALTER TABLE... NOT VALID` then `VALIDATE CONSTRAINT`. Trip wire to pg-osc / pgroll for production hot-path table DDL.

### 2. Cron / scheduled jobs

- **Default**: BullMQ JobScheduler (`docs.bullmq.io/guide/job-schedulers`) consuming Valkey (AgDR-0091) + BullMQ (AgDR-0094)
 - `upsertJobScheduler` for exactly-one-pending guarantee
 - Strategies: `every` (interval) or `cron` expression
 - Persistent + retry + DLQ + observable via Bull Board
- **`@nestjs/schedule` allowed ONLY** with explicit per-job justification: idempotent + safe to fire N times on N replicas, OR explicit leader election. Default REJECT.
- **OS-level cron REJECTED** for domain logic.
- **GH Actions schedule** allowed for **ops-y jobs only** (backup verification, security scan trigger, etc.) — never domain logic.

### 3. Backfills / one-off scripts / REPL

- **NestJS standalone application context**: `NestFactory.createApplicationContext(AppModule)` reuses module graph + DI providers without HTTP listener
- **Scripts location**: `apps/api/src/scripts/<name>.ts` shipping with release artifact
- **Execution**: `docker compose run --rm api node dist/scripts/<name>.js`
- **Backfill idempotency MANDATORY**: batched cursor + checkpoint table or idempotency key + transactional per batch + safe to re-run + resumable after crash
- **Long-running backfills > 1 hour**: MUST run as BullMQ worker (retry/observability/DLQ), not standalone script
- **REPL**: `docs.nestjs.com/recipes/repl` `repl(AppModule)` invoked via `docker compose run --rm api node dist/repl.js` — never exposed as HTTP endpoint
- **Seed**: `prisma db seed` allowed for **dev/test only**. Production reference data via idempotent NestJS standalone scripts.

### 4. Ad-hoc DB queries (support)

- **Read-only Postgres role** for support team
- **Bastion host** access (no direct prod DB exposure)
- **pgaudit extension** logs all queries per AgDR-0105 + AgDR-0136 audit
- **NEVER `psql` directly against production** without bastion + audit logging

### 5. Anti-patterns explicitly forbidden

- `/admin/migrate` HTTP endpoint (XII violation)
- `/admin/console` REPL-over-HTTP (XII + RCE surface)
- `prisma migrate deploy` at container boot (race conditions, crashloops)
- In-app `setInterval` for cron (no persistence/coordination)
- `@nestjs/schedule` on multi-replica without leader election (N-fold execution)
- `prisma db seed` in production (dev-tool only)
- Manual `psql` against production without bastion + audit
- OS-level cron in containers (fights Docker model)
- GH Actions schedule for domain logic (ops coupling)

### 6. Trip wires documented

- **pg-osc / pgroll / pg_repack** when production hot-path table DDL exceeds plain `ALTER TABLE` capability
- **graphile-worker** if Valkey ever removed from stack (Postgres-only scheduler)
- **External scheduler** (AWS EventBridge, Cloudflare Cron Triggers) when multi-region distributed coordination needed beyond BullMQ
- **K8s migration**: convert pre-deploy `docker compose run --rm` to Kubernetes `Job` with `restartPolicy: Never` + `backoffLimit`

## Consequences

### Forgejo Actions deploy workflow (`.forgejo/workflows/deploy.yml`)

```yaml
name: Deploy
on:
 push:
 branches: [main]

concurrency:
 group: deploy-prod
 cancel-in-progress: false

jobs:
 build:
 runs-on: ubuntu-latest
 steps:
 - uses: actions/checkout@v4
 - run: docker build -t my-org/api:${{ github.sha }}.
 - run: docker push my-org/api:${{ github.sha }}

 migrate:
 needs: build
 runs-on: ubuntu-latest
 steps:
 - uses: actions/checkout@v4
 - name: Verify recent backup
 run:./scripts/verify-backup-recent.sh # asserts WAL-G + pg_back < 24h
 - name: Run migration as one-off
 run: |
 docker compose -f infra/compose/migrate.yml \
 run --rm migrate pnpm prisma migrate deploy
 env:
 DATABASE_URL: ${{ secrets.DATABASE_URL }}

 deploy:
 needs: migrate
 runs-on: ubuntu-latest
 steps:
 - name: Deploy new app version
 run: ssh deploy@host 'docker compose up -d api'
```

### Compose migrate one-off (`infra/compose/migrate.yml`) — SUPERSEDED (see §1: the inline one-off is canonical; this illustrative service is not built)

```yaml
services:
 migrate:
 image: my-org/api:${IMAGE_TAG}
 restart: no # one-off
 command: ["pnpm", "prisma", "migrate", "deploy"]
 environment:
 DATABASE_URL: ${DATABASE_URL}
 networks: [app_net]
```

### NestJS standalone backfill script (`apps/api/src/scripts/backfill-tenant-feature-flags.ts`)

```typescript
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { TenantsService } from '../tenants/tenants.service';

async function bootstrap() {
 const app = await NestFactory.createApplicationContext(AppModule, { logger: ['log', 'error'] });
 const tenants = app.get(TenantsService);

 let cursor: string | undefined;
 do {
 const batch = await tenants.findBatch({ cursor, take: 100 });
 for (const tenant of batch) {
 // idempotent: only insert if missing
 await tenants.ensureFeatureFlag(tenant.id, 'new-feature', false);
 }
 cursor = batch.at(-1)?.id;
 console.log(`Processed up to ${cursor}`);
 } while (cursor);

 await app.close();
}

bootstrap().catch(e => { console.error(e); process.exit(1); });
```

Execution: `docker compose run --rm api node dist/scripts/backfill-tenant-feature-flags.js`

### BullMQ JobScheduler example (`apps/api/src/jobs/cleanup.scheduler.ts`)

```typescript
@Injectable()
export class CleanupScheduler implements OnModuleInit {
 constructor(@InjectQueue('cleanup') private queue: Queue) {}

 async onModuleInit() {
 await this.queue.upsertJobScheduler('cleanup-expired-sessions', {
 pattern: '0 3 * * *', // daily 03:00
 }, {
 name: 'cleanup-expired-sessions',
 data: {},
 });
 }
}
```

### NestJS REPL (`apps/api/src/repl.ts`)

```typescript
import { repl } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
 await repl(AppModule);
}
bootstrap();
```

Execution: `docker compose run --rm api node dist/repl.js`

### Token budget

McKinley innovation tokens spent: **0**. Prisma + BullMQ + Forgejo Actions + Docker Compose + NestJS standalone all already committed.

## Baseline & Deviations

**Baseline:** [Prisma — Deploying database changes with Prisma Migrate](https://www.prisma.io/docs/orm/prisma-client/deployment/deploy-database-changes-with-prisma-migrate) + [12-Factor XII — Admin processes](https://12factor.net/admin-processes) + [BullMQ — Job Schedulers](https://docs.bullmq.io/guide/job-schedulers) + [NestJS — Standalone applications](https://docs.nestjs.com/standalone-applications) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260308131953/https://www.prisma.io/docs/orm/prisma-client/deployment/deploy-database-changes-with-prisma-migrate
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| `migrate deploy` timing | Prisma docs leave the exact stage platform-dependent (Heroku release-phase example) | Pre-deploy Forgejo Actions one-off job (`docker compose run --rm migrate prisma migrate deploy`); container-boot migrations explicit anti-pattern | Race conditions on multi-replica boot (Prisma Discussion #13809); advisory-lock has 10s timeout; verified Cal.com/Supabase/Sentry pattern |
| Migration rollback | Prisma docs note "Prisma Migrate does not have a down migration tool" | Mandatory expand/contract (Fowler ParallelChange + Stripe online migrations) + forward-only rollback via re-deploy of old app code | Required to make pre-deploy migration safe; intermediate (schema migrated, code not yet rolled) is breakage-prone without expand/contract |
| Cron / scheduled jobs | NestJS docs offer `@nestjs/schedule` as the in-process scheduler | BullMQ JobScheduler default; `@nestjs/schedule` only with explicit per-job idempotent+N-fold-safe justification | `@nestjs/schedule` fires N times on N replicas (no distributed coordination); BullMQ JobScheduler provides exactly-one-pending via Redis-backed dedupe |
| Production seeding | Prisma `db seed` is documented as a generic seed runner | Forbidden in production; reference data via idempotent NestJS standalone scripts | Aligned with vendor framing of `db seed` as dev/test tooling; formalised as explicit prohibition |
| Concurrency | Prisma `migrate deploy` advisory lock | + Forgejo Actions `concurrency: { group: deploy-prod, cancel-in-progress: false }` | Serializes overlapping deploys above the advisory lock; slow migrations would otherwise blow the 10s lock window |

## Artifacts

- Deploy workflow: `.forgejo/workflows/deploy.yml`
- Migration step: the inline `prisma migrate deploy` one-off in the deploy workflow (the `infra/compose/migrate.yml` service + `scripts/admin/migrate-deploy.sh` wrapper are removed per the 2026-06-16 rewrite-over — see §1)
- Standalone scripts: `apps/api/src/scripts/`
- REPL: `apps/api/src/repl.ts`
- BullMQ schedulers: `apps/api/src/jobs/*.scheduler.ts`
- Backup verification: `scripts/verify-backup-recent.sh`
- Read-only PG role bootstrap: `infra/postgres/roles/readonly.sql`
- Runbook: `docs/runbooks/admin-processes.md` (migration deploy procedure, expand/contract recipe, backfill checklist, REPL access, ad-hoc query process)

External sources:

- [12-Factor XII — Admin processes](https://12factor.net/admin-processes)
- [Heroku — Release phase](https://devcenter.heroku.com/articles/release-phase)
- [Kubernetes — Jobs (one-off pattern reference)](https://kubernetes.io/docs/concepts/workloads/controllers/job/)
- [Prisma — Deploying database changes](https://www.prisma.io/docs/orm/prisma-client/deployment/deploy-database-changes-with-prisma-migrate)
- [Prisma — Development and production (advisory locking)](https://www.prisma.io/docs/orm/prisma-migrate/workflows/development-and-production)
- [Prisma — Generating down migrations (forward-only stance)](https://www.prisma.io/docs/orm/prisma-migrate/workflows/generating-down-migrations)
- [Prisma — Customizing migrations (manual SQL escape hatch)](https://www.prisma.io/docs/orm/prisma-migrate/workflows/customizing-migrations)
- [Prisma Discussion #13809 — Migration in Docker production](https://github.com/prisma/prisma/discussions/13809)
- [Prisma Discussion #22712 — Where to run migrate deploy if DB private](https://github.com/prisma/prisma/discussions/22712)
- [NestJS — Standalone applications](https://docs.nestjs.com/standalone-applications)
- [NestJS — REPL recipe](https://docs.nestjs.com/recipes/repl)
- [NestJS — Task scheduling (`@nestjs/schedule`)](https://docs.nestjs.com/techniques/task-scheduling)
- [BullMQ — Job Schedulers](https://docs.bullmq.io/guide/job-schedulers)
- [Docker Compose — services restart policy](https://docs.docker.com/compose/compose-file/05-services/#restart)
- [GitHub Actions — Concurrency](https://docs.github.com/en/actions/using-jobs/using-concurrency)
- [Martin Fowler — ParallelChange (expand/contract)](https://martinfowler.com/bliki/ParallelChange.html)
- [Stripe — Online migrations (4-step pattern)](https://stripe.com/blog/online-migrations)
- [Sentry — Database migrations (deploy vs post-deploy classes)](https://develop.sentry.dev/backend/application-domains/database-migrations/)
- [Cal.com — Self-host database migrations](https://cal.com/docs/self-hosting/database-migrations)
- [Supabase — Database migrations](https://supabase.com/docs/guides/deployment/database-migrations)
- [PostgreSQL — Explicit Locking](https://www.postgresql.org/docs/current/explicit-locking.html)
- [pg-osc (online schema change for Postgres)](https://github.com/shayonj/pg-osc)
- [pgroll (Xata online schema change)](https://github.com/xataio/pgroll)
- [pgaudit (Postgres audit logging)](https://www.pgaudit.org/)
