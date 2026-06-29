# AgDR Index

Index of Agent Decision Records for this paved road. Format and tooling: [me2resh/agent-decision-record](https://github.com/me2resh/agent-decision-record), vendored at commit `3186bc9` with **nine local extensions**:
1. `language: en` required field (see [AgDR-0001](AgDR-0001-adopt-extended-agdr.md))
2. Blocking pre-commit conformance hook (see [AgDR-0001](AgDR-0001-adopt-extended-agdr.md))
3. `license` + `license_osi` + `cost_model` + `## Artifacts` ≥3 web URLs (see [AgDR-0003](AgDR-0003-license-cost-sources-conformance-extension.md))
4. `boring_choice` + Dan McKinley innovation token counter (see [AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md))
5. `## Baseline & Deviations` section (see [AgDR-0005](AgDR-0005-baseline-alignment-and-deviations-extension.md))
6. `verifications:` list — declared fitness functions per AgDR (see [AgDR-0156](AgDR-0156-architectural-fitness-functions-neal-ford.md))
7. Citation source-quality extension — `SourceTier` / `Archived:` discipline + AI-farm deny-list (see [AgDR-0176](AgDR-0176-citation-source-quality-extension.md))
8. `synthesis_kind` + `user_validated_*` gate (see [AgDR-0177](AgDR-0177-synthesis-kind-extension.md))
9. `operational_surface` field (see [AgDR-0215](AgDR-0215-operational-surface-frontmatter-and-sre-inventory.md))

<!-- BEGIN_AGDR_INDEX -->
<!-- prettier-ignore-start -->
_Auto-derived by `scripts/fitness/gen-agdr-index.ts` — do not edit by hand. 241 AgDR(s)._

| ID | Title | Status | Date |
|----|-------|--------|------|
| [AgDR-0001](AgDR-0001-adopt-extended-agdr.md) | Adopt AgDR with local extensions | executed | 2026-05-05 |
| [AgDR-0002](AgDR-0002-english-as-canonical-language.md) | English as the canonical language for all produced artifacts | executed | 2026-05-05 |
| [AgDR-0003](AgDR-0003-license-cost-sources-conformance-extension.md) | Third local AgDR extension: license + cost + web-sources conformance | executed | 2026-05-06 |
| [AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md) | Fourth local AgDR extension: boring_choice + innovation token counter | executed | 2026-05-06 |
| [AgDR-0005](AgDR-0005-baseline-alignment-and-deviations-extension.md) | Fifth local AgDR extension: Baseline & Deviations section | executed | 2026-05-12 |
| [AgDR-0006](AgDR-0006-paved-road-override-mechanism.md) | Paved-road override mechanism — hybrid YAML disables + AgDR-LOCAL extensions | executed | 2026-05-12 |
| [AgDR-0007](AgDR-0007-paved-road-lockfile-format-canonical-schema.md) | `.paved-road.lock.json` v1 as the canonical lockfile format binding consumer project to paved-road emit history | executed | 2026-05-12 |
| [AgDR-0008](AgDR-0008-typescript-strict-as-the-language.md) | TypeScript with strict mode as the language for frontend and backend | executed | 2026-05-05 |
| [AgDR-0009](AgDR-0009-nodejs-lts-as-canonical-runtime.md) | Node.js LTS as the canonical runtime everywhere (production + dev + CI) | executed | 2026-05-06 |
| [AgDR-0010](AgDR-0010-scripting-language-by-context.md) | Scripting language by context: bash for thin vendor wrappers, TypeScript for parse / mutate / cross-platform | executed | 2026-05-13 |
| [AgDR-0011](AgDR-0011-git-as-version-control.md) | Git as the version control system | executed | 2026-05-05 |
| [AgDR-0012](AgDR-0012-forgejo-self-hosted-on-ovh-as-vcs-hosting.md) | Forgejo (Codeberg e.V., GPL-3.0) self-hosted on OVH as VCS hosting platform, with 4-layer backup architecture; GitHub Team / GitLab CE / GitLab.com / Gitea / SourceForge / Bitbucket / SourceHut rejected | executed | 2026-05-09 |
| [AgDR-0013](AgDR-0013-husky-lint-staged-as-git-hooks-stack.md) | Husky 9 + lint-staged as the git hooks stack with gitleaks pre-commit and minimal pre-push gate | executed | 2026-05-06 |
| [AgDR-0014](AgDR-0014-conventional-commits-adoption.md) | Adopt Conventional Commits v1.0.0 as the commit message format | executed | 2026-05-06 |
| [AgDR-0015](AgDR-0015-semver-adoption.md) | Adopt SemVer 2.0.0 as the versioning convention | executed | 2026-05-06 |
| [AgDR-0016](AgDR-0016-trunk-based-mainline-as-branching-strategy.md) | Trunk-based mainline with feature-branch PRs (GitHub Flow pattern) as branching strategy | executed | 2026-05-09 |
| [AgDR-0017](AgDR-0017-ssh-commit-signing-as-canonical.md) | SSH commit signing (`gpg.format=ssh`) as canonical for all commits — GPG legacy / Sigstore gitsign (no forge-native Verified badge) / no-signing rejected; trip wire to gitsign hybrid when sigstore/gitsign#40 resolves | executed | 2026-05-09 |
| [AgDR-0018](AgDR-0018-codeowners-and-branch-protection-as-iac-on-forgejo.md) | `CODEOWNERS` file + Forgejo branch protection rules managed as IaC via Terraform Forgejo provider; click-ops / Ansible-direct-API / no-enforcement rejected | executed | 2026-05-09 |
| [AgDR-0019](AgDR-0019-pnpm-as-package-manager.md) | pnpm as the package manager | executed | 2026-05-06 |
| [AgDR-0020](AgDR-0020-monorepo-with-pnpm-workspaces-as-the-repo-strategy.md) | Monorepo with pnpm workspaces as the repository strategy (single repo for apps + packages + infra + docs) | executed | 2026-05-07 |
| [AgDR-0021](AgDR-0021-monorepo-organization-folder-structure-naming-and-package-boundaries.md) | Monorepo organization — folder structure, naming conventions, and package boundaries | executed | 2026-05-07 |
| [AgDR-0022](AgDR-0022-turborepo-as-monorepo-task-runner-with-ducktors-self-hosted-remote-cache.md) | Turborepo v2 as the monorepo task runner with `ducktors/turborepo-remote-cache` self-hosted on OVH; Nx / moonrepo / Bazel / Wireit / `pnpm -r` baseline / Vercel Remote Cache SaaS rejected | executed | 2026-05-09 |
| [AgDR-0023](AgDR-0023-dependency-boundary-enforcement-eslint-plugin-boundaries-and-dependency-cruiser.md) | Dependency boundary enforcement — `eslint-plugin-boundaries` (ESLint-time) + `dependency-cruiser` (CI repo-wide); Sheriff / `eslint-plugin-import-x` / good-fences / ArchUnitTS rejected; TypeScript Project References deferred to a separate future AgDR | executed | 2026-05-09 |
| [AgDR-0024](AgDR-0024-vite-as-frontend-bundler.md) | Vite as the frontend bundler | executed | 2026-05-05 |
| [AgDR-0025](AgDR-0025-eslint-as-the-linter.md) | ESLint as the linter | executed | 2026-05-05 |
| [AgDR-0026](AgDR-0026-prettier-as-the-formatter.md) | Prettier as the formatter | executed | 2026-05-05 |
| [AgDR-0027](AgDR-0027-eslint-plugin-sonarjs-adopted-sonarqube-and-paid-quality-saas-rejected.md) | eslint-plugin-sonarjs adopted; SonarQube / SonarCloud / Codacy / DeepSource / Qlty rejected as code-quality platform | executed | 2026-05-07 |
| [AgDR-0028](AgDR-0028-hadolint-actionlint-zizmor-as-config-linting-fitness-functions.md) | Hadolint + actionlint + zizmor as config-linting fitness functions (Tier-2 trio) | executed | 2026-05-09 |
| [AgDR-0029](AgDR-0029-jscpd-as-cross-file-copy-paste-detector.md) | `jscpd` as the cross-file copy-paste detector (block-level), complementing `eslint-plugin-sonarjs` | executed | 2026-05-09 |
| [AgDR-0030](AgDR-0030-size-limit-as-bundle-size-budget-tool.md) | `size-limit` (Andrey Sitnik, MIT) as the bundle-size budget tool — complementary to Lighthouse CI `resource-summary` (AgDR-0142); bundlewatch / bundlesize2 / bundle-stats / `vite-plugin-bundlesize` / Webpack-Analyzer / DIY rejected | executed | 2026-05-09 |
| [AgDR-0031](AgDR-0031-type-coverage-tool-rejected.md) | `type-coverage` (plantain-00) tool REJECTED on the paved road — `typescript-eslint` `no-unsafe-*` family + TypeScript strict already cover ~80-90% of the metric, KPI dashboard not worth the token | executed | 2026-05-09 |
| [AgDR-0032](AgDR-0032-knip-as-dead-code-and-unused-deps-detector.md) | `knip` (webpro-nl, ISC) as the canonical dead-code + unused-deps + unused-exports detector; ts-prune / depcheck / ts-unused-exports rejected | executed | 2026-05-09 |
| [AgDR-0033](AgDR-0033-markdownlint-cli2-and-cspell-as-docs-quality-stack.md) | `markdownlint-cli2` (DavidAnson, MIT) + `cspell` (streetsidesoftware, MIT) as the docs quality stack — strict glossary enforcement chosen over `typos` for B2B SaaS jargon consistency | executed | 2026-05-09 |
| [AgDR-0034](AgDR-0034-squawk-and-sqlfluff-as-sql-linting-stack.md) | SQL linting stack — `squawk` (migration safety, blocking) + `sqlfluff` (style, autofix); two-tool complementary, single-tool answer does not exist | executed | 2026-05-09 |
| [AgDR-0035](AgDR-0035-material-design-3-colors-via-build-time-generator.md) | Material Design 3 colors via `@material/material-color-utilities` (build-time generator) as the canonical color system | executed | 2026-05-07 |
| [AgDR-0036](AgDR-0036-color-usage-rules-narrow-m3-via-carbon-primer-fluent-polaris-consensus.md) | Color usage rules — narrow-M3 via Carbon/Primer/Fluent/Polaris consensus (neutral-first, primary rationed) | executed | 2026-05-07 |
| [AgDR-0037](AgDR-0037-glass-conventions-overlays-only-not-layout.md) | Glass conventions — `backdrop-filter` reserved for floating/ephemeral surfaces (overlays, popovers, toasts), never for layout | executed | 2026-05-07 |
| [AgDR-0038](AgDR-0038-theme-modes-light-dark-system-with-amoled-trip-wire.md) | Theme modes — Light / Dark / System (auto) with AMOLED-Onyx as opt-in trip wire | executed | 2026-05-07 |
| [AgDR-0039](AgDR-0039-density-presets-and-font-size-scaling.md) | Density presets (compact / normal / comfortable) and font-size scaling (12–18px) as user-configurable design tokens | executed | 2026-05-07 |
| [AgDR-0040](AgDR-0040-inter-variable-as-canonical-font.md) | Inter (variable, self-hosted) as the canonical paved-road font family | executed | 2026-05-12 |
| [AgDR-0041](AgDR-0041-react-as-frontend-framework.md) | React as the frontend framework | executed | 2026-05-05 |
| [AgDR-0042](AgDR-0042-tailwind-as-css-framework.md) | Tailwind CSS as the styling system | executed | 2026-05-05 |
| [AgDR-0043](AgDR-0043-spa-only-as-rendering-mode.md) | SPA-only as the rendering mode | executed | 2026-05-05 |
| [AgDR-0044](AgDR-0044-react-router-7-as-client-router.md) | React Router 7 in client mode as the router | executed | 2026-05-05 |
| [AgDR-0045](AgDR-0045-vite-plugin-pwa-as-canonical-service-worker-tool.md) | vite-plugin-pwa as the canonical Service Worker tool | executed | 2026-05-05 |
| [AgDR-0046](AgDR-0046-frontend-folder-structure-scenes-pattern-type-based-shared.md) | Frontend folder structure — type-based shared (`components/`, `hooks/`, `lib/`, `stores/`) + `scenes/<feature>/` for page-level feature views (production-verified pattern) | executed | 2026-05-08 |
| [AgDR-0047](AgDR-0047-shadcn-ui-base-ui-as-component-pattern.md) | shadcn/ui (with Base UI primitives) as the React UI component pattern | executed | 2026-05-06 |
| [AgDR-0048](AgDR-0048-react-hook-form-as-forms-library.md) | react-hook-form as the React forms library | executed | 2026-05-06 |
| [AgDR-0049](AgDR-0049-tanstack-query-as-server-state-library.md) | TanStack Query (v5+) as the React server-state management library | executed | 2026-05-06 |
| [AgDR-0050](AgDR-0050-zustand-as-client-state-library.md) | Zustand as the React client-state management library | executed | 2026-05-06 |
| [AgDR-0051](AgDR-0051-i18n-stack-react-i18next-icu-bcp-47.md) | i18n stack — `react-i18next` v17 + ICU MessageFormat + BCP 47 language tags + Tailwind logical properties | executed | 2026-05-06 |
| [AgDR-0052](AgDR-0052-http-client-axios-backend-native-fetch-frontend.md) | HTTP client — `@nestjs/axios` (backend) + native `fetch` + Zod (frontend) split | executed | 2026-05-08 |
| [AgDR-0053](AgDR-0053-date-fns-v4-as-canonical-date-library-with-temporal-trip-wire.md) | date-fns v4 as the canonical date/time library with Temporal API trip wire | executed | 2026-05-08 |
| [AgDR-0054](AgDR-0054-recharts-via-shadcn-charts-as-canonical-chart-library.md) | Recharts v3 via shadcn/ui Charts as the canonical charts library | executed | 2026-05-07 |
| [AgDR-0055](AgDR-0055-markdown-rendering-streamdown-ai-react-markdown-static.md) | Markdown rendering stack — `streamdown` v2 (AI streaming) + `react-markdown` v10 (UGC + static) + `shiki` (code) + `@tailwindcss/typography` (styling) | executed | 2026-05-07 |
| [AgDR-0056](AgDR-0056-lucide-react-as-canonical-icons-library.md) | `lucide-react` as the canonical icons library (shadcn/ui default) | executed | 2026-05-07 |
| [AgDR-0057](AgDR-0057-animation-stack-tw-animate-css-default-motion-for-gestures.md) | Animation stack — `tw-animate-css` (CSS default) + `motion` v12 (gestures/layout/spring) + View Transitions API (page transitions) | executed | 2026-05-07 |
| [AgDR-0058](AgDR-0058-dnd-kit-v6-as-canonical-drag-and-drop-library.md) | `@dnd-kit` v6 (`core` + `sortable` + `utilities`) as the canonical drag-and-drop library — distinct from animation stack | executed | 2026-05-07 |
| [AgDR-0059](AgDR-0059-react-big-calendar-as-month-week-day-calendar-view.md) | Bespoke read-only month-grid calendar view — no event-scheduler library by default | executed | 2026-05-07 |
| [AgDR-0060](AgDR-0060-react-grid-layout-as-drag-resize-dashboard-grid.md) | `react-grid-layout` as the drag-resize dashboard grid library | executed | 2026-05-07 |
| [AgDR-0061](AgDR-0061-emoji-mart-as-emoji-picker.md) | `emoji-mart` v5 as the emoji picker library | executed | 2026-05-07 |
| [AgDR-0062](AgDR-0062-marketing-graphics-policy-tsparticles-threejs-shaders.md) | Marketing-graphics policy — `@tsparticles/react` (canvas particles) + `three.js` via `@react-three/fiber` (3D) + `@paper-design/shaders-react` (WebGL shaders) — scoped to `/scenes/marketing/**` only | executed | 2026-05-08 |
| [AgDR-0063](AgDR-0063-tanstack-react-virtual-as-list-virtualization.md) | @tanstack/react-virtual as the canonical list virtualization library | executed | 2026-05-12 |
| [AgDR-0064](AgDR-0064-nestjs-with-express-adapter-as-backend-framework.md) | NestJS with Express adapter (NestJS default) as the backend framework | executed | 2026-05-06 |
| [AgDR-0065](AgDR-0065-zod-as-validation-library.md) | Zod as the validation library, with `nestjs-zod` for backend integration | executed | 2026-05-05 |
| [AgDR-0066](AgDR-0066-passport-as-the-auth-library.md) | Passport.js (with @nestjs/passport) as the authentication library | executed | 2026-05-06 |
| [AgDR-0067](AgDR-0067-nestjs-flat-feature-modules-with-service-layer-pattern.md) | Backend layering — NestJS flat feature modules + Service Layer (Fowler PoEAA), no Clean/Hexagonal/Onion vocabulary | executed | 2026-05-07 |
| [AgDR-0068](AgDR-0068-no-repository-default-over-prisma-with-cal-com-style-escape-hatch.md) | No-repository default over Prisma + Cal.com-style thin query-helper escape hatch + Prisma extensions for cross-cutting concerns | executed | 2026-05-07 |
| [AgDR-0069](AgDR-0069-configuration-management-nestjs-config-zod-with-ovh-secret-manager.md) | Configuration management — `@nestjs/config` + Zod boot validation for non-secret config + OVHcloud Secret Manager for runtime secrets | executed | 2026-05-07 |
| [AgDR-0070](AgDR-0070-graceful-shutdown-with-nestjs-lifecycle-hooks-and-readiness-flip.md) | Graceful shutdown — NestJS `enableShutdownHooks` + `OnApplicationShutdown` + readiness 503 flip + Compose `stop_grace_period` | executed | 2026-05-07 |
| [AgDR-0071](AgDR-0071-admin-processes-prisma-migrate-deploy-as-one-off-bullmq-scheduler-nestjs-standalone.md) | Admin processes — Prisma `migrate deploy` as one-off pre-deploy CI job + BullMQ JobScheduler for cron + NestJS standalone for backfills/REPL | executed | 2026-05-07 |
| [AgDR-0072](AgDR-0072-nestjs-terminus-as-health-check-stack-with-live-ready-split.md) | `@nestjs/terminus` as the health check stack with `/health/live` + `/health/ready` split | executed | 2026-05-07 |
| [AgDR-0073](AgDR-0073-opossum-as-circuit-breaker-for-outbound-http.md) | `opossum` as the circuit breaker for outbound HTTP calls | executed | 2026-05-07 |
| [AgDR-0074](AgDR-0074-sanitize-html-as-backend-html-sanitization-library.md) | `sanitize-html` as the backend HTML sanitization library | executed | 2026-05-07 |
| [AgDR-0075](AgDR-0075-rest-openapi-zod-driven-as-api-style.md) | REST + OpenAPI (Zod-driven via nestjs-zod) as the API style | executed | 2026-05-05 |
| [AgDR-0076](AgDR-0076-rest-api-conventions-zalando-guidelines-rfc-9110-9111-9112.md) | REST API conventions — Zalando RESTful API Guidelines + RFC 9110/9111/9112 as canonical reference (umbrella) | executed | 2026-05-08 |
| [AgDR-0077](AgDR-0077-uri-based-api-versioning-with-24-month-deprecation-and-rfc-headers.md) | URI-based API versioning (`/v1/`, `/v2/`) via `@nestjs/versioning` + 24-month deprecation window + RFC 9745 `Deprecation` + RFC 8594 `Sunset` headers | executed | 2026-05-08 |
| [AgDR-0078](AgDR-0078-idempotency-key-header-opt-in-on-side-effecting-posts-postgres-backed.md) | `Idempotency-Key` HTTP header opt-in on side-effecting POST endpoints, Postgres-backed Brandur pattern, 24h TTL | executed | 2026-05-08 |
| [AgDR-0079](AgDR-0079-error-handling-taxonomy-rfc-9457-problem-details-with-error-codes.md) | Error handling taxonomy — RFC 9457 Problem Details with extension members for machine-readable error codes (umbrella) | executed | 2026-05-08 |
| [AgDR-0080](AgDR-0080-orval-as-openapi-to-typescript-client-codegen.md) | `orval` (orval-labs, MIT) as OpenAPI → TypeScript client codegen — hey-api deferred (pre-1.0); openapi-fetch / openapi-generator / swagger-typescript-api / openapi-zod-client / tRPC / DIY rejected | executed | 2026-05-09 |
| [AgDR-0081](AgDR-0081-commander-as-cli-framework.md) | Commander.js v14 + extra-typings as the canonical CLI framework | executed | 2026-05-12 |
| [AgDR-0082](AgDR-0082-clack-prompts-as-interactive-cli-prompts-library.md) | `@clack/prompts` v0.x as the canonical interactive CLI prompts library | executed | 2026-05-12 |
| [AgDR-0083](AgDR-0083-postgresql-as-the-canonical-database.md) | PostgreSQL as the canonical database engine | executed | 2026-05-05 |
| [AgDR-0084](AgDR-0084-prisma-as-the-orm.md) | Prisma 7 as the ORM | executed | 2026-05-05 |
| [AgDR-0085](AgDR-0085-schema-migration-strategy-expand-contract-with-prisma-migrate.md) | Schema migration strategy — expand/contract pattern with Prisma Migrate (umbrella) | executed | 2026-05-08 |
| [AgDR-0086](AgDR-0086-db-seeding-prisma-faker-fishery-stack.md) | DB seeding stack — Prisma `db seed` runner + `@faker-js/faker` data primitives + `fishery` typed factories in shared `test-factories` package; Snaplet rejected (shut down Aug 2024) | executed | 2026-05-09 |
| [AgDR-0087](AgDR-0087-wal-g-as-physical-backup-pitr.md) | WAL-G as the physical backup and PITR engine | executed | 2026-05-06 |
| [AgDR-0088](AgDR-0088-pg-back-as-logical-backup-companion.md) | pg_back as the logical backup companion to WAL-G | executed | 2026-05-06 |
| [AgDR-0089](AgDR-0089-restic-ovh-object-storage-as-host-level-backup.md) | restic + OVH Object Storage (S3-compatible) as the host-level backup tool and target | executed | 2026-05-06 |
| [AgDR-0090](AgDR-0090-seaweedfs-as-s3-compatible-object-storage.md) | SeaweedFS as the S3-compatible object storage layer | executed | 2026-05-06 |
| [AgDR-0091](AgDR-0091-valkey-as-in-memory-store.md) | Valkey as the in-memory key-value store, queue and cache backend | executed | 2026-05-06 |
| [AgDR-0092](AgDR-0092-selective-caching-no-cache-manager-abstraction.md) | Selective caching pattern: no `@nestjs/cache-manager` abstraction by default | executed | 2026-05-06 |
| [AgDR-0093](AgDR-0093-infomaniak-smtp-as-transactional-email.md) | Infomaniak SMTP as the transactional email provider | executed | 2026-05-06 |
| [AgDR-0094](AgDR-0094-bullmq-as-background-jobs.md) | BullMQ as the background job and queue library | executed | 2026-05-06 |
| [AgDR-0095](AgDR-0095-nestjs-throttler-as-app-rate-limiting.md) | `@nestjs/throttler` (Valkey-backed) as the app-layer rate limiter | executed | 2026-05-06 |
| [AgDR-0096](AgDR-0096-socketio-sse-as-realtime-stack.md) | Socket.io + native SSE as the real-time stack with Last-Event-ID replay and origin-checked WS auth | executed | 2026-05-06 |
| [AgDR-0097](AgDR-0097-stripe-direct-with-stripe-tax-and-stripe-billing-as-payment-stack.md) | Stripe direct + Stripe Tax + Stripe Billing as the payment / billing stack | executed | 2026-05-07 |
| [AgDR-0098](AgDR-0098-sms-as-default-communication-channel-rejected.md) | SMS as default communication channel — REJECTED | executed | 2026-05-12 |
| [AgDR-0099](AgDR-0099-docker-as-container-runtime.md) | Docker as the container runtime | executed | 2026-05-05 |
| [AgDR-0100](AgDR-0100-docker-compose-as-container-orchestration.md) | Docker Compose as the container orchestration tool | executed | 2026-05-05 |
| [AgDR-0101](AgDR-0101-opentofu-as-iac-provisioning-tool.md) | OpenTofu as the IaC provisioning tool | executed | 2026-05-05 |
| [AgDR-0102](AgDR-0102-ansible-as-configuration-management.md) | Ansible as the configuration management tool | executed | 2026-05-05 |
| [AgDR-0103](AgDR-0103-caddy-as-the-edge-reverse-proxy.md) | Caddy as the edge reverse proxy | executed | 2026-05-05 |
| [AgDR-0104](AgDR-0104-nginx-alpine-as-static-container-server.md) | Nginx alpine as the in-container static asset server | executed | 2026-05-05 |
| [AgDR-0105](AgDR-0105-ovhcloud-secret-manager-as-secrets-management.md) | OVHcloud Secret Manager as the central secrets management runtime store | executed | 2026-05-26 |
| [AgDR-0106](AgDR-0106-forgejo-container-registry-as-canonical.md) | Forgejo Container Registry (OCI-compliant, built-in) as canonical container registry; GHCR / Harbor self-hosted / OVH Managed Private Registry / Docker Hub / AWS ECR / Quay.io / Distribution OSS rejected | executed | 2026-05-09 |
| [AgDR-0107](AgDR-0107-forgejo-actions-self-hosted-runners-as-cicd-platform.md) | Forgejo Actions + self-hosted `forgejo-runner` on OVH as the CI/CD platform; GitHub Actions / Gitea Actions / GitLab CI / Jenkins / Drone / Woodpecker / CircleCI / Buildkite rejected | executed | 2026-05-09 |
| [AgDR-0108](AgDR-0108-semantic-release-with-gitea-plugin-and-monorepo-wrapper.md) | `semantic-release` + `@saithodev/semantic-release-gitea` + `semantic-release-monorepo` as release automation; release-please (GitHub-only) / Changesets (GitHub-only action) / release-it / commit-and-tag-version / DIY rejected | executed | 2026-05-09 |
| [AgDR-0109](AgDR-0109-deployment-promotion-strategy.md) | Two-environment (staging + prod) deployment promotion with manual gate, image immutability via SHA tags, expand/contract migrations, monthly rollback drill | executed | 2026-05-06 |
| [AgDR-0110](AgDR-0110-renovate-as-dependency-update-tool.md) | Renovate as the dependency update automation tool with mandatory minimumReleaseAge supply-chain protection | executed | 2026-05-07 |
| [AgDR-0111](AgDR-0111-testing-strategy-pyramid-trophy-with-pyramid-defaults.md) | Testing strategy — Testing Trophy (frontend) + Testing Pyramid (backend) with shared fixtures pattern (umbrella) | executed | 2026-05-08 |
| [AgDR-0112](AgDR-0112-vitest-as-unit-component-test-runner.md) | Vitest as the unit and component test runner | executed | 2026-05-05 |
| [AgDR-0113](AgDR-0113-jest-swc-as-backend-test-framework.md) | Jest 30 + @swc/jest + @nestjs/testing + Testcontainers as the backend test framework | executed | 2026-05-07 |
| [AgDR-0114](AgDR-0114-msw-as-frontend-api-mocking.md) | MSW 2.x + openapi-msw as the frontend API mocking tool for Vitest tests | executed | 2026-05-07 |
| [AgDR-0115](AgDR-0115-playwright-as-e2e-test-framework.md) | Playwright as the end-to-end test framework | executed | 2026-05-05 |
| [AgDR-0116](AgDR-0116-storybook-v9-as-ui-component-catalog.md) | Storybook v10 as the canonical UI component catalog (`@storybook/react-vite`, self-hosted, Chromatic SaaS rejected) | executed | 2026-05-09 |
| [AgDR-0117](AgDR-0117-visual-regression-testing-storybook-test-runner-and-playwright-snapshots.md) | Visual regression testing — Storybook addon-vitest (component behaviour/a11y) + Playwright `toHaveScreenshot` (all visual: component + E2E flow); Lost Pixel / Chromatic / Percy / Argos / reg-suit / BackstopJS rejected for paved road v1 | executed | 2026-05-09 |
| [AgDR-0118](AgDR-0118-axe-core-playwright-as-e2e-accessibility-ci-tool.md) | `@axe-core/playwright` (Deque official) as the E2E accessibility CI tool — complementary to Storybook `addon-a11y` (story-level) and Lighthouse a11y (page-load broad gate) | executed | 2026-05-09 |
| [AgDR-0119](AgDR-0119-pact-as-contract-testing-with-self-hosted-broker.md) | Pact + self-hosted Pact Broker as the consumer-driven contract testing stack | executed | 2026-05-07 |
| [AgDR-0120](AgDR-0120-dast-runtime-validation-schemathesis-nuclei-zap-baseline.md) | DAST runtime validation — Schemathesis stateful + Nuclei misconfig sweep + OWASP ZAP baseline weekly | executed | 2026-05-07 |
| [AgDR-0121](AgDR-0121-mutation-testing-deferred-optional-pattern.md) | Mutation testing deferred to optional pattern (Stryker on critical modules, trip-wire-based) | executed | 2026-05-07 |
| [AgDR-0122](AgDR-0122-observability-cross-correlation-otel-semantic-conventions-w3c-trace-context.md) | Observability cross-correlation — OpenTelemetry Semantic Conventions + W3C Trace Context as canonical attribute spec (umbrella) | executed | 2026-05-08 |
| [AgDR-0123](AgDR-0123-prometheus-as-metrics-collector.md) | Prometheus as the metrics collector and time-series store | executed | 2026-05-06 |
| [AgDR-0124](AgDR-0124-grafana-as-dashboards-and-alerting.md) | Grafana as the dashboarding and alerting UI | executed | 2026-05-06 |
| [AgDR-0125](AgDR-0125-loki-as-logs-aggregator.md) | Loki as the centralized logs aggregator and store | executed | 2026-05-06 |
| [AgDR-0126](AgDR-0126-glitchtip-as-error-tracking.md) | GlitchTip as the application error tracking backend | executed | 2026-05-06 |
| [AgDR-0127](AgDR-0127-tempo-as-tracing-backend.md) | Grafana Tempo as the distributed tracing backend | executed | 2026-05-06 |
| [AgDR-0128](AgDR-0128-pino-as-logging-stack.md) | Logging stack — `pino` v9 (backend) + `nestjs-pino` + `pino-pretty` dev + structured JSON to Loki | executed | 2026-05-06 |
| [AgDR-0129](AgDR-0129-opentelemetry-sdk-setup-via-alloy.md) | OpenTelemetry SDK setup with cherry-picked instrumentations, Alloy routing, parent-based 100% sampling, traceparent propagation | executed | 2026-05-07 |
| [AgDR-0130](AgDR-0130-sre-slo-performance-budgets-google-sre-workbook-core-web-vitals.md) | SRE — SLO + Performance budgets + Core Web Vitals as canonical reliability + perf umbrella | executed | 2026-05-08 |
| [AgDR-0131](AgDR-0131-application-security-baseline-owasp-asvs-l2.md) | Application Security baseline — OWASP ASVS Level 2 as the canonical verification standard (umbrella) | executed | 2026-05-08 |
| [AgDR-0132](AgDR-0132-infrastructure-hardening-cis-benchmarks.md) | Infrastructure hardening — CIS Benchmarks as canonical configuration baseline (umbrella) | executed | 2026-05-08 |
| [AgDR-0133](AgDR-0133-privacy-gdpr-data-lifecycle-umbrella.md) | Privacy / GDPR data lifecycle — Article 5 + 17 + 32 + EDPB Guidelines as canonical privacy umbrella | executed | 2026-05-08 |
| [AgDR-0134](AgDR-0134-supply-chain-integrity-slsa-l3-sbom-cyclonedx.md) | Supply chain integrity — SLSA Level 3 + SBOM CycloneDX as canonical software supply chain umbrella | executed | 2026-05-08 |
| [AgDR-0135](AgDR-0135-casl-postgres-rls-as-authorization-stack.md) | @casl/ability + Postgres RLS as the authorization stack with 3-layer multi-tenant isolation and ReBAC exit ramp | executed | 2026-05-06 |
| [AgDR-0136](AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md) | Audit logs in dedicated Postgres schema — trigger-driven, tamper-evident, GDPR-crypto-shredded | executed | 2026-05-06 |
| [AgDR-0137](AgDR-0137-fail2ban-as-host-level-intrusion-prevention.md) | fail2ban as the host-level intrusion prevention and IP-blocking layer | executed | 2026-05-06 |
| [AgDR-0138](AgDR-0138-semgrep-ce-as-sast-tool.md) | Semgrep CE as the Static Application Security Testing (SAST) tool | executed | 2026-05-07 |
| [AgDR-0139](AgDR-0139-trufflehog-v3-as-ci-secret-deep-scan.md) | TruffleHog v3 with `--only-verified` per-PR + push-to-main + weekly full-history as the CI secret deep scan | executed | 2026-05-07 |
| [AgDR-0140](AgDR-0140-trivy-as-container-image-scanner.md) | Trivy as the container image / IaC / SBOM scanner with Critical-with-fix-available gating | executed | 2026-05-07 |
| [AgDR-0141](AgDR-0141-accessibility-wcag-2-2-aa-wai-aria-apg-as-the-accessibility-target.md) | Accessibility — WCAG 2.2 AA + WAI-ARIA APG 1.2 as the canonical accessibility target (umbrella) | executed | 2026-05-08 |
| [AgDR-0142](AgDR-0142-lighthouse-ci-as-performance-budget-enforcement.md) | Lighthouse CI as the synthetic performance budget enforcement | executed | 2026-05-05 |
| [AgDR-0143](AgDR-0143-k6-as-load-testing-tool-with-smoke-in-ci-and-full-on-demand.md) | k6 OSS as the load testing tool — smoke in CI, full runs on-demand | executed | 2026-05-07 |
| [AgDR-0144](AgDR-0144-diataxis-as-documentation-structure-framework.md) | Diataxis as mandated documentation structure framework for internal developer/operator docs (external customer docs + in-app help = separate AgDRs) | executed | 2026-05-07 |
| [AgDR-0145](AgDR-0145-astro-starlight-as-external-product-docs-stack.md) | Astro Starlight + Scalar + Pagefind as the external customer-facing product documentation stack | executed | 2026-05-07 |
| [AgDR-0146](AgDR-0146-in-app-help-driver-js-component-patterns.md) | In-app help component patterns + driver.js as the in-app tour library | executed | 2026-05-07 |
| [AgDR-0147](AgDR-0147-architecture-documentation-c4-vocabulary-informal-mermaid-and-agdrs.md) | Architecture documentation — C4 Model vocabulary as labelling discipline + informal Mermaid `flowchart` diagrams + AgDRs (already adopted) + arc42 full authoring REJECTED but arc42 skeleton-as-index ADOPTED as the top-level architecture document + Structurizr DSL trip wire | executed | 2026-05-08 |
| [AgDR-0148](AgDR-0148-unleash-as-feature-flag-platform-with-openfeature-sdk.md) | Unleash self-hosted as the feature flag platform with native server SDK + OpenFeature on the frontend | executed | 2026-05-07 |
| [AgDR-0149](AgDR-0149-metabase-postgres-domain-events-as-product-analytics.md) | Metabase self-hosted + Postgres `domain_events` table as the product analytics stack | executed | 2026-05-07 |
| [AgDR-0150](AgDR-0150-devcontainer-and-mise-as-reproducible-dev-environment.md) | `.devcontainer/devcontainer.json` (Microsoft spec) + `mise` (jdx, Rust) as the reproducible dev environment stack — Nix / devenv / asdf / DIY rejected | executed | 2026-05-09 |
| [AgDR-0151](AgDR-0151-just-as-root-task-runner.md) | just as the root-level task runner (cross-cutting infra orchestration) | executed | 2026-05-12 |
| [AgDR-0152](AgDR-0152-twelve-factor-app-as-deployment-philosophy-with-monorepo-carveout.md) | 12-Factor App as the deployment philosophy umbrella (with monorepo Factor I deviation explicitly acknowledged) | executed | 2026-05-07 |
| [AgDR-0153](AgDR-0153-backup-disaster-recovery-runbook-nist-sp-800-34-aws-well-architected.md) | Backup + Disaster Recovery runbook — NIST SP 800-34 + AWS Well-Architected Reliability Pillar (umbrella) | executed | 2026-05-08 |
| [AgDR-0154](AgDR-0154-clean-code-principles-and-refactoring-discipline.md) | Clean code principles + refactoring discipline — DRY/KISS/YAGNI/SOLID + Clean Code + Pragmatic Programmer + Sandi Metz Rules + Fowler refactoring catalogue + Tidy First/Boy Scout (umbrella) | executed | 2026-05-08 |
| [AgDR-0155](AgDR-0155-pull-request-review-process-google-eng-microsoft-playbook.md) | Pull-request review process — Google Engineering Practices + Microsoft Engineering Playbook (umbrella) | executed | 2026-05-08 |
| [AgDR-0156](AgDR-0156-architectural-fitness-functions-neal-ford.md) | Architectural Fitness Functions — Neal Ford framework + per-decision verifications list (subject × mechanism × invocation) | executed | 2026-05-29 |
| [AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md) | OpenCode AND Claude Code as dual first-class agents | executed | 2026-05-05 |
| [AgDR-0158](AgDR-0158-agents-md-as-canonical-agent-config-entrypoint.md) | `AGENTS.md` as the canonical agent-config entrypoint | executed | 2026-05-13 |
| [AgDR-0159](AgDR-0159-agents-md-authoring-discipline.md) | `AGENTS.md` authoring discipline: ≤200 lines, non-inferable-only, specific-not-vague | executed | 2026-05-13 |
| [AgDR-0160](AgDR-0160-llm-behavioural-guardrails-baseline.md) | LLM behavioural guardrails baseline embedded in `AGENTS.md` | executed | 2026-05-13 |
| [AgDR-0161](AgDR-0161-adversarial-input-discipline.md) | Adversarial input discipline: treat fetched content as untrusted data | executed | 2026-05-13 |
| [AgDR-0162](AgDR-0162-ai-agent-tool-permission-baseline.md) | AI agent tool permission baseline: broad-allow + narrow-deny (irreversible-only), no routine ask-gate | executed | 2026-05-13 |
| [AgDR-0163](AgDR-0163-ai-agent-secret-handling-rules.md) | AI agent secret-handling rules: reference don't inline, redact tool output, warn on prompt secret | executed | 2026-05-13 |
| [AgDR-0164](AgDR-0164-ai-agent-budget-guardrails.md) | AI agent budget guardrails: pin OpenCode compaction + tool-output truncation + continue-on-deny=false | executed | 2026-05-13 |
| [AgDR-0165](AgDR-0165-aibom-mcp-plugin-model-provenance.md) | AIBOM + MCP/plugin/model provenance: extend SLSA/SBOM with AI-side artefacts pinned in `opencode.json` | executed | 2026-05-13 |
| [AgDR-0166](AgDR-0166-ai-generated-code-provenance.md) | AI-generated code provenance: `Co-Authored-By` trailer convention + commit-msg validation | executed | 2026-05-13 |
| [AgDR-0167](AgDR-0167-single-agent-default-with-bounded-sub-agent-delegation.md) | Single-agent default with bounded sub-agent delegation; role-based team rejected | executed | 2026-05-13 |
| [AgDR-0168](AgDR-0168-long-running-agent-session-continuity.md) | Long-running agent session continuity: manual `.agent-session/` + `/handoff`, plus autonomous within-context continuity for measurable-end loops | executed | 2026-05-13 |
| [AgDR-0169](AgDR-0169-parallel-agent-isolation-via-just-recipe-and-pnpm-worktrees.md) | Per-session worktree isolation via `just work` + systemd-user template (1 session = 1 worktree, mechanical) | executed | 2026-05-13 |
| [AgDR-0170](AgDR-0170-ntfy-push-notifications-for-ambiguous-decision-points.md) | Push notifications for ambiguous-decision points via self-hosted ntfy.sh (mirrored to both agents) | executed | 2026-05-13 |
| [AgDR-0171](AgDR-0171-opencode-serve-remote-piloting-runbook.md) | Remote piloting via agent-native servers (opencode serve \| claude remote-control), VPS-detached | executed | 2026-05-13 |
| [AgDR-0172](AgDR-0172-mcp-servers-baseline-context7-default-with-tier-b-opt-in.md) | MCP servers baseline: Context7 as the only paved-road default, Tier-B opt-in catalogue, Sequential Thinking rejected | executed | 2026-05-13 |
| [AgDR-0173](AgDR-0173-trusted-sources-for-llm-evaluation.md) | Trusted sources for LLM evaluation (capability + price/quality) | executed | 2026-05-16 |
| [AgDR-0174](AgDR-0174-anthropic-direct-and-openrouter-with-litellm-proxy-as-llm-provider-stack.md) | Anthropic API direct + OpenRouter with LiteLLM proxy as the LLM provider stack | executed | 2026-05-16 |
| [AgDR-0175](AgDR-0175-pr-agent-oss-as-ai-pr-reviewer-with-warn-only-default.md) | PR-Agent (Qodo OSS, Apache-2.0) as the AI Pull Request reviewer with warn-only default | executed | 2026-05-07 |
| [AgDR-0176](AgDR-0176-citation-source-quality-extension.md) | Seventh local AgDR extension: Citation source quality — Archived URL + SourceTier on every Baseline citation | executed | 2026-05-14 |
| [AgDR-0177](AgDR-0177-synthesis-kind-extension.md) | Eighth local AgDR extension: `synthesis_kind` field — make invention vs adoption mechanically scannable + force user validation on synthesis | executed | 2026-05-15 |
| [AgDR-0178](AgDR-0178-tier-3-4-fitness-function-follow-through-audit-log-prometheus.md) | Tier 3+4 fitness function follow-through — audit log + Prometheus last-execution metric + R45 | executed | 2026-05-15 |
| [AgDR-0179](AgDR-0179-host-cve-management-unattended-upgrades-needrestart-debsecan-vuls.md) | Host CVE management on Ubuntu OVH VPS — unattended-upgrades + needrestart + debsecan + Vuls | executed | 2026-05-14 |
| [AgDR-0180](AgDR-0180-os-baseline-audit-lynis-aide.md) | OS baseline audit + file integrity monitoring — Lynis + AIDE on every Ubuntu VPS | executed | 2026-05-14 |
| [AgDR-0181](AgDR-0181-config-drift-detection-ansible-check-diff.md) | Config drift detection — Ansible `--check --diff` nightly against live OVH VPS (forced synthesis) | executed | 2026-05-14 |
| [AgDR-0182](AgDR-0182-ai-agent-grounding-tool-choice-and-grep.md) | AI agent grounding — `tool_choice: any` + Grep over `docs/agdr/` + auto-derived code→AgDR governance index | executed | 2026-05-14 |
| [AgDR-0183](AgDR-0183-argon2id-as-password-hashing-with-owasp-parameters.md) | Argon2id as password hashing primitive with OWASP-recommended parameters | executed | 2026-05-15 |
| [AgDR-0184](AgDR-0184-hibp-password-breach-check-on-registration-and-reset.md) | HaveIBeenPwned password breach check (k-anonymity API) on registration and password reset, block on hit | executed | 2026-05-15 |
| [AgDR-0185](AgDR-0185-totp-mfa-with-recovery-codes-as-second-factor.md) | TOTP (RFC 6238) as MFA second factor with 10 single-use recovery codes mandatory at enrolment | executed | 2026-05-15 |
| [AgDR-0186](AgDR-0186-session-policy-db-tracked-max-concurrent-device-fingerprint-refresh-rotation.md) | Session policy — DB-tracked sessions, max 5 concurrent per user, device fingerprint, refresh token rotation | executed | 2026-05-15 |
| [AgDR-0187](AgDR-0187-oauth-sso-google-and-generic-oidc-as-paved-road-baseline.md) | OAuth/SSO providers paved-road — `openid-client` as the single OIDC strategy (Google + generic IdPs) | executed | 2026-05-15 |
| [AgDR-0188](AgDR-0188-email-verification-and-password-reset-via-tokenized-urls.md) | Email verification and password reset via single-use crypto-random URL tokens | executed | 2026-05-15 |
| [AgDR-0189](AgDR-0189-netbird-as-paved-road-vpn-for-remote-agent-piloting.md) | Remote infrastructure access posture — hardened SSH by default, VPN / zero-trust overlay at scale | executed | 2026-05-16 |
| [AgDR-0190](AgDR-0190-lf-as-universal-line-ending-policy.md) | LF as universal line ending policy | executed | 2026-05-17 |
| [AgDR-0191](AgDR-0191-nested-agents-md-per-package.md) | Nested `AGENTS.md` per package via `opencode.json` `instructions` glob — path-locality of agent rules without conditional-loading benefit until OpenCode catches up | executed | 2026-05-17 |
| [AgDR-0192](AgDR-0192-agents-md-maintenance-discipline.md) | Procedural maintenance discipline for the `AGENTS.md` family — PR-review staleness check sourced to Tech Radar Vol 34 | executed | 2026-05-17 |
| [AgDR-0193](AgDR-0193-commonjs-with-require-esm-bridge-as-backend-module-system.md) | CommonJS with `require(esm)` bridge as the paved-road backend module system | executed | 2026-05-17 |
| [AgDR-0194](AgDR-0194-kubelet-image-garbage-collection-tuning-for-disk-constrained-nodes.md) | Kubelet image garbage collection tuning for disk-constrained single-node VPS | executed | 2026-05-19 |
| [AgDR-0195](AgDR-0195-systemd-timer-for-periodic-docker-volume-and-image-prune.md) | systemd timer for periodic Docker volume + image prune | executed | 2026-05-19 |
| [AgDR-0196](AgDR-0196-forgejo-container-registry-retention-policy.md) | Forgejo container registry retention policy | executed | 2026-05-19 |
| [AgDR-0197](AgDR-0197-undo-redo-and-history-command-log-capability.md) | Undo/redo & history as a layered command-log capability (session replay + opt-in client persistence + deferred server snapshots) | executed | 2026-05-24 |
| [AgDR-0198](AgDR-0198-legal-and-consent-documentation-stack.md) | Legal & consent documentation stack — LCEN legal notice + RGPD Art. 13/14 privacy notice + ePrivacy Art. 82 cookie consent + Loi Toubon French-authoritative, with versioned acceptance tracking | proposed | 2026-05-27 |
| [AgDR-0199](AgDR-0199-pentest-as-dynamic-adversarial-verification.md) | /pentest as the dynamic adversarial verification surface (Schemathesis + Nuclei + LLM-guided authz hybrid) | executed | 2026-05-28 |
| [AgDR-0200](AgDR-0200-lychee-and-codegen-with-markers-cross-file-markdown-consistency.md) | Lychee + codegen-with-markers as the markdown cross-file consistency stack — link integrity + source-of-truth derived sections | executed | 2026-05-28 |
| [AgDR-0201](AgDR-0201-command-palette-cmd-k-federated-provider-spi-shell-search.md) | Command palette (Cmd+K) with mode prefixes (`>` commands, `@` entities, `#` tags) + federated provider SPI as the canonical shell-level search/action surface | executed | 2026-05-29 |
| [AgDR-0202](AgDR-0202-inline-editing-auto-save-on-blur-direct-manipulation.md) | Inline editing with auto-save-on-blur across detail panels and collection views (in-cell + drag-as-edit) — direct-manipulation pattern (Shneiderman 1983, Notion / Linear / Airtable / Smartsheet convergence) | executed | 2026-05-29 |
| [AgDR-0203](AgDR-0203-lucide-react-plus-custom-svg-dual-channel-icon-system.md) | Icon system — Lucide React for shell/module icons (`DynamicIcon` lazy-load) + custom SVG channel for branded items (`public/module-icons/*.svg`), forbid manual `string → component` registries | executed | 2026-05-29 |
| [AgDR-0204](AgDR-0204-labels-vs-prisma-enums-open-world-closed-world-classification.md) | Labels system (open-world, system + user extensible) vs Prisma enums (closed-world, drives logic) — explicit boundary for classification fields | executed | 2026-05-29 |
| [AgDR-0205](AgDR-0205-chat-data-model-conversation-member-message-reaction-edit-mention.md) | Chat data model — `Conversation` + `Member` + `Message` + (separate) `Reaction` + `Edit` history + `Mention` + soft-delete (Slack / Matrix / Discord convergence) | executed | 2026-05-29 |
| [AgDR-0206](AgDR-0206-ai-text-correction-languagetool-over-llm-gdpr-aware.md) | AI text correction — self-hosted EU LLM (Mistral, no data egress) as the SOLE corrector, gated via feature flag (rule-based LanguageTool removed, cloud LLM rejected) | executed | 2026-05-29 |
| [AgDR-0207](AgDR-0207-view-mode-toggles-table-cards-timeline-kanban-gantt-per-collection-module.md) | View-mode toggles for collection modules — canonical view-types catalogue (`Table` + `Cards` defaults, optional `Calendar` / `Timeline` / `Kanban` / `Gantt`) + per-(user, collection) persisted choice via `ViewToggleLayout` | executed | 2026-05-29 |
| [AgDR-0208](AgDR-0208-in-app-help-route-driver-js-tour-launcher-plus-external-docs.md) | In-app help — `/help` shell route (tour launcher + contextual hints + external-docs link) NOT a full in-app docs viewer; external Astro Starlight (per AgDR-0145) remains the canonical docs site | executed | 2026-05-29 |
| [AgDR-0209](AgDR-0209-tanstack-table-via-shadcn-data-table-as-canonical-table-engine.md) | TanStack Table v8 via shadcn/ui Data Table as the canonical table engine | executed | 2026-05-29 |
| [AgDR-0210](AgDR-0210-co-located-service-databases-on-shared-postgres-self-healing-init-and-all-db-backup.md) | Co-located service databases on the shared PostgreSQL — self-healing init + all-DB backup | executed | 2026-05-29 |
| [AgDR-0211](AgDR-0211-vale-as-prose-terminology-linter.md) | Vale as the prose / terminology linter — markup-aware docs style + deprecated-term enforcement | executed | 2026-05-29 |
| [AgDR-0212](AgDR-0212-responsive-mobile-first-frontend-baseline.md) | Responsive, mobile-first frontend baseline — progressive enhancement + content-based breakpoints | executed | 2026-05-29 |
| [AgDR-0213](AgDR-0213-resource-sharing-visibility-fork-model.md) | Resource sharing, visibility & fork model — owner + membership roles, three-tier visibility, copy-with-lineage | executed | 2026-05-30 |
| [AgDR-0214](AgDR-0214-forge-management-cli-tea-and-scoped-agent-token.md) | Forge management CLI — `tea` + scoped agent token for programmatic Forgejo operations | executed | 2026-05-30 |
| [AgDR-0215](AgDR-0215-operational-surface-frontmatter-and-sre-inventory.md) | `operational_surface` frontmatter field + SRE operational-surfaces inventory | executed | 2026-05-30 |
| [AgDR-0216](AgDR-0216-freemium-feature-gating-policy.md) | Freemium feature-gating policy — two-axis gate (action-class × data-layer) tuned by a value metric | executed | 2026-05-31 |
| [AgDR-0217](AgDR-0217-ai-resolution-layer-over-command-palette-spi.md) | AI / natural-language resolution layer over the command-palette federated provider SPI (`ask` mode) | executed | 2026-06-01 |
| [AgDR-0218](AgDR-0218-self-host-inapp-model-mistral-eu-sovereign.md) | Self-hosted open-weight model for customer-facing in-app AI — Mistral (NeMo 12B / Mistral Small) over Gemma 4 and Qwen 3, on European-sovereignty grounds | executed | 2026-06-02 |
| [AgDR-0219](AgDR-0219-self-host-inference-engine-ollama.md) | Self-hosted inference engine — Ollama (CPU-now, OpenAI-compatible) behind LiteLLM, with a vLLM trip-wire for the GPU node | executed | 2026-06-02 |
| [AgDR-0220](AgDR-0220-text-alignment-left-body-center-short-headings.md) | Text alignment — left-aligned body everywhere, centered reserved for short (≤2-line) headings on marketing surfaces only | executed | 2026-06-02 |
| [AgDR-0221](AgDR-0221-skill-command-authoring-discipline.md) | Skill/command authoring discipline: concise, principle-over-enumeration, exhaustive-via-discovery, evergreen | executed | 2026-06-03 |
| [AgDR-0222](AgDR-0222-fault-discovery-methodology-for-verification-skills.md) | Fault-discovery methodology for verification skills: breadth × depth × effectiveness — and finding-resolution routing | executed | 2026-06-03 |
| [AgDR-0223](AgDR-0223-paved-road-file-delivery-model.md) | Paved-road file-delivery model: managed by default, override-or-generate for the specific, no merge | executed | 2026-06-03 |
| [AgDR-0224](AgDR-0224-module-kind-taxonomy-shell-surface-placement.md) | Module-KIND taxonomy + per-kind shell-surface placement — PRODUCT / SYSTEM-SHELL / CROSS-CUTTING / SHARED-SERVICE, set by the CQRS deletion test, orthogonal to platform and layout | executed | 2026-06-05 |
| [AgDR-0225](AgDR-0225-product-crud-lifecycle-base-service-and-history-projection.md) | Product CRUD-lifecycle as a shared capability — one base service (soft-delete / restore / batch over a query client-extension) + history as a read-model projection over the audit log | executed | 2026-06-06 |
| [AgDR-0226](AgDR-0226-ux-maturity-verification-skill.md) | ux-sweep: a UX-maturity verification skill — craft-sweep's two-tier oracle on browser-test's live surface | executed | 2026-06-06 |
| [AgDR-0227](AgDR-0227-component-customization-discipline.md) | Component customization discipline — constrained primitive APIs (appearance via variants/tokens, `className` for layout), lint-enforced | executed | 2026-06-06 |
| [AgDR-0228](AgDR-0228-capability-coverage-manifest-and-ledger.md) | Capability-coverage manifest + diffable ledger as the persistent breadth substrate for verification skills | executed | 2026-06-06 |
| [AgDR-0229](AgDR-0229-surface-selection-by-concern-nature.md) | Surface-SELECTION by concern-nature — declare a UI concern's nature, the shell derives its surface (modal-vs-non-modal) and its window-size-class degradation; the sibling axis to AgDR-0224's surface-PLACEMENT | executed | 2026-06-08 |
| [AgDR-0230](AgDR-0230-page-shape-layout-paradigm-taxonomy.md) | Page-shape / layout-paradigm taxonomy — a closed axis of named page archetypes, each realised by a shell-blessed declarative factory (declare-once → shell-derives); orthogonal to module-KIND and view-renderer | executed | 2026-06-08 |
| [AgDR-0231](AgDR-0231-polymorphic-entity-identifiers-canonical-slug.md) | Polymorphic entity identifiers — one canonical entity-type slug, derived from the registry and shared by every cross-cutting overlay + the audit projection, mechanically guarded | executed | 2026-06-09 |
| [AgDR-0232](AgDR-0232-generic-entity-link-edge-overlay-and-graph-canvas-view.md) | Generic `EntityLink` directed-edge overlay (the binary generalization of the unary entity reference) + a graph/canvas collection view registered in the open view-type catalogue, with a mandatory accessible Table fallback | executed | 2026-06-11 |
| [AgDR-0233](AgDR-0233-reversibility-prompt-in-decision-process.md) | Reversibility reflex in the decision process — classify one-way vs two-way doors to calibrate deliberation speed, and tiebreak toward the most reversible option when evidence is inconclusive, installed advisory (skill prompt + template line), no new frontmatter field | executed | 2026-06-11 |
| [AgDR-0234](AgDR-0234-encryption-at-rest-luks-volume-encryption.md) | Encryption at rest for the live data volume — OS-level LUKS2/dm-crypt volume encryption | executed | 2026-06-12 |
| [AgDR-0235](AgDR-0235-regulated-electronic-signature-mechanism.md) | Regulated electronic-signature mechanism — identity-bound signature + re-auth at signing + immutable hash-linked manifest | executed | 2026-06-12 |
| [AgDR-0236](AgDR-0236-tamper-evident-audit-review-and-sealed-verifiable-export.md) | Tamper-evident audit-review projection + sealed verifiable export | executed | 2026-06-12 |
| [AgDR-0237](AgDR-0237-auditable-ai-action-provenance-and-human-signoff-mechanism.md) | Auditable AI-action provenance + mandatory human sign-off — machine-vs-human actor in the tamper-evident log, AI prepares and a human signs off | executed | 2026-06-12 |
| [AgDR-0238](AgDR-0238-playwright-agent-division-and-test-agents.md) | Agent-driven Playwright: MCP-vs-CLI division rule + vendor Test Agents adoption | executed | 2026-06-12 |
| [AgDR-0239](AgDR-0239-agent-ci-wait-work-in-progress-flow.md) | Agent CI-wait & work-in-progress flow baseline in `AGENTS.md` | executed | 2026-06-14 |
| [AgDR-0240](AgDR-0240-codegen-derived-default-editable-field-map-from-openapi-contract.md) | Codegen-derived default editable-field map from the OpenAPI contract | executed | 2026-06-16 |
| [AgDR-0241](AgDR-0241-ux-content-state-quality-baseline.md) | Frontend UX content & state quality baseline — empty states, no internal representations, error-message quality | executed | 2026-06-18 |
<!-- prettier-ignore-end -->
<!-- END_AGDR_INDEX -->

To add a new decision: use the `/decide` slash command or describe what you're deciding and the `decide` skill will pick it up. The pre-commit hook ([scripts/git-hooks/agdr-conformance.ts](../../scripts/git-hooks/agdr-conformance.ts)) will reject non-conformant records.
