---
id: AgDR-0111
timestamp: 2026-05-08T15:30:00Z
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
  - subject: template
    mechanism: hash-pin
    config: templates/tests/vitest.config.ts
    sha256: 3ac5dcb169e68cef8c17c0f0777f08092cad16de6d1cf168e3a82a35c7c41773
  - subject: code
    mechanism: script
    invocation: automated
    script: scripts/fitness/run-testing-strategy-pyramid-trophy-with-pyramid-defaults.sh
---

# Testing strategy — Testing Trophy (frontend) + Testing Pyramid (backend) with shared fixtures pattern (umbrella)

> In the context of a paved-road needing a testing strategy across frontend + backend, where Testing Trophy and Testing Pyramid are strategies, I decided Testing Trophy frontend + Testing Pyramid backend with shared defaults, to achieve appropriate test-mix per layer, accepting two-strategy mental model.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Trophy frontend + Pyramid backend + explicit mock policy + multi-tenant fixture** | Industry-standard; surface-appropriate; 0 tokens | Documentation + factory plumbing |
| Pyramid only (frontend + backend) | Universal | Frontend integration value lost |
| Trophy only (frontend + backend) | Universal | Backend pure-function unit value lost |
| Bespoke strategy | Custom fit | Re-invents Cohn / Dodds patterns |
| TDD strict mandate | Discipline | Should be developer choice |
| Test-against-prod | "Realism" | Anti-pattern; non-deterministic; risky |

## Decision

Adopt **Testing Trophy for frontend (60% integration / 25% unit / 10% e2e / 5% static) + Testing Pyramid for backend (70% unit / 25% integration with Testcontainers / 5% contract+DAST) + explicit mock-vs-not-mock policy + factories convention + multi-tenant fixture + flaky test 7-day fix-or-delete** as canonical Testing Strategy umbrella, **because** Trophy and Pyramid are surface-appropriate to their respective stacks (frontend integration tests catch user-flow bugs unit tests miss; backend unit tests for pure domain logic are cheap and fast), Testcontainers + real Postgres + real Valkey catches RLS and migration bugs that mocked Prisma masks (lesson from AgDR-0135 authorization), and explicit mock policy prevents the most common testing anti-pattern (mocking Prisma → false confidence). 0 tokens.

### 1. Frontend Testing Trophy

| Layer | Weight | Tooling |
|---|---|---|
| Static | 5% | TypeScript strict + ESLint strict + Prettier |
| Unit | 25% | Vitest (pure functions, hooks, utilities) |
| Integration | 60% | Vitest + RTL + MSW (component tree + mocked API) |
| E2E | 10% | Playwright (golden paths only) |

### 2. Backend Testing Pyramid

| Layer | Weight | Tooling |
|---|---|---|
| Unit | 70% | Jest+SWC (pure logic, mocked DB) |
| Integration | 25% | Jest+Testcontainers (real Postgres+Valkey, RLS, transactions) |
| Contract+DAST | 5% | Pact + Schemathesis + Nuclei + ZAP |

### 3. Mock policy

| Subject | Mock? | Why |
|---|---|---|
| 3rd-party HTTP (Stripe, SMTP, LLM, AWS Bedrock) | YES | Rate limits, cost, non-determinism |
| Postgres / Prisma | **NO** in integration | Mocked Prisma masks RLS + migration bugs |
| Valkey | **NO** in integration | Use real Valkey via Testcontainers |
| BullMQ workers | YES in unit, NO in integration | Worker logic mockable; queue dispatch real |
| Frontend API calls | YES via MSW (handlers, not imports) | Per AgDR-0114 |
| react-router | NO | Use `MemoryRouter` for tests |
| React | NO | Always real React |

### 4. Factory convention

```ts
// tests/factories/user.factory.ts
import { faker } from '@faker-js/faker';
import type { Prisma } from '@prisma/client';

export const userFactory = {
 build: (overrides?: Partial<Prisma.UserCreateInput>): Prisma.UserCreateInput => ({
 email: faker.internet.email(),
 name: faker.person.fullName(),
 tenantId: faker.string.uuid(),
...overrides,
 }),
 buildMany: (n: number, overrides?: Partial<Prisma.UserCreateInput>) =>
 Array.from({ length: n }, () => userFactory.build(overrides)),
 buildPersisted: async (prisma: PrismaClient, overrides?: Partial<Prisma.UserCreateInput>) =>
 prisma.user.create({ data: userFactory.build(overrides) }),
};
```

### 5. Multi-tenant fixture (mandatory for authz tests)

```ts
// tests/integration/_setup/multi-tenant.ts
export async function setupTwoTenants(prisma: PrismaClient) {
 const tenantA = await tenantFactory.buildPersisted(prisma);
 const tenantB = await tenantFactory.buildPersisted(prisma);
 const userA = await userFactory.buildPersisted(prisma, { tenantId: tenantA.id });
 const userB = await userFactory.buildPersisted(prisma, { tenantId: tenantB.id });
 return { tenantA, tenantB, userA, userB };
}

// Usage in every authz integration test:
test('user A cannot read user B data', async () => {
 const { userA, userB } = await setupTwoTenants(prisma);
 await expect(api.as(userA).get(`/users/${userB.id}`)).rejects.toMatchObject({ status: 403 });
});
```

### 6. Test placement

| Test type | Location |
|---|---|
| Backend unit | `<file>.spec.ts` co-located |
| Backend integration | `tests/integration/<feature>.spec.ts` |
| Frontend unit | `<file>.test.ts` co-located |
| Frontend component integration | `<Component>.test.tsx` co-located |
| E2E (full app) | `tests/e2e/<flow>.spec.ts` |

### 7. Flaky test policy

- Test fails intermittently (>1% over 100 runs) → `it.skip` immediately
- Tracking issue created with reproduction
- 7-day fix SLA or delete the test
- Flakiness tracked via Vitest/Jest reporter → Loki (AgDR-0125)

### 8. Coverage thresholds — a per-project ratchet, not a fixed bar

Coverage thresholds are a **one-directional regression ratchet**, not an externally-mandated quality bar. No authoritative source prescribes a target number, so the paved road does not invent one:

- **Jest** (`coverageThreshold`) and **Vitest** (`coverage.thresholds`) document only the _mechanism_; their example percentages are illustrative, never recommended. Vitest ships `thresholds.autoUpdate` — a native one-directional ratchet that rewrites the bar upward as coverage climbs and never lowers it.
- **Martin Fowler — _TestCoverage_**: "high coverage numbers are too easy to reach with low quality testing"; coverage is a tool for finding _untested code_, not a numeric measure of test quality. Turning a number into a target invites gaming (Goodhart's law).
- **Google — _Code Coverage Best Practices_ (2020)**: "There is no 'ideal code coverage number'… we cannot mandate every single team should have x%." Their 60% _acceptable_ / 75% _commendable_ / 90% _exemplary_ are loose guidelines, not a gate.

Policy:

1. **Templates ship the mechanism, not a number.** The paved-road test configs (`templates/tests/vitest.config.ts`, `templates/backend/apps/api/jest.config.ts`) set `provider` / `reporter` / `collectCoverageFrom` / `exclude` but **no numeric `thresholds`**. The consumer adds the ratchet after its first `--coverage` run.
2. **Set at-or-just-below current, ratchet up.** Each project sets per-surface thresholds just below its current measured coverage — so any regression fails CI — and raises them as coverage climbs. **Never above current** (that gate-fails an honest build).
3. **Gate in CI.** `jest --coverage` (backend) and `vitest run --coverage` (frontend) run in CI; a below-threshold run fails the build. Thresholds never executed under `--coverage` are decorative — wire the gate.
4. **Exclude noise from the denominator.** Generated code (orval client, Prisma client), `*.d.ts`, bootstrap (`main.ts` / `main.tsx`), and config files are excluded so the ratchet measures hand-written code.
5. **The long-term aim** is the trophy/pyramid maturity zone (Google's _commendable_–_exemplary_, ≈ 75–90%), reached by ratcheting — never by mandate.

> These coverage percentages are distinct from the §1 / §2 **test-distribution** weights (e.g. "70% unit"), which describe the _mix_ of test types, not line coverage. Do not conflate them — the "70/20/10" figure in particular is the test pyramid (unit/integration/e2e), not a coverage floor.

### 9. CI time budgets

| Pipeline | SLO |
|---|---|
| Unit + integration | 10 min |
| E2E | 20 min |
| Lighthouse + a11y | 5 min |

### 10. Trip wires

- **Ratchet coverage thresholds up** as coverage climbs (per §8); investigate if test debt is visible (PRs add features without tests)
- **Mutation testing** (AgDR-0121) on critical modules
- **Property-based testing** (fast-check) for invariants — opt-in per module
- **Snapshot testing** discouraged at component level (brittle); allowed for OpenAPI schema diffs
- **CI test matrix** (multiple Node / Postgres versions) — currently single version

### 11. Test code quality conventions

Tests are code. Apply [AgDR-0154](AgDR-0154-clean-code-principles-and-refactoring-discipline.md) clean code principles to test code, with these test-specific conventions:

**AAA pattern (Arrange-Act-Assert) MANDATORY** — every test follows three blank-line-separated phases:

```ts
test('user can login with correct credentials', async () => {
 // Arrange
 const user = await userFactory.buildPersisted(prisma, { email: 'a@b.c', password: 'secret' });

 // Act
 const result = await authService.login({ email: 'a@b.c', password: 'secret' });

 // Assert
 expect(result.user.id).toBe(user.id);
});
```

**Given-When-Then naming for non-trivial behavior** (BDD-style alternative — both AAA and GWT are accepted):

```ts
test('given expired session, when validating, then throws', async () => { /*... */ });
```

**Test naming MANDATORY**: descriptive of behavior, NOT of implementation:
- ✓ `'login fails with invalid password'`
- ❌ `'authService.login returns 401'` (implementation-coupled — breaks on refactor)

**xUnit Test Smells to forbid** (per Gerard Meszaros *xUnit Test Patterns* 2007):
- **Mystery Guest** — test depends on external state without making it explicit (use factories per §4)
- **Eager Test** — single test asserts many unrelated behaviors (split)
- **Fragile Test** — breaks on refactor that doesn't change behavior (don't assert implementation; assert observable behavior)
- **Conditional Test Logic** — `if/else` in test body (split into separate tests)
- **Test Code Duplication** — copy-pasted setup across tests (extract to `beforeEach` or test helper)
- **Slow Test** — unit test taking >100ms (move to integration tier; fix N+1 queries; mock fewer)

**Test code linting**: ESLint rules per AgDR-0025 apply EXCEPT `max-lines-per-function` is `off` for `*.test.ts` / `*.spec.ts` files (test setup blocks legitimately exceed thresholds).

### 12. TDD policy — encouraged, NOT mandated

Test-Driven Development (Kent Beck 2003) — write a failing test, write minimal code to pass, refactor — is one valid authoring approach among several. The paved-road policy is **encouraged but not mandated**, with explicit reasoning:

**Industry empirical context (May 2026)**:

| Reference | Finding |
|---|---|
| Bissi et al. 2016 (meta-analysis 27 studies) | TDD shows ~+15-30% quality improvement on average; productivity 15-35% lower in early phase, often catches up long-term |
| Erdogmus et al. 2005 (controlled experiment) | TDD reduced defect density but increased development time |
| Latorre 2014 (industrial study) | Mixed results; team experience matters more than methodology |
| DHH "TDD is dead" (2014, Rails creator) | Strict red-green-refactor TDD is not always practical; "test-while-design" (write tests close to code, not strictly before) is widespread modern practice |
| Linear / Vercel / Stripe / Notion (May 2026 public engineering blogs) | None publicly mandate strict TDD; Stripe + GitHub mention "test thoroughly" without TDD-specific discipline |

**The paved-road decision**:

- **Strict TDD (red-green-refactor mandated)** REJECTED as paved-road default — empirical evidence is mixed; mandating across all teams (including AI agents which struggle with strict TDD discipline) would be dogmatic; some greenfield exploration legitimately benefits from sketch-then-test
- **Test-after (write tests after implementation)** REJECTED as paved-road default — produces lower-quality tests biased to "happy path"; harder to write tests that drive design
- **Test-while-design (write tests close to code, not strictly before)** = canonical paved-road approach — captures most TDD benefits (test-driven design pressure, regression coverage) without strict ceremony; coverage thresholds (per §8) provide mechanical floor; pyramid/trophy ratios (per §1, §2) provide mechanical guidance
- **Strict TDD as a tool when applicable** = encouraged for: bug fixes (write reproducing test first), library code with stable interface, security-critical code where comprehensive coverage matters more than authoring speed

**What this means concretely**:

- No CI rule blocks merge based on "was this written test-first?" (untestable)
- Coverage thresholds (the per-project ratchet, §8) are the mechanical floor — TDD or not, the ratchet must clear
- PR review (per AgDR-0155) checklist asks "tests cover the change?" not "did you write tests first?"
- Documentation in onboarding mentions strict TDD as a *recommended technique* for specific scenarios (bug-first, library code, security)
- AI agents (Claude Code et al.) NOT instructed to do strict TDD by default — too disruptive to flow; instead instructed to "write tests for the change" in same PR (see *AI-agent-authored code clarification* below for evidence-based specifics)

**AI-agent-authored code — clarification (NOT stricter methodology)**:

The §12 policy applies uniformly to humans and AI agents — TDD encouraged, not mandated. Empirical evidence May 2026 (TDAD 2026 arxiv 2603.17973 ; ACM TSE 2025 DOI 10.1145/3728894 ; Anthropic Claude Code best practices ; Aider docs) shows that mandating strict test-first for AI agents is **counter-productive** — TDAD 2026 found naive TDD prompting increased regression rate to 9.94% (worse than vanilla). What works for AI-authored code is enforcement of existing rules + verification primitive availability, NOT a stricter authoring-order ceremony:

- **Tests must ship in the same PR as the AI-authored change** — HARD rule for AI-authored PRs (vs soft norm for humans per §12 baseline). The "tests will follow" deferral pattern is forbidden for AI-authored PRs without exception. Coverage thresholds (§8) are the mechanical floor.
- **The agent must run tests in-loop before opening the PR** — verification primitive = `red → green` execution, not self-assessment by the agent. This is a tooling requirement on the agent runtime (Claude Code, Cursor, Aider, opencode per AgDR-0157), not on the human reviewer; the agent should not open a PR with red tests.
- **Strict test-first authoring is NOT mandated for AI agents** — TDAD 2026 evidence shows naive red-green-refactor prompting on agents *increases* regression rate; the value comes from in-loop test execution + grounding (per ACM TSE 2025), not from authoring order. Test-while-design remains canonical for agents as for humans.
- **Hallucination mitigation is OUT OF SCOPE here** — see future hallucination-guardrails AgDR (TBD: retrieval grounding, tool grounding, package-existence checks, lockfile pinning per AgDR-0134 SLSA umbrella). Tests *detect* hallucinations after the fact; *grounding* prevents them. TDD is not a hallucination mitigation.

**Anti-patterns explicitly forbidden:**
- Mandating strict TDD as paved-road policy (dogmatic; empirical evidence mixed for humans, counter-productive for AI per TDAD 2026)
- Skipping tests entirely with "we'll add later" promise (95% never followed)
- Using TDD compliance as gate for promotion / performance review
- AI agents auto-rejecting code that lacks pre-written tests (developer flow disruption)
- AI-authored PR opened without running tests in-loop locally first (verification primitive bypass)
- AI-authored PR with "tests will follow" deferral (HARD ban for AI ; soft norm for humans)

**Trip wires:**
- If post-merge defect rate (per AgDR-0130 DORA CFR) trends up while coverage stays same → consider mandating TDD for the affected modules specifically
- If a security-critical module ships with low coverage → mandate strict TDD on that module via per-module AgDR revision
- If team adopts TDD voluntarily and reports productivity gains → consider raising coverage thresholds rather than mandating methodology

Cross-references: AgDR-0025 (ESLint complexity rules apply to test code with `max-lines-per-function` off), AgDR-0113 (Jest+SWC backend), AgDR-0121 (mutation testing — quality of tests), AgDR-0130 DORA CFR (post-merge defect signal), AgDR-0154 Clean Code applies to test code, AgDR-0155 PR review checklist.

External: [Bissi et al. 2016 — TDD meta-analysis](https://www.sciencedirect.com/science/article/abs/pii/S0950584916300994), [Kent Beck — Test-Driven Development by Example (2003)](https://www.oreilly.com/library/view/test-driven-development/0321146530/), [DHH — TDD is dead. Long live testing. (2014)](https://dhh.dk/2014/tdd-is-dead-long-live-testing.html), [Gerard Meszaros — xUnit Test Patterns (Test Smells)](http://xunitpatterns.com/Test%20Smells.html), [TDAD — Test-Driven Agentic Development (arxiv 2603.17973, 2026)](https://arxiv.org/html/2603.17973v1), [LLM Hallucinations in Practical Code Generation (ACM TSE 2025)](https://dl.acm.org/doi/10.1145/3728894), [Anthropic — Claude Code best practices](https://code.claude.com/docs/en/best-practices), [Aider documentation](https://aider.chat/docs/).

## Consequences

### Cost

Vitest / Jest / Playwright / MSW / Pact / Testcontainers (all already adopted) = **€0/mo**. Zero new vendor.

### Anti-patterns explicitly forbidden

- Mocking Prisma in integration tests (use Testcontainers real Postgres)
- Mocking React or react-router (use MemoryRouter)
- Authz tests with single tenant (multi-tenant fixture mandatory)
- Snapshot tests at component-tree level (brittle; use `toMatchSnapshot` only for OpenAPI / SQL diffs)
- Skipping flaky tests indefinitely (7-day SLA or delete)
- TDD strict as paved-road mandate (developer discretion)
- Test against production
- E2E tests for every feature (golden paths only — Trophy weight 10%)

### Token budget

McKinley innovation tokens spent: **0**. Trophy + Pyramid are industry-standard.

## Baseline & Deviations

**Baseline:** [Mike Cohn — Testing Pyramid](https://www.mountaingoatsoftware.com/blog/the-forgotten-layer-of-the-test-automation-pyramid) + [Kent C. Dodds — Testing Trophy](https://kentcdodds.com/blog/the-testing-trophy-and-testing-classifications) + [Martin Fowler — Practical Test Pyramid](https://martinfowler.com/articles/practical-test-pyramid.html) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260420005037/https://www.mountaingoatsoftware.com/blog/the-forgotten-layer-of-the-test-automation-pyramid
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Pyramid vs Trophy choice | Pyramid (Cohn) and Trophy (Dodds) are presented as alternative models; ratios are guideline not mandate | Trophy for frontend (60% integration / 25% unit / 10% e2e / 5% static); Pyramid for backend (70% unit / 25% integration / 5% contract+DAST) | Different surfaces have different test economics; frontend integration tests catch user-flow bugs unit tests miss; backend pure-function unit tests are cheap and fast |
| Mock policy | Baseline models silent on what to mock | Explicit table: MOCK 3rd-party HTTP/Stripe/SMTP/LLM; DO NOT MOCK Postgres/Valkey/Prisma in integration (use Testcontainers); MOCK frontend API via MSW handlers; DO NOT MOCK React/react-router | Mocked Prisma masks RLS + migration bugs (lesson from AgDR-0135); explicit policy prevents the most common testing anti-pattern |
| Test placement | Baseline silent; community conventions vary | Backend unit `<file>.spec.ts` co-located; backend integration `tests/integration/`; frontend `<Component>.test.tsx` co-located; e2e `tests/e2e/` at project root | Aligns with NestJS pattern (AgDR-0067) + scenes pattern (AgDR-0046); e2e never co-located (imports full app) |
| Multi-tenant fixture | Not in baseline scope | Mandatory `setupTwoTenants` helper for every authz integration test; verifies tenant A cannot access tenant B's data | RLS regression test enforces AgDR-0135 authorization at fixture level; single-tenant authz tests miss isolation bugs |
| Coverage thresholds | Cohn/Dodds silent on percentages; Jest/Vitest ship the mechanism but no number; Fowler + Google advise against a mandated target | Per-project one-directional ratchet (§8): templates ship no numeric threshold; each consumer sets thresholds just below current measured coverage and ratchets up, never above current | No authoritative source prescribes a number; a ratchet catches regressions without inviting the gaming a fixed target rewards (Fowler), and matches Google's "no ideal coverage number" stance |
| Flaky test policy | Not in baseline scope | Test failing intermittently (>1% over 100 runs) → `it.skip` + tracking issue + 7-day fix-or-delete SLA | Flakiness erodes signal value of CI; indefinite skipping accumulates dead tests |
| TDD policy | Beck (TDD 2003) is canonical; Dodds blog discusses test-after vs test-while | Encouraged not mandated; test-while-design = canonical paved-road approach; strict TDD encouraged for bug-first, library code, security-critical; AI-agent-authored PRs MUST ship tests in same PR + run tests in-loop before opening | Empirical evidence (Bissi 2016, TDAD 2026) shows mixed results for humans + counter-productive strict TDD prompting for AI agents; coverage thresholds + in-loop verification beat authoring-order ceremony |

## Artifacts

- Factories: `tests/factories/<entity>.factory.ts`
- Multi-tenant setup: `tests/integration/_setup/multi-tenant.ts`
- Vitest config: `vitest.config.ts`
- Jest config: `jest.config.ts`
- Playwright config: `playwright.config.ts`
- Coverage thresholds: per-project ratchet (§8) — templates ship no numeric threshold
- Extends: AgDR-0112, 0013, 0070, 0071, 0072, 0073, 0075

External sources:

- [Mike Cohn — Testing Pyramid](https://www.mountaingoatsoftware.com/blog/the-forgotten-layer-of-the-test-automation-pyramid)
- [Martin Fowler — Practical Test Pyramid](https://martinfowler.com/articles/practical-test-pyramid.html)
- [Kent C. Dodds — Testing Trophy](https://kentcdodds.com/blog/the-testing-trophy-and-testing-classifications)
- [Google Testing Blog — Just Say No to More End-to-End Tests](https://testing.googleblog.com/2015/04/just-say-no-to-more-end-to-end-tests.html)
- [Testcontainers docs](https://testcontainers.com/)
- [@faker-js/faker — fixture data](https://fakerjs.dev/)
