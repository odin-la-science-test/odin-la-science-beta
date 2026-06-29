---
id: AgDR-0126
timestamp: 2026-05-06T02:00:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: MIT
license_osi: true
cost_model: free-self-host
boring_choice: forced-move
synthesis_kind: standard-adoption
operational_surface:
  - tool: glitchtip
    locator: "GlitchTip — project issues feed (unresolved)"
    inspect: "new or unresolved error groups; error-rate spikes"
verifications:
  - subject: deployment
    mechanism: script
    invocation: automated
    script: scripts/fitness/check-deployed-image.ts
    expect: { image_contains: 'glitchtip/glitchtip' }
---

# GlitchTip as the application error tracking backend

> In the context of a self-hosted OVH paved-road needing application error tracking, where GlitchTip is the FOSS Sentry-compatible backend avoiding Sentry's FSL non-OSI license, I decided GlitchTip as the error tracking backend, to achieve Sentry SDK compatibility + OSS license + self-host, accepting GlitchTip's smaller community.

## Context

- **Logs alone are insufficient** for application error debugging at scale: Loki ([AgDR-0125](AgDR-0125-loki-as-logs-aggregator.md)) tells us *that* an error happened, but extracting `(source file, line number, user ID, release version, browser, breadcrumb chain of user actions before the crash)` from raw log lines is impractical. A dedicated error tracking tool aggregates errors by fingerprint, deduplicates, surfaces regressions per release, and ties production minified JS errors back to original source lines via source maps.
- **Frontend stack**: React 19 + TypeScript + Vite ([AgDR-0041](AgDR-0041-react-as-frontend-framework.md), [AgDR-0024](AgDR-0024-vite-as-frontend-bundler.md), [AgDR-0008](AgDR-0008-typescript-strict-as-the-language.md)) — production bundle is minified, so source maps must be uploaded to the error tracker for symbolication.
- **Backend stack**: NestJS 11 + Express + TypeScript ([AgDR-0064](AgDR-0064-nestjs-with-express-adapter-as-backend-framework.md), [AgDR-0008](AgDR-0008-typescript-strict-as-the-language.md)) — TS source maps + node stack traces with originating request context (correlation ID, user, route, params).
- **OLS in production** does not have an error tracker deployed — currently relies on `pino` JSON logs aggregated nowhere centralized (see [AgDR-0125](AgDR-0125-loki-as-logs-aggregator.md) context). This AgDR introduces error tracking as a paved-road default; OLS can adopt later by deploying GlitchTip and adding the `@sentry/react` + `@sentry/nestjs` SDKs (low-friction).
- **Trajectory RGPD now / SOC2 in 24 months**: error tracking is expected operational evidence — auditors look for "when an error occurred in prod, who detected it, how fast, what was the user impact, what was the fix". A dedicated tool with retained event history + per-release regression tracking + alerting hooks is the path of least resistance.
- 2026 ecosystem signals (cross-checked):
 - **GlitchTip** = MIT (OSI-approved). Re-uses the official Sentry SDKs via DSN swap → React + NestJS supported through `@sentry/react` and `@sentry/nestjs` directly. 4-container Compose (web + Celery worker + Postgres + Redis/Valkey), or all-in-one mode collapses to a single container without Redis (256 MB RAM nominal). Source maps supported since 1.12, artifact-bundle/debug-id since 4.2, performance + spans + logs since 6.x. Active 2026 releases: 5.0 (May 2025), 6.0 (Feb 2026), 6.1 (Mar 2026). First-class Grafana datasource via the Sentry plugin pointed at the GlitchTip URL.
 - **Sentry self-hosted** = official reference implementation, best-in-class SDKs and source map support. **Functional Source License (FSL-1.1-Apache-2.0) since 2024** — non-OSI, internal use is fine but you may NOT offer it as a hosted service or compete with Sentry. Reverts to Apache-2.0 after 2 years per release. **Footprint: 16 GB RAM + 16 GB swap minimum, 32 GB recommended**, 20+ Compose services, fragile upgrades.
 - **Bugsink** = AGPL-3.0 (OSI). Single container, no Redis/queue, designed to run on a $5 OVH box (~1-2 GB RAM). Reuses Sentry SDKs via DSN swap. No session replay, no tracing/spans, no profiling — out of scope by design. Solo maintainer signal, no public adopter case studies, no Grafana datasource (webhook alerts only). GDPR-pitched explicitly. **AGPL on a B2B SaaS backend = footgun risk if any code links it (legal review needed)**.
 - **Highlight.io** = Apache-2.0, but the vendor itself flags self-host as **not production-grade** above 10k sessions/mo or 50k errors/mo, "not resilient to outage or upgrades". Enterprise self-host starts at $3k/month → disqualified.
 - **HyperDX** = MIT, OTel-native, ClickHouse-backed, includes session replay (rrweb-based). **Acquired by ClickHouse March 2025** — long-term self-host trajectory unclear (now packaged as ClickStack in CH Cloud). Not Sentry-SDK compatible — migration cost if you ever swap. Min 4 GB RAM / 2 cores for testing per docs, ClickHouse footprint not pinned in production.
 - **OpenObserve** = AGPL OSS core + enterprise license above 50 GB/day. RUM with session replay, but open issues in 2025 on session replay blank screens / click-to-replay failures. Error-tracking story shallower than dedicated tools.
 - **Apache SkyWalking** = Apache-2.0 ASF, but APM-shaped, no documented JS source-map symbolication pipeline, breadcrumbs / user context model is APM-shaped (not Sentry-shaped), no session replay. Wrong fit for "what crashed in prod JS".
 - **SigNoz / Uptrace** = OTel-native observability platforms; error tracking is a side-effect of exception spans, no source maps, no replay. Wrong scope.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **GlitchTip** | MIT (OSI); reuses official Sentry SDKs (`@sentry/react`, `@sentry/nestjs`) via DSN swap → portable; 256-512 MB RAM all-in-one or 4-container Compose; source maps + breadcrumbs + user context + release tagging via mature Sentry SDK; first-class Grafana datasource (Sentry plugin pointed at GlitchTip URL); active 2026 releases (6.0, 6.1) closing the gap on perf + spans + logs | No session replay (events accepted but silently dropped); some alert/mute behavior bugs reported; smaller adopter footprint than Sentry (~12 known companies on TheirStack vs Sentry's massive base) |
| Sentry self-hosted | Reference implementation; richest SDKs and source map support; battle-tested by huge adopters; full session replay + perf + profiling | **FSL-1.1-Apache-2.0 since 2024 = non-OSI** (clash with self-hosted OSI-only posture, restricts future commercial offerings derived from it); **16-32 GB RAM minimum** = eats >1/3 of VPS budget alone; 20+ Compose services, fragile upgrades = real SRE workload |
| Bugsink | AGPL-3.0 (OSI); minimal footprint (~1-2 GB RAM, $5 box capable); single container; reuses Sentry SDKs (portable); GDPR-pitched explicitly | AGPL on a B2B SaaS backend = legal review needed before SOC2 (does any code path link it?); solo maintainer = sustainability signal weaker; no Grafana datasource (webhook alerts only); explicitly no session replay / no tracing / no profiling — narrowest scope |
| Highlight.io | Apache-2.0; full session replay; rich UX | **Vendor-disqualified** for self-host above 10k sessions/mo or 50k errors/mo; enterprise self-host $3k/month |
| HyperDX | MIT; full session replay; OTel-native; ClickHouse backend powerful | **ClickHouse acquisition March 2025** = trajectory unclear; not Sentry-SDK compatible (migration cost); ClickHouse alone often >2 GB RAM steady-state; no NestJS-specific SDK; own UI parallel to Grafana (context switch) |
| OpenObserve | AGPL + enterprise gate at 50GB/day; OTel + RUM | RUM session replay buggy in 2025 issues; error tracking shallow vs dedicated tools |
| Apache SkyWalking | Apache-2.0 ASF, mature APM | No documented JS source-map symbolication; APM-shaped breadcrumbs (wrong shape for error tracking) |
| SigNoz / Uptrace | OTel-native, all-in-one observability | Error tracking is a side feature, no source maps, no replay; replaces Prometheus + Grafana scope |
| Datadog Errors / Sentry SaaS / Rollbar SaaS / Bugsnag SaaS | Managed, batteries-included | SaaS / vendor lock-in / payant — clash with self-hosted posture |

## Decision

Chosen: **GlitchTip**, because (1) **MIT license is fully OSI-aligned** with our self-hosted posture and imposes no future restriction on what we build on top; (2) **reuses the official Sentry SDKs via DSN swap** — `@sentry/react` for the frontend (source maps, breadcrumbs, user context, release tagging, environment tagging via the most mature error-tracking SDK in the JS ecosystem), `@sentry/nestjs` for the backend (request context, user attribution, exception filters, transaction-level instrumentation) — and this means **portability is preserved**: if GlitchTip stalls in 2027 we change one DSN URL and ship to Bugsink or Sentry SaaS without touching application code; (3) **footprint is negligible** (256-512 MB RAM in all-in-one mode against our 46 GB VPS budget) — no resource-vs-feature trade-off forced; (4) **first-class Grafana datasource** via the official Sentry plugin pointed at the GlitchTip URL → error trends and rates queryable / dashboarded / alertable in the same Grafana single-pane-of-glass as metrics ([AgDR-0123](AgDR-0123-prometheus-as-metrics-collector.md)) and logs ([AgDR-0125](AgDR-0125-loki-as-logs-aggregator.md)); (5) **active 2026 development** (5.0 May 2025, 6.0 Feb 2026, 6.1 Mar 2026) closing gaps on perf + spans + logs + MCP — project is alive, not abandoned; (6) **Sentry self-hosted eliminated** by FSL non-OSI license + 16-32 GB RAM disproportionate footprint + 20-service Compose fragility; (7) **Bugsink eliminated as default but kept as fallback** — strong runner-up but AGPL legal review burden + solo maintainer risk + no Grafana datasource; (8) **Highlight / HyperDX / OpenObserve / SkyWalking / SigNoz eliminated** by vendor disqualification, post-acquisition uncertainty, license gating, or wrong shape (APM/observability-platform vs dedicated error tracker); (9) **trade-off accepted: no session replay** — sufficient for stack-trace-based debugging, regression tracking per release, and SOC2 audit evidence, insufficient for support-ticket reproduction (where you need to *see* what the user did) — re-evaluation triggered if support workflow demands it.

This AgDR fixes the **error tracking backend** and **the SDKs** (`@sentry/react` for the frontend, `@sentry/nestjs` for the backend, both pointed at the self-hosted GlitchTip DSN). Detailed configuration (sample rate, environment / release tagging, ignore lists, integrations, source map upload via `sentry-cli` in CI, breadcrumb redaction of sensitive data, alerting rules in GlitchTip + Grafana datasource provisioning) follows the **official GlitchTip and Sentry SDK documentation** at implementation time.

## Consequences

- All paved-road projects use **GlitchTip** (current stable major) as the canonical error tracking backend, deployed in **all-in-one Docker mode** by default (single container, no Redis/Celery worker — collapses to ~256 MB RAM). Multi-container mode is reserved for projects exceeding ~1M events/month.
- **Frontend SDK** = `@sentry/react` (current stable major) + `@sentry/vite-plugin` for source map upload, pointed at the self-hosted GlitchTip DSN.
- **Backend SDK** = `@sentry/nestjs` (current stable major) — auto-instruments NestJS exception filters, integrates with the request context, captures unhandled exceptions and tagged errors.
- **Source maps** are uploaded **at CI build time** via `@sentry/vite-plugin` and `sentry-cli` (despite the name, both work against GlitchTip via the GlitchTip URL configured as the Sentry endpoint) — production stack traces are symbolicated to original `.tsx` / `.ts` lines. Source maps are NOT shipped to the public CDN (only uploaded to the error tracker).
- **Release tagging** is wired to the Git commit SHA via CI env vars → regression detection per release, "first seen in" + "regression in" markers in the GlitchTip UI.
- **Environment tagging** = `production` / `staging` / `development` per project — never mix environments in the same project.
- **User context** (`Sentry.setUser({ id, email })`) is set after auth in both front and back, with **email kept off in `production` for RGPD by default** (only `id`); enable email per-project if GDPR DPIA approves.
- **Breadcrumb redaction**: sensitive request fields (`password`, `token`, `cookie`, `authorization`) scrubbed in `beforeBreadcrumb` / `beforeSend` hooks, mirroring the `pino` redaction pattern in OLS.
- **Sampling**: errors at 100%, performance traces (if used) at low rate (5-10%) — error events are cheap, perf traces fan out fast.
- **Hardening**: GlitchTip web UI gated behind Caddy edge ([AgDR-0103](AgDR-0103-caddy-as-the-edge-reverse-proxy.md)) with Basic auth or Passport ([AgDR-0066](AgDR-0066-passport-as-the-auth-library.md)) integration on a dedicated subdomain (e.g. `errors.<domain>`); ingest endpoint (`/api/<projectId>/store/`) gated by DSN secret only (standard Sentry-SDK pattern).
- **Grafana datasource** = official Sentry plugin pointed at the GlitchTip URL + auth token → error rate dashboards, regression alerting in Grafana Alerting ([AgDR-0124](AgDR-0124-grafana-as-dashboards-and-alerting.md)) cross-correlated with metrics and logs.
- **Detailed configuration** follows the **official GlitchTip and Sentry SDK documentation** at implementation time.
- **Re-evaluation triggers** for moving to HyperDX / Bugsink / Sentry SaaS:
 - **Session replay becomes a hard requirement** (support tickets impossible to reproduce from stack trace alone) → re-evaluate **HyperDX** (MIT, replay native) once ClickStack's self-host trajectory is confirmed stable, or accept Sentry SaaS-EU
 - **GlitchTip releases stall** (no minor release in >6 months) or critical source-map bugs remain unfixed → fall back to **Bugsink** (same Sentry SDK compatibility, lighter footprint, AGPL legal review at that point)
 - **SOC2 audit demands a vendor with SLA / commercial entity** → buy GlitchTip's $15/user enterprise support tier, or move to Sentry SaaS-EU and accept the SaaS dependency for that one component
 - **Trace volume justifies consolidating onto ClickHouse** for the whole observability stack → reconsider HyperDX as part of a broader stack migration
- **Migration path** if superseded: zero application code changes — the Sentry SDK envelope is a wire format, swap the DSN URL to point at the new backend (Bugsink, Sentry SaaS, HyperDX with adapter, etc.). Source map upload tooling is `sentry-cli`-compatible across most Sentry-SDK-compatible backends.
- **Standalone `docker-compose.observability.yml` removed (rewrite-over 2026-06-16).** The canonical monitoring stack (Prometheus/Grafana/Loki/Tempo + GlitchTip) is the one **embedded in the main `docker-compose.yml`** — the file CI actually deploys, hardened with `requirepass`, shared-Postgres GlitchTip ([AgDR-0210](AgDR-0210-co-located-service-databases-on-shared-postgres-self-healing-init-and-all-db-backup.md)), `paved-road.keep` data-protection labels ([AgDR-0195](AgDR-0195-systemd-timer-for-periodic-docker-volume-and-image-prune.md)) and resource limits. The separate `templates/deploy/compose/docker-compose.observability.yml` was a redundant, divergent, **weaker** duplicate (no `requirepass` → fails [AgDR-0091](AgDR-0091-valkey-as-in-memory-store.md); a separate glitchtip-db → violates AgDR-0210; no `paved-road.keep` → prune-deletable; no network declared → non-functional), deployed by nothing. It is deleted in spr (template) + re-synced into OLS; the stale `deploy/AGENTS.md` mention of a "live split stack" is corrected. The `check-deployed-image.ts` verification (above) confirms GlitchTip runs in the embedded stack — a stronger check than hash-pinning a churn-prone compose file.

## Baseline & Deviations

**Baseline:** [GlitchTip documentation](https://glitchtip.com/documentation/) + [Sentry SDK for React](https://docs.sentry.io/platforms/javascript/guides/react/) + [Sentry SDK for NestJS](https://docs.sentry.io/platforms/javascript/guides/nestjs/) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260506000852/https://glitchtip.com/documentation/
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Deployment mode | GlitchTip docs document both 4-container Compose (web + Celery worker + Postgres + Redis) and all-in-one mode | All-in-one Docker mode by default; multi-container only for projects exceeding ~1M events/month | Minimizes footprint on small VPS; vendor leaves the choice to operator |
| User context | Sentry SDK docs show `setUser({ id, email, ip_address })` as the default integration pattern | Email kept off in `production` by default; only `id` (DPIA required to enable email) | RGPD minimisation principle — vendor pattern leaks PII into the error tracker by default |
| Source map handling | Sentry docs allow source maps inline, public CDN, or upload to tracker | Uploaded at CI build time via `@sentry/vite-plugin` / `sentry-cli`; never shipped to public CDN | Prevents source map leakage; vendor accepts public hosting as a valid option |
| Sampling | Sentry SDK docs default `tracesSampleRate: 1.0` (100% performance traces) | Errors 100%, performance traces 5-10% | 100% performance traces fan out fast and overwhelm small self-host instances |
| Web UI exposure | GlitchTip docs leave UI auth to operator (default = no extra protection beyond app login) | UI gated behind Caddy edge with Basic auth or Passport integration on dedicated subdomain | Defense in depth on a tool that holds production stack traces; vendor leaves this to operator |
| Breadcrumb redaction | Sentry SDK docs offer `beforeBreadcrumb` / `beforeSend` hooks but ship no default redaction list | Mandatory redaction of `password` / `token` / `cookie` / `authorization` in `beforeBreadcrumb` / `beforeSend` | Mirrors pino redaction in NestJS; vendor leaves redaction to operator and the default is unsafe |

## Artifacts

- This AgDR
- GlitchTip official site: <https://glitchtip.com>
- GlitchTip docs: <https://glitchtip.com/documentation/>
- GlitchTip integrations (Grafana datasource): <https://glitchtip.com/documentation/integrations/>
- Sentry SDK (`@sentry/react`): <https://docs.sentry.io/platforms/javascript/guides/react/>
- Sentry SDK (`@sentry/nestjs`): <https://docs.sentry.io/platforms/javascript/guides/nestjs/>
- Bugsink (fallback supersede target): <https://www.bugsink.com>
- HyperDX (replay supersede target): <https://hyperdx.io>
- OLS reference: OLS line 86 (`nestjs-pino` redaction pattern — mirrored in `beforeBreadcrumb` / `beforeSend` hooks)
- Companion decisions: [AgDR-0123](AgDR-0123-prometheus-as-metrics-collector.md) (metrics), [AgDR-0124](AgDR-0124-grafana-as-dashboards-and-alerting.md) (visualization + alerting), [AgDR-0125](AgDR-0125-loki-as-logs-aggregator.md) (logs)
- 2026 comparative sources:
 - <https://www.bugsink.com/blog/glitchtip-vs-sentry-vs-bugsink/>
 - <https://blog.sentry.io/introducing-the-functional-source-license-freedom-without-free-riding/>
 - <https://open.sentry.io/licensing/>
 - <https://www.highlight.io/docs/general/company/open-source/hosting/self-host-hobby>
 - <https://clickhouse.com/blog/clickhouse-acquires-hyperdx-the-future-of-open-source-observability>
 - <https://signoz.io/comparisons/sentry-alternatives/>
