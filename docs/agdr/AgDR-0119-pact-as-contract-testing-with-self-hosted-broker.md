---
id: AgDR-0119
timestamp: 2026-05-07T01:00:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: MIT
license_osi: true
cost_model: free-self-host
boring_choice: boring
synthesis_kind: forced-synthesis
user_validated_date: 2026-05-07
user_validated_by: Gabriel
operational_surface:
  - tool: pact
    locator: "Pact Broker UI — can-i-deploy / latest verification results"
    inspect: "contracts failing provider verification"
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/ci/.forgejo/workflows/contract-tests.yml
    sha256: 393f4ab6b3df212213e0f3611e35c5e3f2be7ad598a43db2e2394d5ed761eb40
  - subject: code
    mechanism: script
    invocation: automated
    script: scripts/fitness/run-pact-as-contract-testing-with-self-hosted-broker.sh
  - subject: deployment
    mechanism: script
    invocation: automated
    script: scripts/fitness/check-deployed-image.ts
    expect: { image_contains: 'pactfoundation/pact-broker' }
---

# Pact + self-hosted Pact Broker as the consumer-driven contract testing stack

> In the context of a paved-road with multiple internal services needing consumer-driven contract testing, where Pact is the de-facto OSS CDC framework with self-hostable Broker, I decided Pact with self-hosted Pact Broker as the contract testing stack, to achieve consumer-driven contracts with version compatibility matrix, accepting Pact Broker operational footprint.

## Standard search evidence

(Required by R43 because this AgDR is `synthesis_kind: forced-synthesis`.)

Consumer-Driven Contract testing frameworks evaluated before adopting Pact + self-hosted Pact Broker:

- **Pact** (<https://docs.pact.io/>) — de-facto CDC standard; multi-language clients; self-hostable Broker; chosen.
- **Spring Cloud Contract** (<https://spring.io/projects/spring-cloud-contract>) — JVM-ecosystem-only; YAML/Groovy DSL; wrong fit for our NestJS + TS stack.
- **Karate Contract Testing** (<https://karatelabs.github.io/karate/>) — Gherkin-based; HTTP-API focused; consumer-driven discipline is secondary.
- **Postman + Newman + Schema-Validation** — ad-hoc; no formal pact-file format; lock-in to Postman Cloud for collection sharing.
- **OpenAPI + Dredd / Schemathesis** (<https://github.com/apiaryio/dredd>, <https://schemathesis.readthedocs.io/>) — schema-driven testing; covers contract conformance but no consumer-driven workflow.

Verdict: Pact is the only OSS framework with a Broker concept (provider-side verification dispatch + version compatibility matrix) that fits our microservices integration testing scope.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Pact + self-hosted Pact Broker** | Industry-standard CDC since 2013; ~250k weekly dl; verified Atlassian/ING/Mercado Libre/Spotify/Shopify adopters; ThoughtWorks Tech Radar Adopt-adjacent; OLS continuity (^16.3.1); MIT OSS broker reuses existing Postgres+Docker+Caddy+WAL-G; behavioral contract verification beyond shape-only OpenAPI; centralised broker UI; can-i-deploy gate; future-proof multi-team/external consumer; AI agent safety substrate (PactFlow MCP positioning) | Pact JS v16 verbose DSL + provider state boilerplate (~30 LoC per consumer test); CI time +2-5 min per PR; 1 additional Docker container (~150-200MB RAM); learning curve ~0.5-1 day initial |
| Pactflow SaaS hosted | Zero infra; bidirectional contracts feature; SSO/RBAC; SLA support | **Paid ~$300-400/mo team plans** (free tier capped 5 contracts useless past MVP); vendor lock-in SmartBear; clash with AgDR-0003 free-self-host |
| OpenAPI-as-contract only (no Pact) | Zero new service; leverages AgDR-0075 nestjs-zod + openapi-typescript + Schemathesis | Catches shape mismatches not behavioral; no centralised broker; no can-i-deploy gate; no graph visibility cross-repo |
| File-based pacts (Pact lib, NO broker) | No additional service | Awkward cross-repo workflow (manual artifact passing); loses central registry + history + can-i-deploy gate |
| Pactum (newer Node-native) | Node.js focused | Different paradigm than CDC; smaller community (~30k weekly dl); not a Pact substitute |
| Spring Cloud Contract | Mature in JVM ecosystem | Irrelevant for our TS/Node stack |

## Decision

Chosen: **Pact (`@pact-foundation/pact ^16`) + self-hosted Pact Broker (`pactfoundation/pact-broker` Docker) + mandatory `can-i-deploy` gate + Schemathesis spec compliance complement + AI agent integration**, because:

1. **Choose Boring Technology framework rigorously applied** — Pact is the verified industry boring incumbent for CDC since 2013 (~250k weekly dl, Fowler/Newman framework, Atlassian/ING/Mercado Libre/Spotify/Shopify adopters, ThoughtWorks Tech Radar Adopt-adjacent, OLS production continuity).
2. **Glyph 2024 within-segment boring** — Pact Broker reuses Postgres + Docker Compose + Caddy + WAL-G infrastructure already committed; zero new ecosystem boundary crossed; just 1 additional container in stack.
3. **User's specific context justifies "fait bien direct"** — multi-dev (not solo) + autonomous AI agents shipping across separate frontend/backend repos + paved road template serving multiple future projects that may scale to multi-team or external consumers; the ~1 day setup + ~30 LoC per consumer test cost is acceptable vs the value.
4. **AI-agent safety substrate** — emerging 2025-2026 evidence (PactFlow MCP Server + Agent Skills) positions Pact as cross-repo coordination safety net for autonomous AI commits; `can-i-deploy` gate blocks AI agent shipping breaking changes without consumer verification.
5. **Mandatory implementation properties**:
 - Self-hosted Broker (NOT Pactflow SaaS) per AgDR-0003 free-self-host
 - `can-i-deploy` gate MANDATORY in deployment pipeline (AgDR-0109) — without it Pact infrastructure is theatre
 - Provider state setup pattern documented in paved-road template
 - Schemathesis runtime fuzzing complement (catches OpenAPI-spec-vs-implementation drift Pact misses)
 - AI agent integration formalized (reads OpenAPI + pacts → generates consumer expectations + provider states)
6. **OLS production continuity** — direct adoption (`@pact-foundation/pact ^16.3.1` already in OLS).
7. **Eliminations**: **Pactflow SaaS** rejected (paid + lock-in + clash AgDR-0003); **OpenAPI-only** rejected (catches shape not behavior, no broker, no can-i-deploy); **File-based pacts** rejected (awkward cross-repo, loses registry); **Pactum** rejected (different paradigm, smaller community); **Spring Cloud Contract** rejected (JVM); **Defer entirely** rejected (multi-dev + AI agents + paved road template = enough complexity to justify Pact day 1).
8. **Trade-offs accepted**: Pact JS v16 verbose DSL + provider state boilerplate (mitigated by AI agent generating handlers from OpenAPI + pacts); CI time +2-5 min per PR (acceptable); 1 additional container ~150-200MB RAM (acceptable on OVH VPS Comfort/Elite23); learning curve ~0.5-1 day initial (one-time cost for paved road template).
9. **Zero McKinley innovation token spent** — within-segment boring industry standard for contract testing + reuses existing infrastructure ecosystem.

## Consequences

### Dependencies (every paved-road project)

```jsonc
// frontend devDependencies
{
 "@pact-foundation/pact": "^16",
 "@pact-foundation/pact-node": "^16" // CLI for can-i-deploy
}

// backend devDependencies
{
 "@pact-foundation/pact": "^16",
 "@pact-foundation/pact-node": "^16"
}
```

### Pact Broker self-hosted (`docker-compose.yml`)

```yaml
services:
 pact-broker:
 image: pactfoundation/pact-broker:latest
 restart: unless-stopped
 environment:
 PACT_BROKER_DATABASE_URL: postgres://pact_broker:${PACT_DB_PASSWORD}@postgres:5432/pact_broker
 PACT_BROKER_BASIC_AUTH_USERNAME: ${PACT_BROKER_USER}
 PACT_BROKER_BASIC_AUTH_PASSWORD: ${PACT_BROKER_PASSWORD}
 PACT_BROKER_PUBLIC_HEARTBEAT: "true"
 networks: [app_net]
 deploy:
 resources:
 limits:
 memory: 256M
 cpus: '0.5'
```

- **Postgres schema** : `pact_broker` (separate from app schema, same Postgres instance per [AgDR-0083](AgDR-0083-postgresql-as-the-canonical-database.md))
- **Caddy reverse proxy** : `pact.example.com` with basic auth (per [AgDR-0103](AgDR-0103-caddy-as-the-edge-reverse-proxy.md))
- **WAL-G backups** : automatically cover `pact_broker` schema (per [AgDR-0087](AgDR-0087-wal-g-as-physical-backup-pitr.md))
- **Credentials** : `PACT_BROKER_USER` / `PACT_BROKER_PASSWORD` stored in OVH Secret Manager ([AgDR-0105](AgDR-0105-ovhcloud-secret-manager-as-secrets-management.md))

### Consumer pact tests (frontend, Vitest 4)

```ts
// frontend test/pacts/users.consumer.spec.ts
import { PactV3, MatchersV3 } from '@pact-foundation/pact';
import path from 'node:path';

const provider = new PactV3({
 consumer: 'frontend-spa',
 provider: 'backend-api',
 dir: path.resolve(process.cwd(), 'pacts'),
});

describe('User API consumer', () => {
 it('GET /users/{id} returns user', async () => {
 provider
.given('user 123 exists') // provider state — backend must set up this state
.uponReceiving('a request for user 123')
.withRequest({ method: 'GET', path: '/users/123' })
.willRespondWith({
 status: 200,
 body: { id: '123', email: MatchersV3.email() }
 });

 await provider.executeTest(async (mockServer) => {
 const res = await fetch(`${mockServer.url}/users/123`);
 expect(await res.json()).toMatchObject({ id: '123' });
 });
 });
});
```

### Provider verification (backend, Jest 30 + supertest per [AgDR-0113](AgDR-0113-jest-swc-as-backend-test-framework.md))

```ts
// backend test/pacts/provider.spec.ts
import { Verifier } from '@pact-foundation/pact';

it('Provider verifies all consumer pacts', async () => {
 await new Verifier({
 provider: 'backend-api',
 providerBaseUrl: 'http://localhost:3000',
 pactBrokerUrl: 'https://pact.example.com', <!-- # agdr-skip-url-check -->
 pactBrokerUsername: process.env.PACT_BROKER_USER,
 pactBrokerPassword: process.env.PACT_BROKER_PASSWORD,
 publishVerificationResult: true,
 providerVersion: process.env.GITHUB_SHA,
 consumerVersionSelectors: [{ mainBranch: true }, { deployedOrReleased: true }],
 stateHandlers: {
 'user 123 exists': async () => {
 // seed test DB with user 123 via Prisma
 await prisma.user.create({ data: { id: '123', email: 'user123@test.com' } });
 },
 },
 }).verifyProvider();
});
```

### CI workflow integration

**Frontend repo** (consumer):
- Run consumer pact tests in CI (PR + main)
- Publish pacts to broker on `main` merge with `pact-broker publish`
- Tag pacts with git SHA

**Backend repo** (provider):
- Run provider verification on PR (against latest main consumer pacts)
- On `main` merge: run verification + publish results to broker
- **`can-i-deploy` gate MANDATORY before prod deploy** :
 ```bash
 pact-broker can-i-deploy \
 --pacticipant backend-api \
 --version $GITHUB_SHA \
 --to-environment production
 ```
 Exit code non-zero blocks deploy ([AgDR-0109](AgDR-0109-deployment-promotion-strategy.md) integration)

### Schemathesis complement (runtime spec compliance)

Pact catches what consumers actually use. **Schemathesis catches drift between OpenAPI spec and implementation** that Pact will miss:
- CI job runs `schemathesis run --checks all <openapi.yaml>` against ephemeral backend container
- Property-based fuzzing generates valid requests per spec, verifies responses match
- Complementary to Pact, not substitute

### AI agent integration (force multiplier)

- Paved-road slash command `/generate-pact-from-openapi` reads `openapi.yaml` + existing pacts → generates consumer pact tests with realistic faker data + corresponding provider state handlers
- AI agent ([AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md)) drastically reduces per-endpoint boilerplate cost
- Makes Pact economically viable at solo+AI-agents scale (~30 LoC per endpoint becomes auto-generated, human reviews)
- PactFlow MCP Server (2025) optional integration for IDE-level Pact awareness

### Provider state pattern (mandatory documentation)

- Provider state handlers seed test data per consumer expectation
- Common provider state library shared across NestJS services in `test/pact-states/`
- Convention: state names use `<entity> <state-description>` format (e.g., `'user 123 exists'`, `'tenant has premium plan'`)
- Cleanup after each verification via Prisma transactions

### Trip wires (future evolution)

- **Pactflow SaaS** if Pact Broker maintenance becomes pénible (low risk, broker is low-touch)
- **Bidirectional contracts** (Pactflow Pro feature) for external partners consuming via OpenAPI without writing pacts
- **Message contracts** for async/event-driven flows (BullMQ jobs per [AgDR-0094](AgDR-0094-bullmq-as-background-jobs.md))

### Re-evaluation triggers

- Pact Foundation abandons project (low risk, 13+ years OSS)
- Pact JS v17 introduces breaking changes requiring migration
- Industry shifts to OpenAPI-only contract pattern (would simplify stack)
- Postman State of API survey contract testing adoption drops below 10% (currently 17%)

### Migration path if superseded

- Consumer pacts are JSON files standardized — alternative consumer-driven tools could ingest
- Provider verification interface is HTTP — alternative tools could swap
- Migration cost: ~1-2 weeks for typical paved-road project + broker data export

### OLS reference

OLS uses `@pact-foundation/pact ^16.3.1` for both consumer (frontend) and provider (backend). Direct continuity. Paved road additions: self-hosted broker (vs OLS's setup), `can-i-deploy` gate mandatory, Schemathesis complement, AI agent integration formalized.

## Baseline & Deviations

**Baseline:** [Pact — Getting started + Broker deployment docs](https://docs.pact.io/) + [Pact Broker (self-hosted) Docker image](https://hub.docker.com/r/pactfoundation/pact-broker) + [`can-i-deploy` workflow](https://docs.pact.io/pact_broker/can_i_deploy) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260509062003/https://docs.pact.io/
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Broker hosting | Pact docs present Pactflow SaaS and self-hosted Broker as parallel options; Pactflow is the actively-marketed default | Self-hosted `pactfoundation/pact-broker` Docker, reusing app Postgres (separate `pact_broker` schema), behind Caddy with basic auth | AgDR-0003 free-self-host cost model rules out Pactflow paid tier (~€300-400/mo team plans); free tier capped at 5 contracts (useless past MVP); broker is low-touch and reuses existing infra |
| `can-i-deploy` usage | Pact docs document `can-i-deploy` as a recommended pre-deploy check | Mandatory deployment-blocking gate in pre-prod CI (AgDR-0109 promotion pipeline) | Without `can-i-deploy` enforcement the entire Pact infrastructure is theatre; sharper than vendor's "recommended" posture |
| Authentication | Vendor docs allow basic auth, OAuth/OIDC (Pactflow), or no auth on self-hosted | Basic auth via `PACT_BROKER_BASIC_AUTH_USERNAME` / `PACT_BROKER_BASIC_AUTH_PASSWORD` stored in OVH Secret Manager (AgDR-0105) | Basic auth is the documented self-hosted minimum; OAuth/OIDC is a Pactflow-only premium feature; OVH Secret Manager integration is paved-road-specific |
| Spec-compliance complement | Pact docs scope to consumer-driven contracts only | Layer Schemathesis (`--checks all`) on top to catch OpenAPI-spec-vs-implementation drift Pact (by design) does not see | Pact covers what consumers actually use; Schemathesis covers full spec surface; complementary, not substitute — explicitly out of vendor scope |
| Consumer version selectors | Vendor docs list several selector strategies (mainBranch, deployedOrReleased, tag) | `[{ mainBranch: true }, { deployedOrReleased: true }]` mandated combination | Documented vendor-supported selectors; sharpening defaults rather than diverging from them |

## Artifacts

- This AgDR
- Pact official: <https://pact.io>
- Pact Foundation GitHub: <https://github.com/pact-foundation>
- @pact-foundation/pact JS (MIT): <https://github.com/pact-foundation/pact-js>
- Pact Broker OSS (MIT): <https://github.com/pact-foundation/pact_broker>
- Pact Broker Docker image: <https://hub.docker.com/r/pactfoundation/pact-broker>
- Martin Fowler — Consumer-Driven Contracts (foundational): <https://martinfowler.com/articles/consumerDrivenContracts.html>
- Martin Fowler — ContractTest bliki: <https://martinfowler.com/bliki/ContractTest.html>
- Sam Newman — Building Microservices 2nd ed (CDC chapter): <https://samnewman.io/books/building_microservices_2nd_edition/>
- ThoughtWorks Tech Radar — Consumer-driven contract testing: <https://www.thoughtworks.com/radar/techniques/consumer-driven-contract-testing>
- Microsoft Engineering Playbook — CDC Testing: <https://microsoft.github.io/code-with-engineering-playbook/automated-testing/cdc-testing/>
- Postman State of API Report 2025 (17% CDC adoption): <https://www.postman.com/state-of-api/2025/>
- Pactflow SaaS (rejected — paid lock-in): <https://pactflow.io>
- PactFlow MCP Server for AI agents (2025): <https://pactflow.io/blog/pactflow-mcp-server/>
- Pact AI tools docs: <https://docs.pact.io/ai_tools/installation>
- Schemathesis (runtime spec compliance complement): <https://github.com/schemathesis/schemathesis>
- npm trends @pact-foundation/pact vs pactum: <https://npmtrends.com/@pact-foundation/pact-vs-pactum>
- Choose Boring Technology (McKinley 2015): <https://mcfunley.com/choose-boring-technology>
- Glyph 2024 — Against Innovation Tokens: <https://blog.glyph.im/2024/07/against-innovation-tokens.html>
- Related: [AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md) (AI agent OpenAPI+pacts → handlers integration), [AgDR-0083](AgDR-0083-postgresql-as-the-canonical-database.md) (Postgres pact_broker schema), [AgDR-0064](AgDR-0064-nestjs-with-express-adapter-as-backend-framework.md) (NestJS provider verification), [AgDR-0075](AgDR-0075-rest-openapi-zod-driven-as-api-style.md) (OpenAPI source for Schemathesis complement), [AgDR-0103](AgDR-0103-caddy-as-the-edge-reverse-proxy.md) (Caddy reverse proxy for broker), [AgDR-0100](AgDR-0100-docker-compose-as-container-orchestration.md) (Pact Broker container), [AgDR-0105](AgDR-0105-ovhcloud-secret-manager-as-secrets-management.md) (broker credentials in OVH Secret Manager), [AgDR-0087](AgDR-0087-wal-g-as-physical-backup-pitr.md) (broker DB backed up), [AgDR-0094](AgDR-0094-bullmq-as-background-jobs.md) (future: message contracts for async flows), [AgDR-0109](AgDR-0109-deployment-promotion-strategy.md) (can-i-deploy gate before prod), [AgDR-0113](AgDR-0113-jest-swc-as-backend-test-framework.md) (provider verification via Jest), [AgDR-0114](AgDR-0114-msw-as-frontend-api-mocking.md) (MSW handlers complement consumer pacts in unit tests)
- OLS reference: OLS lines 244, 255 — OLS uses `@pact-foundation/pact ^16.3.1` consumer + provider. Direct continuity.
