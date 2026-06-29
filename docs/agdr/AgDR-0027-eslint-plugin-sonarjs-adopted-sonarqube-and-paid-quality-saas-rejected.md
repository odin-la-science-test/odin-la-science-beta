---
id: AgDR-0027
timestamp: 2026-05-07T11:30:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: LGPL-3.0
license_osi: true
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/monorepo-base/packages/eslint-config/base.js
    sha256: 6fb2c0a6297dc00d43c970aa573c8166d7b9ef3dca7cc522166966aaecf9a717
  - subject: code
    mechanism: script
    invocation: automated
    script: scripts/fitness/run-eslint-plugin-sonarjs-adopted-sonarqube-and-paid-quality-saas-rejected.sh
---

# eslint-plugin-sonarjs adopted; SonarQube / SonarCloud / Codacy / DeepSource / Qlty rejected as code-quality platform

> In the context of a paved-road needing code-quality lint coverage beyond ESLint defaults, where eslint-plugin-sonarjs provides SonarSource's rule set lint-time without server, I decided eslint-plugin-sonarjs and REJECT SonarQube/SonarCloud/Codacy/DeepSource/Qlty as paid or server-bound, to achieve lint-time quality coverage with zero infra, accepting partial SonarQube rule coverage.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **`eslint-plugin-sonarjs` in existing ESLint config + Vitest GH Action coverage** | LGPL-3.0 OSS by SonarSource themselves; ~60+ Sonar TS rules ported (cognitive-complexity, duplication, redundant-jump); zero new boundary token; zero new infra; matches Vercel/Linear/Supabase/Resend/PlanetScale tier | Doesn't cover taint analysis (the SAST half is Semgrep CE AgDR-0138); no trend dashboards (not needed v1); rule tuning required to avoid false-positive fatigue |
| SonarQube Community Edition (self-host) | Free OSS; full Sonar rule engine | No PR decoration / branch analysis / taint analysis = real adoption requires Developer; JVM 4GB + ES + Postgres weight on OVH; ~10% marginal coverage over ESLint; bait-and-switch toward paid edition |
| SonarQube Developer Edition (self-host) | PR decoration + branch + taint | ~$2.5k/yr@100k LOC paid clash AgDR-0003; 1 McKinley token spent on JVM boundary; Semgrep CE (AgDR-0138) already covers the SAST half free; no TS-first B2B SaaS adopters at our tier |
| SonarCloud (SaaS) | Managed; no infra | Azure-hosted no dedicated EU region guarantee; paid private repos; same rule overlap as CE |
| Codacy | Polished UI; fast onboarding | $15-30/dev/mo paid; weak EU residency story; no decisive advantage over ESLint+Semgrep CE |
| DeepSource | TS-native; GitHub-app first | Self-host = Enterprise tier paid; no compelling adopters at our tier |
| Qlty.sh (ex-CodeClimate Quality) | Free 250 min/mo tier | New product post-2024 rebrand; not boring yet (no adoption signal) |
| Codecov / Coveralls | Coverage trend dashboards | 2021 Codecov bash uploader supply-chain compromise; PR comment use case covered for free by GH Action; SaaS clash AgDR-0003 |
| AI PR reviewer (CodeRabbit / Greptile / Qodo) | Catches intent/naming/missing-tests/architectural-drift (orthogonal to ESLint) | Warrants separate AgDR debate; deferred |
| No quality tooling beyond TS-strict + ESLint + Semgrep CE | Maximum simplicity | Misses cognitive-complexity + duplication signals that `eslint-plugin-sonarjs` provides for free |

## Decision

Adopt the following code-quality stack (paved road v1) **because** SonarSource themselves publish `eslint-plugin-sonarjs` as the same rules in ESLint form, the security-critical SAST half is already covered by Semgrep CE (AgDR-0138), modern TS-first B2B SaaS startups (Vercel/Linear/Supabase/Resend/PlanetScale) ship without SonarQube, and adding a JVM+ES+Postgres-weight quality platform for ~10% marginal rule coverage spends a McKinley token on cargo-culted enterprise tooling:

1. **Add `eslint-plugin-sonarjs` (LGPL-3.0)** to the ESLint flat config from AgDR-0025 with **curated rule subset**:
 - Extends `plugin:sonarjs/recommended` (default safe baseline).
 - Targeted opt-in: `sonarjs/cognitive-complexity` threshold 15, `sonarjs/no-identical-functions`, `sonarjs/no-duplicate-string` threshold 5.
 - Avoid all-rules-on (false-positive fatigue per Fowler / Google "broken windows" anti-pattern).
2. **Vitest coverage on every PR** via `davelosert/vitest-coverage-report-action` (MIT OSS) — posts PR comment with diff coverage; no SaaS dependency; no Codecov/Coveralls.
3. **Explicitly REJECT** SonarQube CE/Developer/Enterprise, SonarCloud, Codacy, DeepSource, Qlty.sh, Codecov, Coveralls for paved road v1.
4. **Defense-in-depth security half is unchanged**: Semgrep CE (AgDR-0138) for SAST, TruffleHog (AgDR-0139) for secrets, OWASP ZAP (AgDR-0120) for DAST, Renovate (AgDR-0110) for dependencies, fail2ban (AgDR-0137) for runtime.
5. **Trip wires documented**:
 - **`jscpd`** for cross-file block-level duplication: promoted from trip-wire to baseline in [AgDR-0029](AgDR-0029-jscpd-as-cross-file-copy-paste-detector.md) — complementary to sonarjs (sonarjs covers function + string level; jscpd covers cross-file block level).
 - **Dedicated quality platform reconsidered** only on concrete trigger: (a) polyglot stack (Python/Go/Rust added — Semgrep CE still covers, but Sonar rule density may matter), (b) SOC 2 / ISO 27001 auditor explicitly requires Sonar-style report artifact, (c) team grows past ~15 devs and trend dashboards become a management tool.
 - **Codecov / Coveralls** reconsidered if historical coverage trend graphs become valuable (post-team-growth).
 - **AI PR reviewer AgDR** (CodeRabbit / Greptile / Qodo) as separate orthogonal future debate — deterministic static analysis ≠ semantic AI review; both layers may coexist.

## Consequences

### ESLint flat config patch (excerpt)

```typescript
// eslint.config.ts
import sonarjs from 'eslint-plugin-sonarjs';

export default [
 //... existing typescript-eslint, prettier configs
 sonarjs.configs.recommended,
 {
 rules: {
 'sonarjs/cognitive-complexity': ['error', 15],
 'sonarjs/no-identical-functions': 'error',
 'sonarjs/no-duplicate-string': ['error', { threshold: 5 }],
 },
 },
];
```

### Forgejo Actions PR coverage (excerpt)

```yaml
#.forgejo/workflows/test.yml (extension)
- name: Vitest with coverage
 run: pnpm vitest run --coverage --reporter=verbose
- name: Report coverage on PR
 if: github.event_name == 'pull_request'
 uses: davelosert/vitest-coverage-report-action@v2
 with:
 json-summary-path:./coverage/coverage-summary.json
 json-final-path:./coverage/coverage-final.json
```

### Maintenance impact

- **Zero new infra.** No JVM, no ES, no extra Postgres schema, no scanner CLI.
- **Zero new boundary token.** `eslint-plugin-sonarjs` runs inside the same `pnpm lint` command and same GH Actions step as ESLint.
- **Rule tuning** = one PR per quarter to add/remove individual rules based on signal-vs-noise feedback from team.
- **Coverage threshold** = team operational choice (block vs warn is config, not a paved-road decision; no canonical published source mandates either default).

### Token budget

McKinley innovation tokens spent: **0**. Within ESLint + Vitest + Forgejo Actions ecosystems already committed. `eslint-plugin-sonarjs` shares the same boundary as ESLint (same `pnpm lint` invocation, same Forgejo Actions step).

## Baseline & Deviations

**Baseline:** [eslint-plugin-sonarjs — README (recommended config)](https://github.com/SonarSource/eslint-plugin-sonarjs) + [SonarSource cognitive-complexity rule docs](https://github.com/SonarSource/eslint-plugin-sonarjs/blob/master/docs/rules/cognitive-complexity.md) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260318040232/https://github.com/SonarSource/eslint-plugin-sonarjs
**SourceTier:** community-repo
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Rule set scope | Plugin ships `recommended` config plus an extensive opt-in catalogue; vendor docs show all rules as available | `recommended` + targeted opt-in (`cognitive-complexity`, `no-identical-functions`, `no-duplicate-string`) only | Avoids the false-positive-fatigue anti-pattern (Fowler / Google Engineering Practices "broken windows"); rules turned off get ignored, so paved road keeps a curated subset |
| Cognitive complexity threshold | SonarSource default is 15 | Same — 15 | Aligned with vendor default |
| Duplicate-string threshold | Default 3 | 5 | Default is too noisy on real codebases (test fixtures, Tailwind class strings); 5 keeps signal-to-noise viable while still flagging real duplication |
| Coverage reporting | sonarjs is rule-only; coverage tooling outside its scope | `davelosert/vitest-coverage-report-action` for PR comment with diff coverage; no Codecov/Coveralls | Avoids 2021 Codecov bash uploader supply-chain risk; GH Action delivers the only signal needed v1 |

## Artifacts

- ESLint config patch: `eslint.config.ts` (`eslint-plugin-sonarjs` extension)
- Forgejo Actions coverage step: `.forgejo/workflows/test.yml`
- Runbook: `docs/runbooks/code-quality.md` (rule tuning workflow, false-positive triage, when to revisit dedicated platform)

External sources:

- [eslint-plugin-sonarjs (npm)](https://www.npmjs.com/package/eslint-plugin-sonarjs)
- [eslint-plugin-sonarjs (GitHub, SonarSource)](https://github.com/SonarSource/eslint-plugin-sonarjs)
- [eslint-plugin-sonarjs cognitive-complexity rule](https://github.com/SonarSource/eslint-plugin-sonarjs/blob/master/docs/rules/cognitive-complexity.md)
- [SonarQube hardware requirements (4GB RAM, ES, Postgres)](https://docs.sonarsource.com/sonarqube-server/latest/requirements/hardware-requirements/) <!-- # agdr-skip-url-check -->
- [SonarQube plans & pricing (CE limitations)](https://www.sonarsource.com/plans-and-pricing/sonarqube/)
- [Sonar GDPR / data residency posture](https://docs.sonar.expert/sonar-security-certifications/sonar-and-general-data-protection-regulation-gdpr)
- [CodeQL — security-and-quality query suite](https://codeql.github.com/codeql-query-help/javascript/)
- [davelosert/vitest-coverage-report-action](https://github.com/davelosert/vitest-coverage-report-action)
- [Codecov bash uploader supply-chain incident (2021)](https://about.codecov.io/security-update/)
- [jscpd — JS copy-paste detector](https://github.com/kucherenko/jscpd)
- [Qlty rebrand announcement (CodeClimate Quality → Qlty)](https://codeclimate.com/blog/code-climate-quality-is-now-qlty-software)
- [Google Engineering Practices — code review rigor](https://google.github.io/eng-practices/review/)
- [Martin Fowler — bliki (canonical software engineering reference, e.g. broken windows / static analysis)](https://martinfowler.com/bliki/)
