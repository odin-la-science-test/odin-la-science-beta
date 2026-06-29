---
id: AgDR-0113
timestamp: 2026-05-07T00:30:00Z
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
    config: templates/backend/apps/api/jest.config.ts
    sha256: b23d1a108f72650a1116763ccad120fecf7caca2514b614bdcdc91b7d9754f75
  - subject: code
    mechanism: script
    invocation: automated
    script: scripts/fitness/run-jest-swc-as-backend-test-framework.sh
---

# Jest 30 + @swc/jest + @nestjs/testing + Testcontainers as the backend test framework

> In the context of a NestJS backend on TypeScript strict, I decided that exact stack as the backend test framework, to achieve OLS continuity, fast SWC transpilation, and Testcontainers integration testing, accepting Jest's slower CI vs Vitest.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Jest 30 + @swc/jest** | NestJS-segment boring incumbent (verified ~35M weekly dl vs Vitest ~12M); `nest new` default 2026; @nestjs/testing native; OLS continuity; @swc/jest neutralizes speed argument; AI agents default Jest; Stryker + Pact + Testcontainers all assume Jest | Dual-runner cost (Vitest frontend + Jest backend); ts-jest replaced by @swc/jest = minor migration |
| Vitest (cross-stack consistency) | Same runner as frontend; modern; faster cold start | **5 fatal frictions on NestJS**: Stryker experimental runner, no Pact recipe, @nestjs/testing Jest-shaped, decorators+Reflect-metadata issues, AI agent default Jest = correction overhead |
| Mocha + Chai + Sinon | Classic Node testing | Smaller community; not NestJS-default; no @nestjs/testing native integration |
| node:test (built-in) | Zero deps | Minimal API; no NestJS integration; weak mocking |
| Bun test | Fastest of the lot | Limited NestJS adapter support; immature for production B2B SaaS |

## Decision

Chosen: **Jest 30 + @swc/jest + @nestjs/testing + supertest + @testcontainers/postgresql + @faker-js/faker + fishery**, because (1) Choose Boring Technology — Jest is the verified NestJS-segment boring incumbent (~35M weekly dl, `nest new` default, official NestJS docs, all major NestJS adopters use it: Vendure, Amplication, Novu; zero notable B2B SaaS NestJS migrated to Vitest); (2) Glyph 2024 — within-NestJS-ecosystem boring overwhelming; cross-stack consistency argument fails on inspection (frontend Vitest config shares ~zero surface with backend); (3) **5 fatal Vitest frictions** on NestJS confirmed by analysis (Stryker experimental runner blocks future mutation testing AgDR; Pact Jest-shaped blocks future contract testing AgDR; @nestjs/testing assumes Jest globals; decorators+Reflect-metadata flaky; AI agents default Jest); (4) **@swc/jest neutralizes speed argument** (5-10× faster than ts-jest, near-Vitest cold-start times, single-line transform config); (5) OLS production continuity — exact stack (Jest 30 + @nestjs/testing + supertest + Testcontainers + faker + fishery), only swap ts-jest → @swc/jest (minor migration); (6) AI tooling alignment — Claude/v0/ChatGPT/Copilot default Jest for NestJS testing (Brethorst 2025 — fewer hallucinations); (7) Zero McKinley innovation token spent.

## Consequences

### Dependencies (every paved-road backend project)

```jsonc
// devDependencies
{
 "jest": "^30",
 "@swc/jest": "^0.2", // CRITICAL: NOT ts-jest (5-10x slower)
 "@swc/core": "^1", // peer dep of @swc/jest
 "@types/jest": "^30",
 "@nestjs/testing": "^11",
 "supertest": "^7",
 "@types/supertest": "^7",
 "@testcontainers/postgresql": "^11",
 "testcontainers": "^11",
 "@faker-js/faker": "^10",
 "fishery": "^2"
}
```

### Jest configuration (`jest.config.ts` at backend root)

```ts
import type { Config } from 'jest';

const config: Config = {
 testEnvironment: 'node',
 rootDir: 'src',
 testRegex: '.*\\.spec\\.ts$',
 transform: {
 '^.+\\.(t|j)s$': '@swc/jest', // 5-10x faster than ts-jest
 },
 collectCoverageFrom: ['**/*.{ts,tsx}', '!**/*.d.ts', '!main.ts'],
 coverageDirectory: '../coverage',
 moduleNameMapper: {
 '^@/(.*)$': '<rootDir>/$1',
 },
 globalSetup: './test/global-setup.ts', // Testcontainers Postgres
 globalTeardown: './test/global-teardown.ts',
 setupFilesAfterEnv: ['./test/setup.ts'],
};

export default config;
```

### Testcontainers Postgres pattern (real DB tests)

- `test/global-setup.ts` spins up a `postgres:17-alpine` container via `PostgreSqlContainer.start`
- Sets `process.env.DATABASE_URL` to container connection URI for Prisma
- Runs `prisma migrate deploy` against the container before tests start
- `test/global-teardown.ts` stops the container after suite completes
- Per-test isolation via Prisma transactions or schema reset

### E2E HTTP tests via supertest

- Standard NestJS pattern: `@nestjs/testing` `Test.createTestingModule.compile` + `supertest(app.getHttpServer)`
- Tests live in `test/*.e2e-spec.ts` with separate `jest-e2e.json` config (per OLS pattern)

### Data factories (faker + fishery)

- `test/factories/*.factory.ts` per entity (User, Tenant, Document, etc.)
- `fishery` provides typed `.build` and `.buildList` for test data
- `@faker-js/faker` provides realistic random data (names, emails, dates, addresses)

### CI integration

- **PR** : `pnpm test --run --coverage` (full unit + integration; Testcontainers spins Postgres)
- **Pre-push** ([AgDR-0013](AgDR-0013-husky-lint-staged-as-git-hooks-stack.md)) : `pnpm test --run` (unit only, no Testcontainers — to stay <30s)
- **Coverage thresholds** : per-project ratchet, not shipped in the template — set just below the first measured `jest --coverage` and ratchet up over time (never above current); [AgDR-0111](AgDR-0111-testing-strategy-pyramid-trophy-with-pyramid-defaults.md) §8
- **Self-hosted OVH runner** : Docker-in-Docker support for Testcontainers

### Trip wires (future separate AgDRs per ADR atomicity)

- **Stryker mutation testing** (with `@stryker-mutator/jest-runner` — Jest is mandatory here)
- **Pact contract testing** (with Jest provider verification — Jest is mandatory here)
- **MSW API mocking** (frontend, separate AgDR)

### Re-evaluation triggers (move to Vitest)

- `nest new` defaults to Vitest in NestJS official scaffold
- `@stryker-mutator/vitest-runner` reaches stable production-ready
- `@pact-foundation/pact` ships canonical Vitest recipe
- AI tooling shifts default to Vitest for NestJS prompts
- @nestjs/testing native Vitest support documented

### Migration path if superseded

- Jest → Vitest codemod handles `jest.*` → `vi.*` API at call-site
- Module mocking patterns require manual rewrite (`vi.mock` hoisting differs)
- Stryker + Pact + Testcontainers globalSetup require manual rewiring
- Estimated cost: 1-2 weeks per service (OLS = 6 services × Stryker)

### OLS reference note

OLS uses Jest 30 + ts-jest + @nestjs/testing + supertest + Testcontainers Postgres + faker + fishery + Stryker (6 services) + Pact. Direct continuity. **Single migration**: swap `ts-jest` for `@swc/jest` (5-10× speed boost, single-line config change).

## Baseline & Deviations

**Baseline:** [NestJS — Testing guide](https://docs.nestjs.com/fundamentals/testing) + [Jest configuration docs](https://jestjs.io/docs/configuration) + [`@swc/jest` usage](https://swc.rs/docs/usage/jest) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260302093232/https://docs.nestjs.com/fundamentals/testing
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| TypeScript transform | NestJS Testing guide and `nest new` scaffold use `ts-jest` as the default transform | `@swc/jest` replaces `ts-jest` (single-line `transform` config swap) | `ts-jest` is 5-10× slower than `@swc/jest` (15-30s warm vs 2-3s); SWC transform is officially documented and neutralizes the Vitest cold-start speed argument while keeping Jest semantics |
| DB integration testing | NestJS Testing guide demonstrates unit + E2E with mocked providers but does not prescribe a real-DB integration pattern | `@testcontainers/postgresql` + `prisma migrate deploy` in `globalSetup`; per-test isolation via Prisma transactions or schema reset | Real-Postgres tests catch RLS / migration / SQL bugs that mocked providers miss; matches OLS production-validated pattern; vendor-silent on this layer |
| Coverage thresholds | Jest docs document `coverageThreshold` but ship no opinion on numeric values | Per-project one-directional ratchet (AgDR-0111 §8): template ships no numeric threshold; each consumer sets it just below current measured coverage and ratchets up | Jest takes no position on the number; a ratchet catches regressions without the gaming a fixed target rewards (Fowler) and matches Google's "no ideal coverage number" stance |
| Data factories | Jest docs are agnostic on test-data generation | `@faker-js/faker` + `fishery` (typed `.build` / `.buildList`) per-entity factories in `test/factories/` | NestJS testing guide silent on factory pattern; this is paved-road convention layered on top of Jest, not a Jest deviation per se |

## Artifacts

- This AgDR
- Jest official: <https://jestjs.io>
- Jest GitHub (MIT): <https://github.com/jestjs/jest>
- @swc/jest: <https://swc.rs/docs/usage/jest>
- @nestjs/testing official docs: <https://docs.nestjs.com/fundamentals/testing>
- supertest: <https://github.com/ladjs/supertest>
- Testcontainers Node: <https://node.testcontainers.org/>
- @testcontainers/postgresql: <https://node.testcontainers.org/modules/postgresql/>
- @faker-js/faker: <https://fakerjs.dev>
- fishery (test factories): <https://github.com/thoughtbot/fishery>
- npm trends Jest vs Vitest: <https://npmtrends.com/jest-vs-vitest>
- Vitest (modern alternative considered + rejected): <https://vitest.dev>
- NestJS Vitest support discussion (issue #10895): <https://github.com/nestjs/nest/issues/10895>
- Stryker Vitest runner status (issue #4296): <https://github.com/stryker-mutator/stryker-js/issues/4296>
- Choose Boring Technology (McKinley 2015): <https://mcfunley.com/choose-boring-technology>
- Glyph 2024 — Against Innovation Tokens: <https://blog.glyph.im/2024/07/against-innovation-tokens.html>
- Related: [AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md) (AI agents default Jest for NestJS), [AgDR-0112](AgDR-0112-vitest-as-unit-component-test-runner.md) (Vitest for FRONTEND only, dual-runner accepted), [AgDR-0083](AgDR-0083-postgresql-as-the-canonical-database.md) (Postgres for Testcontainers), [AgDR-0064](AgDR-0064-nestjs-with-express-adapter-as-backend-framework.md) (NestJS), [AgDR-0084](AgDR-0084-prisma-as-the-orm.md) (Prisma migrations in test global setup), [AgDR-0099](AgDR-0099-docker-as-container-runtime.md) (Docker-in-Docker for Testcontainers), [AgDR-0107](AgDR-0107-forgejo-actions-self-hosted-runners-as-cicd-platform.md) (CI runner), [AgDR-0013](AgDR-0013-husky-lint-staged-as-git-hooks-stack.md) (pre-push test gate)
- OLS reference: OLS lines 239-247 — OLS uses Jest 30 + ts-jest + @nestjs/testing + supertest + @testcontainers/postgresql + faker + fishery + Stryker + Pact. Paved road inherits exactly with single ts-jest → @swc/jest swap.
