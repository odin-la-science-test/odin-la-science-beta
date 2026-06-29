---
id: AgDR-0148
timestamp: 2026-05-07T07:00:00Z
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
operational_surface:
  - tool: unleash
    locator: "Unleash UI — feature toggles list"
    inspect: "stale or orphaned flags long past rollout to retire"
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/backend/apps/api/src/modules/feature-flags/feature-flags.module.ts
    sha256: e203c49d7643f3f2d0f82e20b5d94690b6904c4ed896686c3aaf9c9233ad32be
  - subject: deployment
    mechanism: script
    invocation: automated
    script: scripts/fitness/check-deployed-image.ts
    expect: { image_contains: 'unleashorg/unleash-server' }
---

# Unleash self-hosted as the feature flag platform with native server SDK + OpenFeature on the frontend

> In the context of a paved-road needing a self-hosted feature-flag platform, where Unleash is the Apache-2.0 Postgres-backed OSS server, I decided Unleash with the native `unleash-client` SDK server-side and OpenFeature on the React frontend, to achieve self-host data control plus frontend vendor-portability, accepting that no maintained OpenFeature server-side Unleash provider exists.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Unleash self-hosted + OpenFeature SDK** | Apache-2.0 OSS; ~12k stars; verified enterprise adopters (SAP/Wayfair/Lloyds/Generali/Telenor/NAV/FINN.no/Getty Images); Postgres-backed (AgDR-0083 reuse); free unlimited flags; built-in environments + gradual rollouts + kill switches + multi-tenant constraints + event log; OpenFeature CNCF spec for future-proof provider swap | 1 additional container (mitigated: reuses Postgres); Norwegian-led OSS small core team (~5 maintainers, mitigated by enterprise adopter community + Apache-2.0 forkability) |
| GrowthBook | Strong A/B experimentation + Bayesian/Frequentist stats | **MongoDB backend clash AgDR-0083**; overkill v1 (trip wire if experimentation genuinely needed) |
| PostHog flags (self-hosted) | Built-in PostHog suite (analytics + flags + replay) | **PostHog sunsetted self-hosted support 2024-2025** (no security patches); ClickHouse + Kafka + Postgres + Redis 4-6GB RAM heavy; only viable as PostHog Cloud EU paid (clash AgDR-0003) |
| OpenFeature spec only (no impl) | CNCF vendor-neutral abstraction | Spec, not implementation — needs provider (Unleash chosen) |
| LaunchDarkly | Polished enterprise standard (Atlassian/Calendly/Square adopters); SSO/SAML/audit native | $8.33/seat/mo paid clash AgDR-0003; trip wire only if SOC 2 mandates managed vendor |
| Flagsmith | OSS BSD-3 self-hosted | ~5k stars (smaller than Unleash 12k); no decisive advantage |
| DIY Postgres `feature_flags` table | Zero new infra; ~150 LoC NestJS guard | Reinvents targeting rules + gradual rollout hashing + SDK streaming + audit trail + multi-env promotion; production-grade framing rejects this (per user feedback `user_team_context`) |

## Decision

Chosen: **Unleash self-hosted (Apache-2.0) + native `unleash-client` SDK server-side + OpenFeature (`@openfeature/react-sdk` + `@openfeature/unleash-web-provider`) on the frontend + Postgres-backed + multi-tenant constraints on tenantId + audit log forwarding to AgDR-0136 + Unleash Edge for frontend evaluation**, because:

1. **Choose Boring Technology framework rigorously applied** — Unleash is the verified boring incumbent for self-hosted feature flags in 2026 (~12k stars, Apache-2.0, Postgres-backed; SAP/Wayfair/Lloyds/Generali/Telenor/NAV adopters); free unlimited flags + no enterprise paywall on core flag features.
2. **Glyph 2024 within-ecosystem boring** — Unleash reuses existing Postgres ([AgDR-0083](AgDR-0083-postgresql-as-the-canonical-database.md)) + Docker Compose ([AgDR-0100](AgDR-0100-docker-compose-as-container-orchestration.md)) + Caddy ([AgDR-0103](AgDR-0103-caddy-as-the-edge-reverse-proxy.md)) + WAL-G backup ([AgDR-0087](AgDR-0087-wal-g-as-physical-backup-pitr.md)) ecosystems; only adds 1 container.
3. **Production-grade B2B SaaS framing per user feedback** — DIY Postgres table is solo-dev simplification rejected by user feedback memory `user_team_context.md` mandating production-grade framing; Unleash provides mature ecosystem for targeting + rollout + audit that DIY would reinvent badly.
4. **OpenFeature on the frontend only** — CNCF Incubating since November 2023; the React frontend uses `@openfeature/react-sdk` + `@openfeature/unleash-web-provider` so component-level evaluation stays vendor-neutral. **Server-side has no maintained OpenFeature Unleash provider** (the former `@openfeature/unleash-provider` / `@openfeature/js-unleash-provider` packages are unpublished from npm as of May 2026; `js-sdk-contrib` ships only `unleash-web`), so the NestJS backend uses Unleash's native `unleash-client` SDK directly — wrapped in `FeatureFlagsService` so a future platform swap is a one-module rewrite rather than call-site churn.
5. **Multi-tenant via Unleash constraints** — native `tenantId` context strategy integrates with CASL+RLS scope per [AgDR-0135](AgDR-0135-casl-postgres-rls-as-authorization-stack.md); enables per-tenant feature gating (beta tenants get feature X, enterprise tier gets feature Y).
6. **Audit log integration** — Unleash event log forwarded to AgDR-0136 audit pipeline (flag mutations = SOC 2-relevant security events).
7. **Frontend via Unleash Edge** — additional Docker container exposing safe evaluation API to React; prevents flag config exposure to browser (security).
8. **Eliminations**: GrowthBook (MongoDB clash AgDR-0083, overkill v1); PostHog flags (sunsetted self-hosted; ClickHouse+Kafka heavy); LaunchDarkly (paid AgDR-0003); Flagsmith (smaller community); DIY (production-grade framing rejects reinventing wheel); OpenFeature alone (spec, not impl).
9. **Trip wires documented** — Unleash Pro $75/seat for SSO/SAML/audit-extended (when SOC 2 auditor mandates); GrowthBook alongside Unleash if A/B experimentation with statistical rigor needed; LaunchDarkly migration if managed vendor required (OpenFeature provider swap is mechanical).
10. **Paired with product analytics SEPARATE AgDR** — flags = Unleash; analytics = separate future AgDR (likely Plausible self-hosted or PostHog Cloud EU); do NOT couple in v1.
11. **Zero McKinley innovation token spent**.

## Consequences

### Infrastructure (Docker Compose extension)

```yaml
# docker-compose.yml — extend existing
services:
 unleash:
 image: unleashorg/unleash-server:latest
 restart: unless-stopped
 environment:
 DATABASE_URL: postgres://unleash:${UNLEASH_DB_PASSWORD}@postgres:5432/unleash
 DATABASE_SSL: "false"
 INIT_ADMIN_API_TOKENS: ${UNLEASH_ADMIN_TOKEN}
 INIT_CLIENT_API_TOKENS: ${UNLEASH_CLIENT_TOKEN}
 networks: [app_net]
 deploy:
 resources:
 limits:
 memory: 512M
 cpus: '0.5'

 unleash-edge:
 image: unleashorg/unleash-edge:latest
 restart: unless-stopped
 command: edge --upstream-url http://unleash:4242 <!-- # agdr-skip-url-check -->
 environment:
 UPSTREAM_URL: http://unleash:4242 <!-- # agdr-skip-url-check -->
 EDGE_TOKENS: ${UNLEASH_EDGE_TOKEN}
 networks: [app_net]
 depends_on: [unleash]
 deploy:
 resources:
 limits:
 memory: 256M
 cpus: '0.25'
```

- **Postgres schema** : `unleash` (separate from app schema, same Postgres instance per [AgDR-0083](AgDR-0083-postgresql-as-the-canonical-database.md))
- **Caddy reverse proxy** : `flags.example.com` with basic auth (per [AgDR-0103](AgDR-0103-caddy-as-the-edge-reverse-proxy.md))
- **WAL-G backups** : automatically cover `unleash` schema (per [AgDR-0087](AgDR-0087-wal-g-as-physical-backup-pitr.md))
- **Credentials** : `UNLEASH_ADMIN_TOKEN` / `UNLEASH_CLIENT_TOKEN` / `UNLEASH_EDGE_TOKEN` stored in OVH Secret Manager ([AgDR-0105](AgDR-0105-ovhcloud-secret-manager-as-secrets-management.md))

### Backend SDK (NestJS) — native `unleash-client`

No maintained OpenFeature server-side Unleash provider exists (see Decision §4), so the backend uses the native Unleash Node SDK directly, wrapped in a typed `FeatureFlagsService`:

```ts
// src/modules/feature-flags/feature-flags.module.ts
import { Module } from '@nestjs/common';
import { startUnleash, type Unleash } from 'unleash-client';
import { FeatureFlagsService } from './feature-flags.service';

@Module({
 providers: [
 {
 provide: 'UNLEASH_CLIENT',
 useFactory: (): Promise<Unleash> =>
 startUnleash({
 url: process.env.UNLEASH_URL,
 appName: process.env.OTEL_SERVICE_NAME,
 customHeaders: { Authorization: process.env.UNLEASH_API_TOKEN },
 refreshInterval: 15_000,
 }),
 },
 FeatureFlagsService,
 ],
 exports: [FeatureFlagsService],
})
export class FeatureFlagsModule {}
```

```ts
// usage via the typed service (multi-tenant context passed through)
import type { Context } from 'unleash-client';

const ctx: Context = { userId, properties: { tenantId } };
const isEnabled = featureFlags.bool('new-checkout', false, ctx);
```

### Frontend SDK (React) — OpenFeature + Unleash Edge

```ts
// src/feature-flags/provider.tsx
import { OpenFeatureProvider, useFlag } from '@openfeature/react-sdk';
import { UnleashWebProvider } from '@openfeature/unleash-web-provider';

const provider = new UnleashWebProvider({
 url: 'https://flags.example.com/api/frontend', <!-- # agdr-skip-url-check -->
 clientKey: process.env.VITE_UNLEASH_FRONTEND_TOKEN,
 appName: 'frontend',
});

await OpenFeature.setProvider(provider);

// Usage in component
function CheckoutPage() {
 const { value: useNewCheckout } = useFlag('new-checkout', false);
 return useNewCheckout ? <NewCheckout /> : <OldCheckout />;
}
```

### Multi-tenant feature gating

Build a per-request Unleash `Context` from the authenticated user and pass it to each `FeatureFlagsService` call (the native SDK has no global-context setter, so context is explicit per evaluation — which is also concurrency-safe):

```ts
// src/auth/tenant-context.util.ts
import type { Context } from 'unleash-client';
import type { Request } from 'express';

export function unleashContext(req: Request): Context {
 return {
 userId: req.user?.id,
 properties: { tenantId: req.user?.tenantId, tenantTier: req.user?.tier },
 };
}

// usage
const enabled = featureFlags.bool('new-checkout', false, unleashContext(req));
```

Configure Unleash strategies on `tenantId` constraint (UI in flag editor) :
- `enterprise-feature-X` : enabled for `tenantTier IN ['enterprise']`
- `beta-feature-Y` : enabled for `tenantId IN ['tenant-A', 'tenant-B']`
- `gradual-rollout-Z` : 10% gradual rollout strategy hashed on `tenantId`

### Audit log integration

Unleash event log webhook → AgDR-0136 audit pipeline :

```ts
// Unleash UI: configure webhook addon → POST to /api/internal/unleash-audit
// Backend handler:
@Post('/internal/unleash-audit')
async handleUnleashEvent(@Body() event: UnleashEvent) {
 await this.auditLog.record({
 actor_type: 'system',
 actor_id: 'unleash',
 action: 'feature_flag.toggled',
 resource_type: 'feature_flag',
 resource_id: event.featureName,
 changes: { before: event.preData, after: event.data },
 metadata: { environment: event.environment, tenantConstraint: event.constraints },
 });
}
```

Per AgDR-0136 mandatory event allowlist : `feature_flag.changed` is in `Admin/config` category.

### Trip wires for paid tier upgrade

| Trip wire condition | Action |
|---|---|
| **SOC 2 auditor mandates SSO/SAML + change-approval workflow** | Migrate to Unleash Pro ($75/seat/mo) OR LaunchDarkly via OpenFeature provider swap |
| **Dedicated experimentation team needs Bayesian/Frequentist stats** | Add **GrowthBook ALONGSIDE Unleash** (flags stay in Unleash, experiments in GrowthBook) |
| **Self-hosting Unleash becomes ops drag** | Migrate to **Unleash Cloud** (managed, same product, AGPL-compatible) |
| **Multi-region deploy** | Re-evaluate Unleash Edge multi-region setup |

### Re-evaluation triggers

- Unleash project health declines (Norwegian core team stalls; mitigated by Apache-2.0 fork option)
- OpenFeature spec breaking changes
- LaunchDarkly drops pricing dramatically (unlikely)
- PostHog re-enables self-hosted with security patches (would unify flags + analytics)

### Migration path if superseded

- Frontend: OpenFeature abstraction enables provider swap with **mechanical migration** (change the web provider in the React provider config, no component rewrite). Maintained server-side OpenFeature providers exist for LaunchDarkly, Flagsmith, GrowthBook, ConfigCat — a future platform with a server provider could re-introduce the abstraction backend-side.
- Server: today the backend wraps the native `unleash-client` in `FeatureFlagsService`; swapping platforms means rewriting that one module against the new SDK (or its OpenFeature provider if one exists) — call sites using `featureFlags.bool(...)` stay unchanged.
- Migration cost : ~1-2 hours per repo

### OLS reference

OLS does NOT have a feature flag platform. Paved road introduces Unleash as canonical pattern.

### Pair with product analytics (separate future AgDR)

Feature flags AgDR-0148 = flag platform decision (Unleash). Product analytics is a **separate concern** with its own decision (PostHog Cloud EU, Plausible self-hosted, Umami self-hosted, Matomo self-hosted) — pair when both adopted to enable measurable A/B testing on flag rollouts.

## Baseline & Deviations

**Baseline:** [Unleash — Getting started + Self-hosting docs](https://docs.getunleash.io/) + [OpenFeature spec + Provider model](https://openfeature.dev/specification/) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260515100438/https://docs.getunleash.io/
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Frontend SDK consumption | Unleash docs show Unleash Proxy or Unleash Edge as frontend gateway; Server SDK in browser is documented as anti-pattern | Unleash Edge container exclusively for React frontend evaluation | Aligned with the Edge recommendation; explicitly forbids Server SDK in browser as a paved-road rule |
| Server provider abstraction | OpenFeature contrib formerly shipped a server-side Unleash provider | Native `unleash-client` SDK server-side (no OpenFeature wrapper) | The OpenFeature server-side Unleash provider (`@openfeature/unleash-provider` / `@openfeature/js-unleash-provider`) is **unpublished from npm** as of May 2026 and `js-sdk-contrib` ships only `unleash-web` (browser). Using the native SDK is the only maintained server path; portability is preserved by wrapping it in `FeatureFlagsService` (one-module swap) instead of a non-existent provider |
| Frontend provider abstraction | Unleash docs primarily show the native Unleash proxy-client in app code | OpenFeature `@openfeature/react-sdk` + `@openfeature/unleash-web-provider` (the maintained browser provider) | Decouples React component code from the flag vendor (CNCF provider model) so a future frontend swap is config-only |
| Storage backend | Unleash Docker quick-start uses dedicated Postgres instance | Shared Postgres instance with separate `unleash` schema, reusing existing WAL-G backups | Aligns with AgDR-0083 single-Postgres ecosystem; avoids a second datastore |
| Audit log | Unleash native event log surfaced via UI / API | Webhook addon forwarding events to AgDR-0136 audit pipeline | Centralised audit per AgDR-0136 (SOC 2 evidence in one place) rather than two log surfaces |

## Artifacts

- This AgDR
- Unleash official: <https://www.getunleash.io>
- Unleash GitHub (Apache-2.0): <https://github.com/Unleash/unleash>
- Unleash Edge GitHub: <https://github.com/Unleash/unleash-edge>
- OpenFeature CNCF project: <https://www.cncf.io/projects/openfeature/>
- OpenFeature spec: <https://openfeature.dev>
- unleash-client (native Node server SDK): <https://www.npmjs.com/package/unleash-client>
- Unleash Node SDK docs: <https://docs.getunleash.io/sdks/node>
- @openfeature/react-sdk: <https://www.npmjs.com/package/@openfeature/react-sdk>
- @openfeature/unleash-web-provider (browser provider): <https://www.npmjs.com/package/@openfeature/unleash-web-provider>
- OpenFeature JS SDK contrib (ships only unleash-web; no server Unleash provider): <https://github.com/open-feature/js-sdk-contrib/tree/main/libs/providers>
- Unleash project (homepage — adopters/case studies): <https://www.getunleash.io/>
- Feature Flags in Node.js with OpenFeature 2026 guide: <https://1xapi.com/blog/feature-flags-nodejs-openfeature-2026-guide>
- PostHog open-source feature flag tools comparison: <https://posthog.com/blog/best-open-source-feature-flag-tools>
- FlagShark Unleash vs GrowthBook vs Flipt vs Flagsmith 2026: <https://flagshark.com/blog/open-source-feature-flag-tools-compared-2026/>
- LaunchDarkly (rejected — paid AgDR-0003): <https://launchdarkly.com>
- GrowthBook (rejected — MongoDB clash AgDR-0083; trip wire for A/B): <https://www.growthbook.io>
- PostHog (rejected — self-hosted sunsetted; trip wire for managed): <https://posthog.com>
- Choose Boring Technology (McKinley 2015): <https://mcfunley.com/choose-boring-technology>
- Glyph 2024 — Against Innovation Tokens: <https://blog.glyph.im/2024/07/against-innovation-tokens.html>
- Related: [AgDR-0041](AgDR-0041-react-as-frontend-framework.md) (React 19 frontend SDK), [AgDR-0083](AgDR-0083-postgresql-as-the-canonical-database.md) (Postgres reuse), [AgDR-0064](AgDR-0064-nestjs-with-express-adapter-as-backend-framework.md) (NestJS backend SDK), [AgDR-0103](AgDR-0103-caddy-as-the-edge-reverse-proxy.md) (Caddy reverse proxy `flags.example.com`), [AgDR-0100](AgDR-0100-docker-compose-as-container-orchestration.md) (Docker Compose deployment), [AgDR-0105](AgDR-0105-ovhcloud-secret-manager-as-secrets-management.md) (OVH Secret Manager for tokens), [AgDR-0087](AgDR-0087-wal-g-as-physical-backup-pitr.md) (WAL-G covers unleash schema), [AgDR-0136](AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md) (audit log integration via webhook), [AgDR-0135](AgDR-0135-casl-postgres-rls-as-authorization-stack.md) (multi-tenant constraints integrate with CASL+RLS), [AgDR-0146](AgDR-0146-in-app-help-driver-js-component-patterns.md) (feature flags enable measurable in-app tour A/B testing — trip wire from AgDR-0146 satisfied)
- OLS reference: OLS lines 293-294, 326 — OLS has NO feature flag platform. Paved road introduces Unleash as canonical pattern.
