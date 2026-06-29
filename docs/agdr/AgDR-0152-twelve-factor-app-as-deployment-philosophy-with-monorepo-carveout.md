---
id: AgDR-0152
timestamp: 2026-05-07T19:00:00Z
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
    mechanism: runbook
    invocation: manual
    runbook: fragments/runbooks/twelve-factor-app-as-deployment-philosophy-with-monorepo-carveout.md
---

# 12-Factor App as the deployment philosophy umbrella (with monorepo Factor I deviation explicitly acknowledged)

> In the context of a B2B SaaS paved-road needing a deployment philosophy, where 12-Factor App is cloud-native deployment philosophy with a documented monorepo carveout, I decided 12-Factor App with monorepo Factor I carveout as the deployment philosophy umbrella, to achieve 12-factor discipline plus monorepo pragmatism, accepting Factor I deviation explicit.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Adopt 12-Factor as umbrella + acknowledge Factor I monorepo deviation + reference 4 sub-AgDRs** | Industry-standard incumbent (AWS/Microsoft/GCP/Heroku endorse 2024-2026); 2024 open-source governance defuses "Heroku-only" objection; intellectually honest about Factor I conflict; 4 sub-AgDRs cover non-trivial enforcement; Hoffman 15-Factor extras already satisfied (cross-validation) | Umbrella risks doc-art (mitigated by concrete mapping + deviation acknowledgment) |
| Adopt 15-Factor (12 + Hoffman's API First + Telemetry + Auth) as branding | Microsoft-canonical | All 3 extras already satisfied by existing AgDRs (0024 + 0074 + 0025+0058); new branding adds zero enforcement |
| Adopt 16-Factor Google (12 + Prompts as Code + State as Service + Obs Non-Det + Trust & Safety) | AI-era applicable IF in-app AI features adopted | 1 author + 1 vendor; zero third-party endorsement; tightly coupled Google Cloud; no in-app AI features in current paved road v1 |
| Skip umbrella, write only 4 sub-AgDRs | Minimal, no doc-art | Loses the Factor I deviation acknowledgment + 15/16-Factor positioning + cross-validation mapping |
| Adopt 12-Factor as binding compliance | Strictly aligned with manifesto | Forces polyrepo per Microsoft strict reformulation, contradicts AgDR-0020 monorepo |
| Reject 12-Factor entirely as outdated | Honest about 2017 text | No competing canonical replacement; AWS/Microsoft/GCP/Heroku all still cite it as foundational |

## Decision

Adopt 12-Factor App as the deployment philosophy umbrella (paved road v1) **because** it is the only methodology endorsed by all three hyperscalers in 2024-2026 primary docs AND was open-sourced November 2024 under multi-vendor governance (Salesforce/Heroku, with multi-org maintainers), making it a living industry-maintained standard rather than a frozen vendor artifact; AND because intellectually honest acknowledgment of the Factor I monorepo deviation is more useful than silent violation (which is what every verified B2B SaaS monorepo adopter currently does):

### Adoption rationale

1. **12-Factor canonical**: https://12factor.net (Wiggins/Heroku, last revised 2017).
2. **Open-source governance since November 2024**: https://12factor.net/blog/open-source-announcement + https://github.com/twelve-factor/twelve-factor (open-sourced by Salesforce/Heroku; multi-org maintainers per the repo's GOVERNANCE.md + MAINTAINERS.md).
3. **Hyperscaler endorsement 2024-2026**:
 - AWS: https://aws.amazon.com/blogs/architecture/realizing-twelve-factors-with-the-aws-well-architected-framework/ (Feb 2025)
 - Microsoft.NET cloud-native: https://learn.microsoft.com/en-us/dotnet/architecture/cloud-native/definition (updated July 2025)
 - Google Cloud: https://cloud.google.com/architecture/twelve-factor-app-development-on-gcp + extension https://cloud.google.com/transform/from-the-twelve-to-sixteen-factor-app (Oct 2025)
 - Heroku: https://devcenter.heroku.com/articles/architecting-apps (refreshed Jan 2026)

### Factor coverage mapping

| Factor | Status | Covered by |
|--------|--------|------------|
| **I Codebase** | **DEVIATION acknowledged** (intent followed, literal text deviated) | [AgDR-0020](AgDR-0020-monorepo-with-pnpm-workspaces-as-the-repo-strategy.md) monorepo + [AgDR-0021](AgDR-0021-monorepo-organization-folder-structure-naming-and-package-boundaries.md) organization. Per-app build pipelines (Turborepo) + lockfile-pinned `workspace:*` deps satisfy the *intent* (1 deployable artifact traceable to 1 versioned source) while deviating from the literal 2017 text (1 Git repo per app) |
| II Dependencies | ✅ Covered | [AgDR-0019](AgDR-0019-pnpm-as-package-manager.md) pnpm + lockfile |
| **III Config** | ⏳ Sub-AgDR | **AgDR-0069** Configuration management (env-only + `@nestjs/config` + Zod validation) |
| IV Backing services | ✅ Covered | [AgDR-0083](AgDR-0083-postgresql-as-the-canonical-database.md) Postgres + [AgDR-0091](AgDR-0091-valkey-as-in-memory-store.md) Valkey |
| V Build/release/run | ✅ Covered | [AgDR-0099](AgDR-0099-docker-as-container-runtime.md) Docker + [AgDR-0107](AgDR-0107-forgejo-actions-self-hosted-runners-as-cicd-platform.md) GH Actions |
| VI Stateless | ✅ Covered | [AgDR-0066](AgDR-0066-passport-as-the-auth-library.md) Passport (JWT-only stateless sessions in httpOnly cookies, 15min access + 7d refresh) + [AgDR-0083](AgDR-0083-postgresql-as-the-canonical-database.md) Postgres (persistent state) + [AgDR-0091](AgDR-0091-valkey-as-in-memory-store.md) Valkey (cache, rate limit counters, ephemeral state) + [AgDR-0105](AgDR-0105-ovhcloud-secret-manager-as-secrets-management.md) OVH Secret Manager (secrets state). No in-memory app state between requests; no file system writes in app containers. |
| VII Port binding | ✅ Covered | [AgDR-0064](AgDR-0064-nestjs-with-express-adapter-as-backend-framework.md) NestJS exposes port + [AgDR-0103](AgDR-0103-caddy-as-the-edge-reverse-proxy.md) Caddy reverse proxy |
| VIII Concurrency | ✅ Covered | [AgDR-0100](AgDR-0100-docker-compose-as-container-orchestration.md) Docker Compose replicas (horizontal scaling) |
| **IX Disposability** | ⏳ Sub-AgDR | **AgDR-0070** Graceful shutdown + NestJS `enableShutdownHooks` + SIGTERM |
| X Dev/prod parity | ✅ Covered | [AgDR-0100](AgDR-0100-docker-compose-as-container-orchestration.md) + [AgDR-0150](AgDR-0150-devcontainer-and-mise-as-reproducible-dev-environment.md): same pinned backing-service images (Postgres/Valkey/object store) dev↔prod via Docker Compose + a reproducible toolchain (devcontainer + mise), keeping the time/personnel/tools gaps small per the [canonical Factor X](https://12factor.net/dev-prod-parity). The active dev loop runs via hot-reload (`nest start --watch` / Vite), **not** the baked prod image — Factor X targets *small gaps*, not an identical artifact during editing. |
| XI Logs as event streams | ✅ Covered | [AgDR-0128](AgDR-0128-pino-as-logging-stack.md) Pino stdout + [AgDR-0129](AgDR-0129-opentelemetry-sdk-setup-via-alloy.md) OpenTelemetry collection |
| **XII Admin processes** | ⏳ Sub-AgDR | **AgDR-0071** Admin processes (Prisma migrate as one-off, no `/admin/migrate` endpoint) |

### Hoffman 15-Factor extras (Microsoft-canonical) — already satisfied

| Extra Factor | Already covered by |
|--------------|-------------------|
| XIII API First | [AgDR-0075](AgDR-0075-rest-openapi-zod-driven-as-api-style.md) REST OpenAPI Zod-driven (contract-first) |
| XIV Telemetry | [AgDR-0129](AgDR-0129-opentelemetry-sdk-setup-via-alloy.md) OpenTelemetry + Grafana stack |
| XV Authentication & Authorization | [AgDR-0066](AgDR-0066-passport-as-the-auth-library.md) Passport + [AgDR-0135](AgDR-0135-casl-postgres-rls-as-authorization-stack.md) CASL + RLS multi-tenant |

→ Paved road already aligns with Microsoft-canonical 15-Factor without new branding.

### Google 16-Factor (Oct 2025 AI-era) — NOT adopted v1, trip wire documented

Factors XIII Prompts as Code, XIV State as a Service, XV Observability for Non-Determinism, XVI Trust & Safety by Design = AI-specific. Currently paved road has dev tooling LLM use ([AgDR-0173](AgDR-0173-trusted-sources-for-llm-evaluation.md), [AgDR-0174](AgDR-0174-anthropic-direct-and-openrouter-with-litellm-proxy-as-llm-provider-stack.md), [AgDR-0175](AgDR-0175-pr-agent-oss-as-ai-pr-reviewer-with-warn-only-default.md)) but NO customer-facing in-app AI features. **Trip wire**: revisit 16-Factor adoption when paved road adds customer-facing in-app AI features (chat assistant, summarization, AI agents).

### Trip wires documented

- **Customer-facing in-app AI features** added → revisit Google 16-Factor adoption (XIII-XVI).
- **`twelve-factor/twelve-factor next` branch v2 published** → revisit Factor I monorepo reading if community v2 codifies "codebase = deployable artifact" interpretation.
- **Microsoft / AWS / GCP publish updated 12-Factor reference** → re-align if material changes.

## Consequences

### Concrete impact

- **No infrastructure change**: this AgDR is a mapping + acknowledgment + reference document; zero new tools.
- **3 sub-AgDRs scheduled** to decide non-trivial enforcement (Config, Disposability, Admin). Stateless (Factor VI) is already covered by AgDR-0066 + 0018 + 0043 + 0033 — no separate sub-AgDR needed.
- **Factor I deviation written into the paved road** rather than silently violated.
- **15-Factor cross-validation**: Microsoft-canonical extras (API First / Telemetry / Auth) confirmed already covered.
- **16-Factor deferred** with explicit trip wire.

### Token budget

McKinley innovation tokens spent: **0**. This AgDR is meta-documentation referencing existing AgDRs + standards; zero new infrastructure, zero new vendor, zero new boundary token.

## Baseline & Deviations

**Baseline:** [The Twelve-Factor App (Wiggins/Heroku, last revised 2017)](https://12factor.net) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260512192847/https://12factor.net/
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Factor I — Codebase | "One codebase tracked in revision control, many deploys"; "Multiple apps sharing the same code is a violation of twelve-factor" | Single monorepo with per-app build artifacts (Turborepo per-app pipelines + lockfile-pinned `workspace:*` deps) — follow *intent* (1 deployable artifact traceable to 1 versioned source) not literal text | Verified 9/9 single-product B2B SaaS adopter signal + Block/Proton/Opaque/Aha! one-way migrations TO monorepo; intellectually honest deviation rather than silent violation |
| Factor XII — Admin processes | "Run admin/management tasks as one-off processes... in an identical environment as the regular long-running processes of the app" | Pre-deploy Forgejo Actions one-off job (`docker compose run --rm migrate prisma migrate deploy`) + NestJS standalone application context for backfills/REPL — explicit anti-patterns for `/admin/*` HTTP endpoints and at-boot migrations | Sharper than baseline; AgDR-0071 codifies the modern pattern (verified Cal.com / Supabase / Sentry / Heroku release phase) |
| Hoffman 15-Factor extras (XIII API First, XIV Telemetry, XV Auth) | Microsoft-canonical extension to 12-Factor | Already satisfied by existing AgDRs (0024 / 0074 / 0025+0058); not re-branded | Cross-validation only — adopting "15-Factor" branding adds no enforcement |
| Google 16-Factor (AI-era) | GCP-published extension Oct 2025 | Not adopted v1 — trip wire when customer-facing in-app AI features added | Single-author + single-vendor signal; tightly coupled to Google Cloud surface; out of scope until in-app AI features are paved-road |

## Artifacts

- This AgDR (umbrella mapping + Factor I deviation acknowledgment + 15/16-Factor positioning).
- 3 sub-AgDRs scheduled: 0069 Config, 0070 Disposability, 0071 Admin. (Factor VI Stateless already covered by AgDR-0066 + 0018 + 0043 + 0033 — no separate sub-AgDR needed.)

External sources:

- [The Twelve-Factor App (Wiggins/Heroku, 2011, last revised 2017)](https://12factor.net)
- [Twelve-Factor open-source announcement (Nov 2024)](https://12factor.net/blog/open-source-announcement)
- [Heroku open-sources Twelve-Factor (Nov 2024)](https://www.heroku.com/blog/heroku-open-sources-twelve-factor-app-definition/)
- [twelve-factor/twelve-factor GitHub (community v2 fork)](https://github.com/twelve-factor/twelve-factor)
- [Heroku — Architecting Applications (refreshed Jan 2026)](https://devcenter.heroku.com/articles/architecting-apps)
- [AWS — Realizing Twelve-Factors with Well-Architected (Feb 2025)](https://aws.amazon.com/blogs/architecture/realizing-twelve-factors-with-the-aws-well-architected-framework/)
- [AWS — Twelve-Factor on ECS/Fargate](https://aws.amazon.com/blogs/containers/developing-twelve-factor-apps-using-amazon-ecs-and-aws-fargate/)
- [AWS — Twelve-Factor for Serverless](https://aws.amazon.com/blogs/compute/applying-the-twelve-factor-app-methodology-to-serverless-applications/)
- [Microsoft.NET — Cloud Native Definition (updated July 2025; reproduces 12 + 3 Hoffman extras = 15-Factor)](https://learn.microsoft.com/en-us/dotnet/architecture/cloud-native/definition)
- [Google Cloud — Twelve-Factor App Development on GCP](https://cloud.google.com/architecture/twelve-factor-app-development-on-gcp)
- [Google Cloud — From Twelve to Sixteen-Factor App (Kunal Kumar Gupta, Oct 2025; AI-era extension; not adopted v1)](https://cloud.google.com/transform/from-the-twelve-to-sixteen-factor-app)
- [Beyond the Twelve-Factor App (Hoffman, O'Reilly/Pivotal, 2016; Microsoft-canonical 15-Factor source)](https://www.oreilly.com/library/view/beyond-the-twelve-factor/9781492042631/)
- [Tanzu/VMware — Use a Multi-module Project Instead of 12-Factor Codebase (community reading "codebase = deployable artifact")](https://tanzu.vmware.com/developer/blog/opinion-use-a-multi-module-project-instead-of-12-factor-codebase/)
- [The 12-Factor App — 15 Years later. Does it Still Hold Up in 2026? (Niessen, ITNEXT, Feb 2026)](https://itnext.io/the-12-factor-app-15-years-later-does-it-still-hold-up-in-2026-c8af494e8465)
