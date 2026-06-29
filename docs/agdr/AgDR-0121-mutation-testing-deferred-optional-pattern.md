---
id: AgDR-0121
timestamp: 2026-05-07T02:30:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: free-self-host
boring_choice: boring
synthesis_kind: meta-policy
user_validated_date: 2026-05-07
user_validated_by: Gabriel
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/tests/stryker.config.json
    sha256: 835010b662dfd3b418be29b579b7c36f35404d0cd9cdede330504ac5b5a12b37
  - subject: code
    mechanism: script
    invocation: automated
    script: scripts/fitness/run-mutation-testing-deferred-optional-pattern.sh
---

# Mutation testing deferred to optional pattern (Stryker on critical modules, trip-wire-based)

> In the context of a paved-road with line/branch coverage from Vitest/Jest where mutation testing adds runtime cost without proportional value at this scale, I decided to defer mutation testing to an optional pattern, to achieve focus on coverage-quality basics first, accepting incomplete test-quality measurement.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **DEFER + optional pattern doc** | Aligned with sourced reality (zero public B2B SaaS adoption, academic limits, real performance cost); mirror AgDR-0120 DAST defer pattern; teams adopt Stryker on specific critical modules when justified; McKinley tokens redirected to higher-ROI Pact + Schemathesis | No automated test-quality metric in template (mitigated: Pact + property-based testing catch similar bugs); diverges from OLS pattern (mitigated: OLS likely cargo-culted JVM PIT defaults) |
| Adopt Stryker on 6 services (OLS pattern) | OLS continuity; Stryker is segment incumbent; weekly cron 30-60 min acceptable | Real performance 2-6h per service; thresholds 80/70/60 = JVM folklore not empirical; 30-40% survivors equivalent mutants (academic Madeyski 2014); zero public B2B SaaS adoption; AI survivor-killing = Goodhart anti-pattern; frontend skip anyway; service-specific decision can't be in template |
| No mutation testing at all (no doc) | Simplest | Loses optionality; teams that genuinely need it on critical module have no paved-road guidance |
| Custom property-based testing only (no Stryker) | fast-check / Schemathesis (already AgDR-0120) | Misses test-quality measurement use case |

## Decision

Chosen: **DEFER mutation testing from v1 paved road, document Stryker as optional pattern in `docs/patterns/mutation-testing.md` for trip-wire-based adoption on specific critical modules**, because:

1. **Choose Boring Technology framework rigorously applied with sourced primary evidence** — Stryker is the boring incumbent in TS/Node mutation testing segment (uncontested, ~54k weekly dl, Apache 2.0, active) BUT mutation testing as a practice is NOT standard B2B SaaS adoption (zero public engineering posts from Linear/Vercel/PostHog/Stripe/Supabase/Resend 2024-2026; not in DORA/NIST SSDF/OWASP DSOMM core; Google abandoned whole-codebase Petrović 2018).
2. **Glyph 2024 boundary token reasoning** — "boring within segment ≠ universally adopted." Same pattern as DAST/ZAP ([AgDR-0120](AgDR-0120-dast-runtime-validation-schemathesis-nuclei-zap-baseline.md)): Stryker = boring tool, mutation testing as practice = NOT v1 standard.
3. **Academic research confirms mutation testing limits**:
 - Madeyski et al. IEEE TSE 2014: 30-40% survivors are equivalent mutants
 - Just et al. FSE 2014: mutation score correlates with fault detection only weakly above ~60%
 - Petrović & Ivanković 2018 (Google ICSE): Google abandoned whole-codebase runs
 - Thresholds 80/70/60 = JVM PIT folklore, no empirical basis
4. **Real-world performance cost** = 2-6 hours per service mid-size NestJS (issues #4012, #4287); incremental mode invalidates on config/dep change = full runs weekly anyway.
5. **AI agent survivor-killing = Goodhart's law anti-pattern** — optimizes metric not goal, adds brittle tests pinning current behavior, no actual bug-finding gained.
6. **McKinley tokens better spent**: Pact ([AgDR-0119](AgDR-0119-pact-as-contract-testing-with-self-hosted-broker.md)) for cross-service contract testing, Schemathesis ([AgDR-0120](AgDR-0120-dast-runtime-validation-schemathesis-nuclei-zap-baseline.md)) for property-based testing — both catch similar bug classes more effectively.
7. **Optional pattern documented** in `docs/patterns/mutation-testing.md` preserves optionality for teams that genuinely identify need on specific critical module (auth, billing, multi-tenant authz).
8. **Trip wires for adoption** explicitly documented (not just "skip forever").
9. **Eliminations**: Adopt Stryker v1 (sourced evidence against — JVM folklore, equivalent mutants, no public adoption); No doc at all (loses optionality); fast-check/property-based as substitute (different use case — already covered by Schemathesis).
10. **Zero McKinley innovation token spent** — defer-with-trip-wire pattern aligned with sourced reality and McKinley discipline (don't add patterns just because they're segment-boring).

## Consequences

### Paved-road v1: NO mutation testing in template

- No Stryker dependency in `package.json`
- No mutation testing CI workflow
- No threshold configuration
- No mention in onboarding docs

### Optional pattern doc: `docs/patterns/mutation-testing.md`

Document for teams considering mutation testing on a specific critical module:

```markdown
# Mutation Testing — Optional Pattern

## When to consider

Mutation testing is NOT mandatory in this paved road. Consider it ONLY when:

1. A specific critical module has been identified (auth token verification,
 billing math, tenant isolation guards)
2. External audit or post-incident analysis identifies test-quality gap
3. SOC2 auditor specifically requests mutation testing evidence (rare —
 not standard SOC2 requirement)
4. Module has 90%+ line coverage AND team wants to verify test quality
 beyond coverage

## When NOT to use

- Whole-codebase or whole-service mutation testing (Google abandoned this
 per Petrović & Ivanković ICSE 2018; equivalent mutants problem)
- Frontend React component tests (vitest-runner experimental; JSX mutations
 predominantly equivalent — CSS class changes, render order)
- AI-driven survivor-killing automation (Goodhart's law anti-pattern —
 optimizes metric not goal, adds brittle tests)
- DI wiring, config modules, OpenAPI controllers (high false-positive
 equivalent mutant rate)

## How to adopt for a specific module

1. Install Stryker + jest-runner:
 ```bash
 pnpm add -D @stryker-mutator/core @stryker-mutator/jest-runner
 ```
2. Configure `stryker.conf.json` scoped to the specific module:
 ```jsonc
 {
 "$schema": "./node_modules/@stryker-mutator/core/schema/stryker-schema.json",
 "testRunner": "jest",
 "coverageAnalysis": "perTest",
 "concurrency": 4,
 "mutate": ["src/auth/token-verifier.ts"], // SCOPED to one module
 "thresholds": { "high": 80, "low": 70, "break": 60 },
 "incremental": true,
 "incrementalFile": "reports/stryker-incremental.json",
 "mutator": {
 "excludedMutations": ["StringLiteral", "BlockStatement"]
 }
 }
 ```
3. Run weekly cron (NOT per-PR — too slow):
 ```yaml
 #.forgejo/workflows/mutation-test.yml
 on:
 schedule: [{ cron: '0 2 * * 0' }] # Sunday 02:00 UTC
 ```
4. **Manual triage required**: 30-40% survivors will be equivalent mutants
 (Madeyski et al. IEEE TSE 2014). Use `// Stryker disable` annotations
 sparingly; do NOT auto-generate tests to "kill" survivors (Goodhart).
5. Calibrate thresholds against own baseline after 4 weeks of runs (NOT the
 default 80/70/60 which is JVM PIT folklore).

## Migration if needed
- Stryker config is project-scoped; remove the workflow and `stryker.conf.json`
 to revert.
```

### Trip wires for adoption (per-project decision, not paved-road default)

Adopt Stryker on **specific critical module** when ANY of:

1. **External audit / post-incident analysis** identifies test-quality gap on a critical module (auth, billing, tenant isolation)
2. **SOC2 auditor specifically requests** mutation testing evidence (rare — not standard SOC2 CC4.1/CC7.1 requirement)
3. **Bug class repeatedly slipping through** Jest tests on a specific critical module despite high coverage
4. **Property-based testing ([AgDR-0120](AgDR-0120-dast-runtime-validation-schemathesis-nuclei-zap-baseline.md)) gap** clearly identified on a non-API surface where Schemathesis can't reach (e.g., pure business logic functions)

### Why higher-ROI alternatives are preferred

- **Pact contract testing** ([AgDR-0119](AgDR-0119-pact-as-contract-testing-with-self-hosted-broker.md)): catches cross-service API contract drift — high ROI for B2B SaaS multi-repo
- **Schemathesis property-based testing** ([AgDR-0120](AgDR-0120-dast-runtime-validation-schemathesis-nuclei-zap-baseline.md)): catches multi-tenant IDOR via stateful auth tests — directly addresses our top threat per [AgDR-0135](AgDR-0135-casl-postgres-rls-as-authorization-stack.md) CASL+RLS architecture
- **Multi-tenant integration tests** with 2-tenant fixtures ([AgDR-0120](AgDR-0120-dast-runtime-validation-schemathesis-nuclei-zap-baseline.md)): OWASP API Top 10 BOLA recommended methodology
- **Coverage thresholds** in Jest config + Vitest config: minimum baseline check (free)
- **Code review** (PR gates): catches most test-quality issues humans care about

These together catch the same bug classes Stryker would catch, with predictable performance and adoption pattern verified in real B2B SaaS.

### Re-evaluation triggers (paved-road template change)

- Mainstream B2B SaaS adoption shifts (e.g., Linear/Vercel/Stripe publish mutation testing engineering posts)
- DORA Four Keys / NIST SSDF / OWASP DSOMM add mutation testing as core practice
- Stryker resolves equivalent mutants problem with automated detector
- Vitest runner becomes production-ready (`pool` configurability, TZ handling)
- Real B2B SaaS public adoption rate crosses 20% (currently ~0%)

### OLS reference note

OLS uses Stryker on 6 services (contact, note, annotation, collection, favorites, history) with thresholds 80/70/60. **Paved road diverges from OLS** because:
- Real B2B SaaS adopters (Linear/Vercel/PostHog/Stripe/Supabase/Resend) **don't publicly document mutation testing**
- Academic research (Madeyski 2014, Petrović 2018, Just FSE 2014) demonstrates fundamental mutation testing limits
- Thresholds 80/70/60 = cargo-culted JVM PIT defaults
- Whole-codebase mutation testing = abandoned by Google (Petrović ICSE 2018)
- McKinley tokens better spent on Pact + Schemathesis (already adopted, higher ROI)

OLS pattern was likely cargo-culted "test quality = best practice" without analyzing real adoption + academic limits. Paved road corrects with right-tool-for-right-threat approach (mirror DAST/ZAP defer in [AgDR-0120](AgDR-0120-dast-runtime-validation-schemathesis-nuclei-zap-baseline.md)).

## Baseline & Deviations

**Baseline:** [None applicable](N/A) — **Accessed:** 2026-05-12
**Alignment:** N/A

**Justification:** This AgDR is a paved-road meta/policy decision to *defer* mutation testing from the v1 template and document Stryker as an optional pattern. There is no upstream vendor baseline for "should this practice be adopted as a paved-road default" — vendor docs (Stryker) describe how to use the tool, not whether a B2B SaaS template should mandate it. The decision draws on academic research (Madeyski IEEE TSE 2014, Just FSE 2014, Petrović & Ivanković ICSE 2018), industry-practice surveys (DORA, NIST SSDF, OWASP DSOMM — none of which include mutation testing as a core practice), and empirical adoption signal (zero public B2B SaaS engineering posts 2024-2026). When a project does adopt Stryker on a critical module (per the trip wires in this AgDR), that decision will align with Stryker's own configuration docs at that time and would carry its own per-project Baseline & Deviations entry; this umbrella AgDR has no upstream configuration to align against.

## Artifacts

- This AgDR
- Stryker JS official: <https://stryker-mutator.io>
- Stryker JS GitHub (Apache-2.0): <https://github.com/stryker-mutator/stryker-js>
- @stryker-mutator/core npm: <https://www.npmjs.com/package/@stryker-mutator/core>
- Stryker Jest Runner docs: <https://stryker-mutator.io/docs/stryker-js/jest-runner/>
- Stryker Vitest Runner docs (experimental status): <https://stryker-mutator.io/docs/stryker-js/vitest-runner/>
- Stryker incremental mode: <https://stryker-mutator.io/docs/stryker-js/incremental/>
- Stryker React guide: <https://stryker-mutator.io/docs/stryker-js/guides/react/>
- Madeyski et al. IEEE TSE 2014 — Equivalent mutants 30-40%: <https://ieeexplore.ieee.org/document/6779605>
- Just et al. FSE 2014 — "Mutants: a valid substitute for real faults?": <https://homes.cs.washington.edu/~rjust/publ/mutants_real_faults_fse_2014.pdf>
- Petrović & Ivanković ICSE 2018 (Google) — State of mutation testing at Google: <https://research.google/pubs/state-of-mutation-testing-at-google/>
- Stryker performance issues #4012, #4287 (real-world 2-6h runs): <https://github.com/stryker-mutator/stryker-js/issues>
- DORA Four Keys (NO mutation testing in metrics): <https://dora.dev>
- NIST SSDF SP 800-218 (DAST/test guidance, NO mutation testing mandate): <https://nvlpubs.nist.gov/nistpubs/specialpublications/nist.sp.800-218.pdf> <!-- # agdr-skip-url-check -->
- OWASP DSOMM (NO mutation testing in core dimensions): <https://dsomm.owasp.org/matrix>
- Stryker Mutator (official docs): <https://stryker-mutator.io/docs/>
- Goodhart's law (anti-pattern reference for AI survivor-killing): <https://en.wikipedia.org/wiki/Goodhart%27s_law>
- Choose Boring Technology (McKinley 2015): <https://mcfunley.com/choose-boring-technology>
- Glyph 2024 — Against Innovation Tokens: <https://blog.glyph.im/2024/07/against-innovation-tokens.html>
- Related: [AgDR-0112](AgDR-0112-vitest-as-unit-component-test-runner.md) (Vitest frontend), [AgDR-0113](AgDR-0113-jest-swc-as-backend-test-framework.md) (Jest backend — Stryker jest-runner mandatory IF adopted), [AgDR-0119](AgDR-0119-pact-as-contract-testing-with-self-hosted-broker.md) (Pact higher-ROI alternative for cross-service correctness), [AgDR-0120](AgDR-0120-dast-runtime-validation-schemathesis-nuclei-zap-baseline.md) (Schemathesis higher-ROI alternative for multi-tenant IDOR + DAST defer mirror pattern), [AgDR-0135](AgDR-0135-casl-postgres-rls-as-authorization-stack.md) (CASL+RLS top threat = multi-tenant IDOR addressed by Schemathesis stateful)
- OLS reference: OLS line 245 — OLS uses `Stryker ^9.6.1` + `@stryker-mutator/core` + `@stryker-mutator/jest-runner` on 6 services with thresholds 80/70/60. Paved road diverges (defer + optional pattern doc) per sourced reality alignment.
