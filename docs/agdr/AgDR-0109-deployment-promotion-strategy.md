---
id: AgDR-0109
timestamp: 2026-05-06T23:30:00Z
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
  - subject: process
    mechanism: runbook
    invocation: manual
    runbook: fragments/runbooks/deployment-promotion-strategy.md
---

# Two-environment (staging + prod) deployment promotion with manual gate, image immutability via SHA tags, expand/contract migrations, monthly rollback drill

> In the context of a B2B SaaS paved-road needing a deployment promotion strategy between environments, where two-environment with manual gate + immutable image promotion is default, I decided two-env promotion with manual gate and image immutability, to achieve simple promotion with rollback discipline, accepting no canary/multi-env infrastructure overhead.

## Context

- **Deployment promotion vs branching**: GitHub Flow ([AgDR-0016](AgDR-0016-trunk-based-mainline-as-branching-strategy.md)) prescribes "deploy from main" but does NOT prescribe HOW (1 env / 2 envs / N envs / canary / blue-green). This AgDR is the orthogonal deployment concern.
- **Solo-dev constraints**:
 - No on-call team to watch dashboards during deploy
 - Self-hosted (no managed deploy services Heroku/Vercel/Render)
 - Docker Compose single-host orchestration (not Kubernetes canary)
 - AI agents ([AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md)) execute deploys via CI
- **Adversarial-identified failure modes**:
 - Migrations are the actual rollback boss fight (GitHub Oct 2018 24h-degradation, GitLab 2017 db1.cluster wipe)
 - Smoke tests on staging = compliance theatre (Knight Capital $440M passed pre-deploy tests, killed by dormant flag)
 - Manual gate becomes rubber-stamp without justification (10x daily deploys = click-fatigue)
 - Untested rollback = no rollback (Honeycomb postmortems repeatedly cite this)
 - AI agent + auto-deploy = unique 2026 risk class (no human in loop = no veto)
- **Choose Boring Technology framework rigorously applied** ([AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md)):
 - **2-env staging + prod**: median B2B SaaS shape (DigitalOcean, Octopus, Gruntwork, AWS Well-Architected)
 - **Manual approval gate**: native, free, audited (GitHub Environments on GitHub; `workflow_dispatch` on Forgejo)
 - **`docker compose up -d` rolling restart**: documented zero-downtime path for Compose
 - **Forward-only Prisma migrations**: Prisma-team-recommended default
- **Glyph 2024 boundary tokens correctly applied**: zero new ecosystem boundary crossed. Reuses OVH ([AgDR-0101](AgDR-0101-opentofu-as-iac-provisioning-tool.md)) + Docker Compose ([AgDR-0100](AgDR-0100-docker-compose-as-container-orchestration.md)) + Caddy ([AgDR-0103](AgDR-0103-caddy-as-the-edge-reverse-proxy.md)) + Forgejo Actions ([AgDR-0107](AgDR-0107-forgejo-actions-self-hosted-runners-as-cicd-platform.md)) + Prometheus ([AgDR-0123](AgDR-0123-prometheus-as-metrics-collector.md)) + WAL-G ([AgDR-0087](AgDR-0087-wal-g-as-physical-backup-pitr.md)).
- **OLS production reference**: OLS uses `staging`+`main` env-branch pattern (rejected per [AgDR-0016](AgDR-0016-trunk-based-mainline-as-branching-strategy.md)). Paved road inherits the 2-env concept but separates env from branch (deploy from `main` to staging env first, manual promote to prod env).

## Options Considered

### Number of environments

| Option | Pros | Cons |
|--------|------|------|
| **2-env (staging + prod) on SEPARATE OVH VPSes** | Mainstream best practice (Wikipedia, Modern Campus, AWS Well-Architected); kernel/disk/network isolation; mirrors prod for integration testing; Forgejo deploy-environment manual gate; median B2B SaaS shape | Staging data ≠ prod data (mitigated by post-deploy synthetic probes IN PROD); ~€20/mo total cost (prod OVH VPS Elite + staging OVH VPS Comfort) |
| 2-env on SAME VPS (1 host, 2 Compose projects via `-p` + Caddy hostname routing) | Cheapest (no extra VPS); officially documented (Docker Compose production multi-instance via `-p` → isolated networks/volumes); **the default for small / single-server / v0 / 0-user consumers** | Shares the host blast radius (host down = both envs) + resource contention — accepted at v0, **trip-wire to separate VPSes** at paying-users / scale |
| 1-env (deploy direct to prod + feature flags + canary by tenant) | Simpler infra; feature-flag rollback is fastest; Linear-style | **Requires feature flag infrastructure** (no AgDR yet); aggressive testing requirement; risky B2B SaaS without flags |
| 3-env (dev + staging + prod) | Classic enterprise | Solo dev already has localhost = "dev"; cargo-culted; burns McKinley budget |
| N-env (per-PR previews) | Best DX (Vercel/Netlify) | Requires preview orchestrator on Docker Compose; non-trivial Caddy wildcard + Postgres-per-PR |
| Equivalent-hardware staging + prod (e.g., 2× OVH VPS Elite) | True hardware parity (12-Factor X) | ~€40/mo+ — overkill pre-revenue startup; trip wire when enterprise SLA tier |

### Promotion mechanism

| Option | Pros | Cons |
|--------|------|------|
| **Auto-deploy to staging on `main` merge + manual promotion to prod** | Gate = `workflow_dispatch` (Forgejo — no GitHub Environments; that is the GitHub-platform equivalent); AI-agent safety net; mirrors industry pattern | A manual trigger per prod deploy — the human-in-the-loop veto is the point |
| Fully auto on green tests | Zero friction | No AI-agent veto; smoke tests = theatre per Knight Capital; SOC2 audit trail weaker |
| Canary (1% → 10% → 100%) with metrics watch | Safest | Requires traffic-splitting layer + metrics watcher + on-call (we have none) |
| Blue-Green | True zero-downtime, instant rollback | Doubles RAM/CPU on host; Postgres+Valkey can't blue-green; overkill B2B SaaS |
| Manual deploy to prod (gh release create) | Maximum control | Friction kills deploy frequency |

### Rollback strategy

| Option | Pros | Cons |
|--------|------|------|
| **Hierarchical: feature flag (future) → previous image SHA → WAL-G PITR** | Multi-tier; fastest path matches blast radius; documented in runbook | Requires monthly drill to verify still works |
| Re-deploy previous tag only | Simple | Doesn't handle migration-broken state; data loss possible on schema rollback |
| WAL-G PITR primary | Comprehensive | Loses transactions since deploy; B2B SaaS = breach of contract; last-resort only |
| Forward-fix only (no rollback) | Avoids backwards-migration data loss | Slower recovery; not viable for severe outages |

### Migration safety

| Option | Pros | Cons |
|--------|------|------|
| **Forward-only Prisma migrations with expand/contract** (Stripe pattern) | No data loss on rollback; safe schema evolution; CI-enforced | Requires 3-deploy migrations for breaking changes (add nullable → backfill → drop old) |
| Reversible migrations (up/down) | Theoretical rollback | Down-migrations lose data; rarely tested in practice; brittle |
| Forward-only without expand/contract | Simple | Silent data loss on rollback if NOT NULL column added |

## Decision

Chosen: **2-env staging+prod — on **separate VPSes** at team/scale, or **two isolated Docker Compose projects on a single VPS** (`-p ols-staging` / `-p ols`, separate networks+volumes, Caddy hostname routing — Docker's documented project-name isolation pattern) for small / single-server / v0 / 0-user consumers — + a **manual promotion gate** (GitHub Environments on GitHub; on **Forgejo**, which has no Environments feature, a `workflow_dispatch` manual prod-deploy trigger + branch protection per AgDR-0018) + image SHA immutability + forward-only Prisma expand/contract migrations + post-deploy synthetic probes in prod + monthly rollback drill in CI + auto-rollback on Prometheus error-rate spike + hierarchical rollback (flag → SHA → PITR)**, because:

1. **Choose Boring Technology framework rigorously applied** — 2-env is the median B2B SaaS shape (DigitalOcean, Octopus, Gruntwork all converge); a manual promotion gate (GitHub Environments on GitHub; `workflow_dispatch` on Forgejo) is native/free/audited; rolling restart via `docker compose up -d` is the documented zero-downtime Compose path; forward-only Prisma migrations is Prisma-team-recommended default.
2. **Glyph 2024 boundary tokens correctly applied** — zero new ecosystem boundary crossed.
3. **Mandatory implementation properties**: override the obvious recommendation:
 - **AI-agent safety justifies manual gate** (not enterprise theatre — real 2026 risk class)
 - **Image immutability via SHA tags** (never `:latest`; same byte-identical artifact promoted)
 - **Forward-only expand/contract migrations** (CI-enforced; prevents silent data loss on rollback)
 - **Mandatory monthly rollback drill in CI** (untested rollback = no rollback per Honeycomb)
 - **Auto-rollback on Prometheus error-rate spike** (5min watch window, deploy markers + alert rule)
 - **Rollback hierarchy strictly ordered**: feature flag (future) → previous SHA → WAL-G PITR (last resort)
4. **Deferred trip wire to feature-flag-driven 1-env canary** — when feature flag AgDR adopted, migrate to 1-env + canary by tenant ID per recommendation; currently rejected v1 due to absent flag infrastructure.
5. **OLS path (single-VPS v0)** — 1 branch (`main`) + **2 environments on one OVH VPS**: `docker compose -p ols-staging` (auto-deployed on `main` push, `staging.odinlascience.fr`, isolated networks+volumes) and `docker compose -p ols` (prod). Promotion staging→prod = a **`workflow_dispatch` manual trigger** (Forgejo has no GitHub Environments) — the human-in-the-loop veto per AgDR-0157. Trip-wire to **separate VPSes** when blast-radius isolation matters (paying users / second server).
6. **Zero McKinley innovation token spent**.
7. **Eliminations**: 1-env at v1 rejected (requires feature flags AgDR not yet adopted); 3-env rejected (cargo-culted, localhost = dev); per-PR preview envs rejected (non-trivial Caddy wildcard + Postgres-per-PR on single host); fully-auto-on-green rejected (no AI-agent veto + smoke tests theatre); canary rejected (requires traffic-splitting + metrics watcher + on-call); blue-green rejected (single-host Compose Postgres+Valkey can't blue-green; overkill); reversible migrations rejected (down migrations lose data, brittle); forward-only without expand/contract rejected (silent data loss on rollback).
8. **Trade-offs accepted**: at v0, **zero extra cost** (staging = a second Compose project on the existing VPS) + shared host blast radius; ~€5-8/mo only when tripping to a separate staging VPS at scale; manual gate friction (mitigated by the `workflow_dispatch` trigger + optional 10-min auto-promote-on-green fallback + AI-safety justification).

## Consequences

### Adopted principles (industry-standard frameworks)

This AgDR explicitly adopts the following industry principles for deployment:

- **The Twelve-Factor App** ([12factor.net](https://12factor.net)) — particularly:
 - **Factor III** (Config) — environment configuration via env vars, never in code
 - **Factor V** (Build, release, run) — strict separation of build/release/run stages; immutable releases via SHA-tagged Docker images
 - **Factor X** (Dev/prod parity) — keep dev, staging, and prod as similar as possible; at v0 both envs share the same host (true kernel/Docker parity); at scale, mitigated for cost via the "smaller staging VPS" pattern with a documented trip wire to equivalent-hardware
- **Continuous Delivery** principles (Jez Humble + Dave Farley, 2010 book + 2024 updates):
 - Deployment pipeline with automated promotion stages
 - Automate everything (manual gate is for AI-safety, not for routine ops)
 - Build once, deploy many (image SHA immutability — same artifact promoted)
 - Fast feedback (post-deploy synthetic probes within 5min)
- **DORA Four Keys** (Google DevOps Research and Assessment) — measured metrics:
 - **Deployment frequency** — target: multiple per week (paved road default)
 - **Lead time for changes** — target: <1 day from commit to prod
 - **Mean time to recovery (MTTR)** — target: <30min via rollback hierarchy
 - **Change failure rate** — target: <15% (auto-rollback on Prom error spike helps)
- **AWS Well-Architected Reliability Pillar** — adopted patterns:
 - Rolling deployment (Caddy retries during ~2s container restart gap)
 - Auto-rollback on health check / metrics threshold breach
 - Multi-stage deployment with verification gates
- **Google SRE practices** — adopted concepts:
 - Error budgets implicit (auto-rollback when error rate exceeds threshold)
 - Post-deploy synthetic probes ("monitoring as testing")

### Infrastructure (scale-conditional: single-VPS 2-project v0 → separate VPSes at scale)

**Small / single-server / v0 / 0-user (the default, e.g. OLS today)** — both environments on **one OVH VPS** as two isolated Docker Compose projects:

- **`docker compose -p ols-staging`** + **`docker compose -p ols`** — Docker's documented project-name isolation ([docs.docker.com/compose/how-tos/project-name](https://docs.docker.com/compose/how-tos/project-name/): "Compose uses a project name to isolate environments from each other", and explicitly supports "multiple copies of a single environment"): each `-p` project gets its own network + volume + container-name namespace, so the two environments are isolated on the same host.
- **Staging is a fully isolated stack** — its **own** postgres / redis / object-store + volumes (`ols-staging_*`), so deploys and forward-only migrations can be exercised end-to-end **without touching the prod DB**. At v0 (0 users) the goal is safe iteration, not prod-data parity. **Trade-off accepted**: a long-lived isolated staging DB **drifts** from prod over time ([Neon](https://neon.com/blog/why-your-staging-database-never-matches-production) — an isolated clone is "born stale"); fine at 0-user v0, with a trip-wire to ephemeral DB-branching when data-parity testing actually matters.
- **Caddy hostname routing** ([AgDR-0103](AgDR-0103-caddy-as-the-edge-reverse-proxy.md)) — `odinlascience.fr` → prod frontend, `staging.odinlascience.fr` → staging frontend; one edge, two vhosts.
- **Trade-off accepted**: shared host blast radius (host down = both envs) + resource contention — acceptable at v0; this is the explicit **trip wire** to separate VPSes.

**Team / paying-users / scale — separate VPSes per environment** (blast-radius isolation):

- **Production**: OVH VPS sized to prod load (~€15/mo, 4 vCPU 16GB RAM); **Staging**: smaller VPS (~€5-8/mo, 2 vCPU 8GB RAM) — same kernel/Docker version/Compose stack.
- **Trade-off accepted**: staging hardware ≠ prod hardware (smaller staging VPS) — some performance bugs only surface in prod (mitigated by post-deploy synthetic probes IN PROD).
- **Provisioned via OpenTofu** ([AgDR-0101](AgDR-0101-opentofu-as-iac-provisioning-tool.md)) with separate state files per environment; **configured via Ansible** ([AgDR-0102](AgDR-0102-ansible-as-configuration-management.md)) with environment-specific inventories.
- **Trip wire to equivalent-hardware** (staging = prod, e.g. 2× OVH VPS Elite): when an enterprise SLA requires 99.9% uptime + true hardware parity.

### CI/CD pipeline

```yaml
# Conceptual pipeline (not full YAML)
on: push to main
jobs:
 build:
 runs-on: self-hosted
 outputs: { sha-tag: ${{ steps.tag.outputs.sha }} }
 steps:
 - build Docker image, tag :sha-<short>, push to the Forgejo container registry
 deploy-staging:
 needs: build
 # staging: auto-deployed on main push (single-VPS: docker compose -p ols-staging up -d; separate-VPS: SSH staging host)
 steps:
 - docker compose -p ols-staging pull (image :sha-<abc123>)
 - prisma migrate deploy (forward-only; expand step if breaking)
 - docker compose up -d --no-deps app (rolling restart)
 - run /healthz probe (Caddy health_uri keeps requests away)
 - run Playwright smoke (login, CRUD, Stripe webhook stub)
 - if any fail: pipeline stops, no prod promotion
 deploy-prod:
 # prod: triggered by workflow_dispatch (Forgejo has no Environments — manual human gate per AgDR-0018); never auto on push
 steps:
 - manual dispatch (or 10-min auto-promote on green if configured)
 - docker compose -p ols pull (SAME :sha-<abc123> tag — image immutability)
 - prisma migrate deploy
 - docker compose up -d --no-deps app
 - run /healthz probe
 - run synthetic probe suite (5min)
 - monitor Prometheus error_rate for 5min
 - if error_rate > threshold: trigger auto-rollback workflow
```

### Image immutability

- **NEVER `:latest` in prod** — always `:sha-<short>` SHA tag
- **Same byte-identical image** promoted from staging to prod (NOT rebuilt — rebuild = different timestamps + potentially different layers)
- **Forgejo registry retention** keeps last N=30 SHA tags for rollback selection

### Migration policy

- **Forward-only Prisma migrations** — no `down` step
- **Expand/contract pattern** for breaking schema changes (Stripe-style 3-deploy):
 1. Deploy 1: add new column nullable, app writes to BOTH old and new
 2. Deploy 2: backfill data, app reads from new
 3. Deploy 3: drop old column, app reads/writes only new
- **CI-enforced**: lint rule rejects `DROP COLUMN`, `ALTER COLUMN NOT NULL`, `ALTER COLUMN TYPE` unless commit body contains `migration-step: <expand|backfill|contract>` annotation
- **CI-rejected**: any single migration mixing expand + contract (must be separate deploys)

### Rollback hierarchy (strictly ordered)

1. **Feature flag toggle** (DEFERRED — when feature flag AgDR adopted): off-flag in seconds, no code redeploy
2. **Previous image SHA**: re-deploy `:sha-<previous>` via emergency runbook + a Forgejo Action; ~2-3 min downtime
3. **WAL-G PITR** ([AgDR-0087](AgDR-0087-wal-g-as-physical-backup-pitr.md)): full DB restore; **last resort only** — accepts data loss for transactions since restore point; B2B SaaS = breach of contract event

### Mandatory monthly rollback drill

- **Cron job** triggers a Forgejo Actions scheduled workflow 1st of each month: deploy `:sha-<N-1>` to staging → verify `/healthz` + smoke pass → restore current
- **Runbook** in repo `docs/runbooks/rollback.md` documenting steps with screenshots
- **Drill failure** = P1 alert + paved-road template repository update

### Post-deploy synthetic probes IN PROD

- **NOT only on staging** — staging data ≠ prod data; real bugs surface in prod
- **Run for 5 minutes** post-prod-deploy: Playwright smoke against prod canary URLs (login, CRUD, Stripe webhook stub, OAuth callback, MFA flow)
- **Probes route via dedicated `prod-canary.example.com` subdomain** with synthetic test tenant (auto-cleaned daily)

### Auto-rollback on Prometheus error-rate spike

- **Deploy markers** pushed to Prometheus on every deploy (annotation `deploy_id`, `deploy_sha`, `deploy_env`)
- **Alert rule**: `rate(http_request_errors_total[1m]) > 0.05` (5% error rate) for 5min post-deploy
- **Action**: alert triggers a Forgejo Actions revert workflow → re-deploy previous SHA tag automatically
- **Notification**: Telegram bot + email digest to founder

### Caddy configuration

- **`health_uri /healthz`** directive in Caddy reverse_proxy block keeps requests away from a starting container during rolling restart
- **Upstream retries** on connection failure (Caddy default 3 retries with exponential backoff)
- **Graceful drain** via `docker compose stop --timeout 30` (existing requests complete before container kills)

### Deferred trip wires

- **Feature flag adoption** → migrate to 1-env + canary by tenant ID per recommendation (rollback hierarchy step 1 activated)
- **Multi-region deploy** → re-evaluate canary + blue-green
- **Sustained >100 deploys/month** → consider auto-approve-on-green fallback to reduce manual gate friction (preserve AI-safety justification by adding stricter automated tests)
- **B2B enterprise SLA tier requiring zero-downtime** → blue-green migration AgDR

### Re-evaluation triggers

- Manual gate becomes pure rubber-stamp (>50 deploys without single rejection) → strengthen auto-tests + add 10-min auto-promote-on-green
- Migration drill fails repeatedly → re-evaluate forward-only policy
- Cost pressure forces single-VPS → consolidate to 1-env + feature flags

### Migration path if superseded

- 2-env → 1-env + feature flags: documented trip wire; bounded migration via flag service adoption
- Manual gate → auto-canary: requires traffic-splitting layer (Caddy upstream weight or service mesh)
- Forward-only → reversible migrations: anti-pattern, would require AgDR rationale shift

## Baseline & Deviations

**Baseline:** [The Twelve-Factor App (Factors III/V/X)](https://12factor.net) + [Continuous Delivery (Humble & Farley) principles](https://continuousdelivery.com/principles/) + [DORA Four Keys](https://dora.dev/guides/dora-metrics-four-keys/) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260512192847/https://12factor.net/
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Dev/prod parity (12-Factor X) | Keep all environments — including hardware — as similar as possible | Smaller staging VPS (OVH VPS Comfort) vs prod (OVH VPS Elite); same kernel/Docker/Compose versions but reduced resources | B2B SaaS cost trade-off (~€10/mo extra for staging at all); documented trip wire to equivalent-hardware staging when enterprise SLA tier requires it; mitigated by post-deploy synthetic probes in prod |
| Deployment pipeline automation (CD principle) | Automate the entire pipeline end-to-end, eliminate manual gates where safe | Mandatory manual approval gate (`workflow_dispatch` on Forgejo; GitHub Environments on GitHub) between staging and prod | AI-agent safety risk class (AgDR-0157): autonomous agents merging at 3am with green tautological tests; manual gate is the documented human-in-the-loop veto, not enterprise theatre; optional 10-min auto-promote-on-green fallback preserves throughput |
| Rollback strategy (CD principle) | Symmetric reversible deployments (forward + backward via reversible migrations) | Forward-only Prisma migrations with expand/contract pattern; rollback hierarchy (flag → previous image SHA → WAL-G PITR last resort) | Reversible/down migrations lose data in practice (GitHub Oct 2018 incident class); expand/contract is the Stripe-documented production pattern for safe schema evolution under rollback |
| Build, release, run stages (12-Factor V) | Strict separation; immutable release artifacts | SHA-tagged Docker images (`:sha-<short>`) promoted byte-identically from staging to prod; `:latest` forbidden in prod | Aligned with 12-Factor V; the SHA-pinning prohibition is sharper than the baseline (which permits any immutable tag scheme) |

## Artifacts

- This AgDR
- Docker Compose — project names isolate multiple environments/copies on one host: <https://docs.docker.com/compose/how-tos/project-name/>
- Forgejo Actions reference — workflow_dispatch manual trigger (no GitHub Environments equivalent): <https://forgejo.org/docs/latest/user/actions/reference/>
- GitHub Environments + deployment protection rules: <https://docs.github.com/en/actions/deployment/targeting-different-environments/using-environments-for-deployment>
- GitHub Actions deployment workflow patterns: <https://docs.github.com/actions/deployment/about-deployments/deploying-with-github-actions>
- Caddy reverse_proxy health_uri directive: <https://caddyserver.com/docs/caddyfile/directives/reverse_proxy#health_uri>
- Docker Compose zero-downtime deploy guide (Max Countryman): <https://www.maxcountryman.com/articles/zero-downtime-deployments-with-docker-compose>
- CI/CD with Docker + GitHub Actions on a Hetzner host (referenced for the deploy-over-SSH pattern; adapted to OVH + Forgejo Actions here): <https://infocusdata.com/blog/devops/ci-cd-docker-github-actions-hetzner-deployment>
- Prisma Migrations in Production (zero-downtime + rollback): <https://dev.to/whoffagents/prisma-migrations-in-production-zero-downtime-strategies-and-rollback-patterns-3nf1>
- Multi-Environment Best Practices (DigitalOcean): <https://www.digitalocean.com/community/conceptual-articles/best-practices-app-platform-multi-environment>
- Stripe expand/contract migrations pattern: <https://stripe.com/blog/online-migrations>
- Google SRE Book — Postmortem Culture (industry reference on rollback/postmortems): <https://sre.google/sre-book/postmortem-culture/>
- GitHub Oct 2018 incident report: <https://github.blog/2018-10-30-oct21-post-incident-analysis/>
- GitLab 2017 db wipe incident: <https://about.gitlab.com/blog/2017/02/10/postmortem-of-database-outage-of-january-31/>
- Knight Capital $440M loss (smoke tests theatre): <https://en.wikipedia.org/wiki/Knight_Capital_Group#2012_stock_trading_disruption>
- Choose Boring Technology (McKinley 2015): <https://mcfunley.com/choose-boring-technology>
- Glyph 2024 — Against Innovation Tokens: <https://blog.glyph.im/2024/07/against-innovation-tokens.html>
- Related: [AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md) (AI agent safety justifies manual gate), [AgDR-0103](AgDR-0103-caddy-as-the-edge-reverse-proxy.md) (Caddy health_uri + retries), [AgDR-0101](AgDR-0101-opentofu-as-iac-provisioning-tool.md) (OpenTofu provisions both VPSes), [AgDR-0099](AgDR-0099-docker-as-container-runtime.md) (Docker images SHA-tagged), [AgDR-0100](AgDR-0100-docker-compose-as-container-orchestration.md) (rolling restart pattern), [AgDR-0102](AgDR-0102-ansible-as-configuration-management.md) (Ansible env-specific inventories), [AgDR-0107](AgDR-0107-forgejo-actions-self-hosted-runners-as-cicd-platform.md) (deploy workflows + `workflow_dispatch` promotion gate), [AgDR-0123](AgDR-0123-prometheus-as-metrics-collector.md) (deploy markers + error-rate alert), [AgDR-0124](AgDR-0124-grafana-as-dashboards-and-alerting.md) (alerting), [AgDR-0087](AgDR-0087-wal-g-as-physical-backup-pitr.md) (PITR last-resort rollback), [AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md) (boring_choice framework), [AgDR-0016](AgDR-0016-trunk-based-mainline-as-branching-strategy.md) (branching = orthogonal concern; deploy from main)
- OLS reference: OLS lines 198-207 — OLS uses staging→main env-branch pattern (anti-pattern per AgDR-0016); paved road inherits 2-env concept but separates env from branch (deploy from `main` to staging env first via auto, then manual promote to prod env via `workflow_dispatch` on Forgejo).
