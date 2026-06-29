---
id: AgDR-0029
timestamp: 2026-05-09T15:00:00Z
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
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/monorepo-base/package.json
    sha256: a47bdc52ef74f63f1939a81cc7f21b9adbdff382c1af50446e767c40f6714988
  - subject: code
    mechanism: script
    invocation: automated
    script: scripts/fitness/run-jscpd-as-cross-file-copy-paste-detector.sh
---

# `jscpd` as the cross-file copy-paste detector (block-level), complementing `eslint-plugin-sonarjs`

> In the context of a paved-road on ESLint v9 lint-time which catches per-file duplication, facing the gap of cross-file copy-paste detection, where jscpd is block-level cross-file duplication detector, I decided jscpd as the cross-file copy-paste detector complementing ESLint, to achieve detection of cross-file duplicates, accepting jscpd's false-positive rate on similar boilerplate.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **`jscpd` (MIT, npm devDep)** | OSS Node-native; ~150 langs incl. TS/JS/SQL; zero JVM; threshold-based CI exit; used by Super-Linter / MegaLinter / Codacy; active maintenance; 0 tokens | Rabin-Karp tokenization (not semantic); SARIF only via wrappers |
| PMD CPD | BSD; mature; supports TS officially | JVM dependency in pnpm-only repo; minor TS parser quirks (shebang) |
| Simian | Apache-2.0 (re-licensed) | Stagnant; no native TS grammar (line-based) |
| Fallow (Rust + Oxc) | Fast; semantic detection mode; TS-targeted | Freemium (paid runtime layer) clashes AgDR-0003; new product not boring yet |
| Qodana (JetBrains) | Polished; mature | Commercial ~$40/dev/mo; fails OSS + free-self-host |
| SonarQube CE bundled CPD | OSS LGPL; included in CE | SonarQube CE already rejected wholesale in AgDR-0027 (JVM + ES + Postgres weight) |
| `scc` / `tokei` | Fast Rust line counters | No copy-paste detection (out of scope) |
| Do nothing (sonarjs only) | Maximum simplicity | Block-level cross-file duplication undetected (documented AgDR-0027 gap) |

## Decision

Adopt **`jscpd`** as the canonical cross-file copy-paste detector, complementing `eslint-plugin-sonarjs` (AgDR-0027), **because**:

1. It is the only candidate that satisfies all paved-road constraints simultaneously: OSS + free-self-host + Node-native (no JVM) + actively maintained + multi-language (TS/JS/SQL/HTML/CSS).
2. It fills the exact gap AgDR-0027 §5 documented (block-level cross-file duplication beyond function-identity and string-literal scope).
3. It runs as a single npm devDep + single CI step — zero new boundary token, zero new infra.
4. The strict / zero-tolerance stance on detected duplication is consistent with AgDR-0154 DRY discipline; Rule of Three remains enforced at PR review level (AgDR-0155) for borderline cases.
5. Coverage layering with sonarjs is complementary, not redundant: sonarjs catches identical functions and repeated string literals; jscpd catches arbitrary contiguous code blocks repeated across files.

Configuration (thresholds, ignore patterns, reporter format) belongs in `.jscpd.json` at repo root and is **out of scope for this AgDR** — operational tuning, not architectural decision.

## Consequences

### Tier-2 fitness function (per AgDR-0156)

`jscpd` runs in the same lint workflow as ESLint and the config-linting trio (AgDR-0028). Threshold-based exit code fails the CI job; PR is blocked until duplication is removed or explicitly justified via inline `// jscpd:ignore-start` / `// jscpd:ignore-end` block (justification required by AgDR-0155 review checklist).

### Verifier-to-AgDR coverage (per AgDR-0156 mapping)

`jscpd` mechanically verifies the DRY principle from AgDR-0154 at the cross-file block level. AgDR-0027 sonarjs continues to verify duplication at function and string levels. Combined coverage = function + string + cross-file block — leaving only intra-function near-duplicate logic to PR-review judgment (AgDR-0155).

### Relation to AgDR-0027

AgDR-0027 §5 trip-wire points to this AgDR (AgDR-0029) for cross-file block duplication detection; the AgDR-0027 sonarjs decision is otherwise scoped to function and string levels.

### Trip wires documented

- **Reopen if Fallow matures and graduates from freemium** (Rust + Oxc + semantic mode would be a meaningful upgrade if license terms align with AgDR-0003).
- **Reopen if polyglot stack adopted** (Python/Go/Rust services added — PMD CPD's broader language matrix may then justify the JVM tax).
- **Reopen if jscpd maintenance lapses** (>6 months no commits, security advisory, or unpatched CVE).

### Token budget

McKinley innovation tokens spent: **0**. Within the npm + Forgejo Actions ecosystems already committed. `jscpd` adds one devDep and one CI step inside the existing lint workflow; no new vendor, no new boundary.

## Baseline & Deviations

**Baseline:** [jscpd — JavaScript Copy/Paste Detector](https://github.com/kucherenko/jscpd) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260506180016/https://github.com/kucherenko/jscpd
**SourceTier:** community-repo
**Alignment:** Full

**Verified aspects:**
- **Tool adoption as-is:** `jscpd` adopted with its upstream Rabin-Karp tokeniser-based detection — no fork, no custom engine, no patches.
- **Multi-language coverage:** Relies on `jscpd`'s ~150 built-in language tokenisers (TS/JS/SQL/HTML/CSS et al.) — sufficient for our paved-road stack.
- **CI integration model:** Uses jscpd's documented threshold-based exit code in CI; aligns with the same `pnpm` invocation pattern as ESLint.
- **Ignore mechanism:** Uses upstream `// jscpd:ignore-start` / `// jscpd:ignore-end` block-level escape hatches as documented; PR review (AgDR-0155) gates justification.
- **Coverage layering:** Complementary to `eslint-plugin-sonarjs` (AgDR-0027) at the cross-file block scope; combined coverage = function + string + cross-file block per jscpd's documented scope.
- **Configuration boundary:** All thresholds, ignore patterns, reporter format live in upstream-format `.jscpd.json` per the jscpd README — no custom config surface.

## Artifacts

- Configuration file: `.jscpd.json` at repo root (thresholds, ignore patterns — out of scope for this AgDR)
- CI integration: `.forgejo/workflows/lint.yml` (new step alongside ESLint and config-linting trio per AgDR-0028)
- Verifier-to-AgDR mapping: updated in AgDR-0156 fitness functions table to include `jscpd` covering AgDR-0154 DRY at cross-file block level

External sources:

- [jscpd — JavaScript Copy/Paste Detector (GitHub)](https://github.com/kucherenko/jscpd)
- [jscpd on npm](https://www.npmjs.com/package/jscpd)
- [PMD CPD — Copy/Paste Detector documentation](https://pmd.github.io/pmd/pmd_userdocs_cpd.html)
- [Simian — Similarity Analyser (Quandary Peak)](https://simian.quandarypeak.com/)
- [Fallow — Rust copy-paste detector with Oxc parser](https://github.com/fallow-rs/fallow)
- [Qodana pricing (JetBrains commercial)](https://www.jetbrains.com/help/qodana/pricing.html)
- [SonarSource — Manage duplicated code with Sonar (CPD engine note)](https://www.sonarsource.com/blog/manage-duplicated-code-with-sonar)
- [Hunt & Thomas — *The Pragmatic Programmer* (DRY principle)](https://pragprog.com/titles/tpp20/the-pragmatic-programmer-20th-anniversary-edition/)
- [Sandi Metz — *The Wrong Abstraction* (RailsConf 2014)](https://sandimetz.com/blog/2016/1/20/the-wrong-abstraction)
- [Rabin-Karp string-search algorithm (basis of jscpd tokenizer)](https://en.wikipedia.org/wiki/Rabin%E2%80%93Karp_algorithm)
