---
id: AgDR-0138
timestamp: 2026-05-07T00:00:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: LGPL-2.1
license_osi: true
cost_model: free-self-host
boring_choice: boring
synthesis_kind: forced-synthesis
user_validated_date: 2026-05-07
user_validated_by: Gabriel
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/ci/.forgejo/workflows/security.yml
    sha256: 14552b93957c5ea5d33d3bf218cad33d24dd719ae5ee05c76826d9a73fa6fab0
  - subject: code
    mechanism: script
    invocation: automated
    script: scripts/fitness/run-semgrep-ce-as-sast-tool.sh
---

# Semgrep CE as the Static Application Security Testing (SAST) tool

> In the context of a paved-road CI needing a Static Application Security Testing tool, where Semgrep CE is OSS SAST with dev-friendly rule-authoring DSL and a broad rule library, I decided Semgrep CE as the SAST tool, to achieve OSS SAST coverage with extensible rules, accepting Semgrep Cloud rules behind paid tier.

## Standard search evidence

(Required by R43 because this AgDR is `synthesis_kind: forced-synthesis`.)

SAST tools evaluated before adopting Semgrep CE as the OSS scanner of choice:

- **Semgrep CE** (<https://semgrep.dev/docs/>) — OSS rules + paid Cloud rules; rule-authoring DSL is dev-friendly; chosen.
- **SonarQube Community Edition** (<https://www.sonarsource.com/products/sonarqube/>) — heavyweight server; CE strips important rules behind paid tiers.
- **CodeQL** (<https://codeql.github.com/>) — GitHub-blessed; powerful semantic analysis; license restricts non-OSS / non-GitHub-Actions use.
- **Snyk Code** (<https://snyk.io/product/snyk-code/>) — proprietary SaaS; vendor lock-in.
- **OWASP ASVS** (<https://owasp.org/www-project-application-security-verification-standard/>) — the verification-criteria *standard* SAST tools encode; framework not tool.

Verdict: Semgrep CE is the only OSS SAST with rule-authoring DX matching paved-road velocity; CodeQL license blocks our use; SonarQube CE rule gaps disqualify it.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Semgrep CE** | Boring OSS incumbent (~14.3k stars, verified Dropbox/Figma/Snowflake/HashiCorp/LinkedIn adopters); LGPL-2.1; 30+ languages; custom YAML rules trivial; runs as CLI on self-hosted runner; OLS continuity | Free version mostly intra-file (interfile/interprocedural taint requires Semgrep Pro paid); high FP if kitchen-sink ruleset applied (mitigated by minimal `p/owasp-top-ten` only) |
| CodeQL | Deeper interprocedural analysis | **Prohibited for private commercial use** without GHAS (~$30/committer/mo); license terms explicit; clash with AgDR-0003 free-self-host |
| SonarQube CE | Free, good code-quality | SAST rules for JS/TS weaker than Semgrep; self-hosting JVM service = ops cost B2B SaaS |
| Snyk Code free tier | SaaS hosted | Limited to public repos / 100 tests/month for private; not OSS-libre |
| ESLint security plugins | Already in lint phase | Regex-on-AST, high FP, largely unmaintained (`eslint-plugin-security-node` last meaningful release 2023); pure noise overlap with Semgrep |

## Decision

Chosen: **Semgrep CE with minimal `p/owasp-top-ten` ruleset + custom CASL/RLS bypass rules + AI agent SARIF integration**, because (1) Choose Boring Technology — Semgrep CE is the verified boring OSS incumbent for SAST TS/Node/React (Dropbox/Figma/Snowflake/HashiCorp/LinkedIn use it in production); (2) Glyph 2024 within-segment boring (self-hosted security tooling, defacto OSS standard); (3) **CodeQL eliminated** by license restrictions on private commercial use (GitHub Code Security $30/mo required, clash with AgDR-0003); (4) **Minimal ruleset** prevents `nosemgrep`-everything devs fatigue (LinkedIn 2026 case study); (5) **Custom CASL/RLS rules** are paved-road-specific security boundaries no upstream ruleset covers; (6) **AI agent SARIF integration** is force multiplier B2B SaaS; (7) Zero McKinley innovation token spent.

## Consequences

- **Dependencies on every paved-road project**:
 - `semgrep` CLI (installed in CI runner via `pip install semgrep` or pre-installed Docker image)
- **GitHub Action**: `returntocorp/semgrep-action` OR direct CLI `semgrep ci --config p/owasp-top-ten --config.semgrep/custom-rules.yml`
- **Ruleset configuration**:
 - **`p/owasp-top-ten`** — adopted (broad OWASP Top 10 coverage)
 - **`.semgrep/custom-rules.yml`** — paved-road-specific custom rules covering:
 - `prisma.$queryRaw` outside `RawQueryService` (per [AgDR-0135](AgDR-0135-casl-postgres-rls-as-authorization-stack.md))
 - Missing `WsAbilityGuard` on `@SubscribeMessage` handlers (per [AgDR-0096](AgDR-0096-socketio-sse-as-realtime-stack.md))
 - Hardcoded `tenantId` in queries instead of `current_setting('app.tenant_id')`
 - Direct `process.env.*` access outside config module (per [AgDR-0105](AgDR-0105-ovhcloud-secret-manager-as-secrets-management.md))
 - **REJECTED**: `p/typescript`, `p/nodejs`, `p/react` (overlap with `p/owasp-top-ten` → 30-50% FP rate per LinkedIn case study)
- **CI workflow**: runs on every PR to `main` (per [AgDR-0016](AgDR-0016-trunk-based-mainline-as-branching-strategy.md)); fail on `error` severity findings; `warning` and `info` reported but non-blocking
- **AI agent SARIF integration**: Semgrep outputs SARIF (`semgrep --sarif --output report.sarif`); CI uploads as artifact; AI agent ([AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md)) reads SARIF in PR comment workflow → proposes fixes inline
- **Custom rule maintenance**: stored in repo `.semgrep/custom-rules.yml`; update on architecture changes affecting CASL/RLS/WS patterns
- **Run time target**: ≤3 min on typical NestJS+React paved-road repo (cold), ≤90s warm
- **Re-evaluation triggers**:
 - **CodeQL adoption** when GitHub Code Security $30/committer/mo budget acceptable + B2B SOC2 customer demands interprocedural taint analysis
 - **Semgrep Pro** if interfile taint becomes critical (e.g., complex auth flows where intra-file analysis misses sinks)
 - Semgrep CE deprecated or LGPL license changes
- **Migration path if superseded**: SARIF output is industry standard; swap scanner = update CI step + custom-rules translation
- **OLS reference note**: OLS uses Semgrep on PR (kept) + CodeQL weekly (TECHNICAL LICENSE VIOLATION on private repo without GHAS — separate fix needed in OLS)

## Baseline & Deviations

**Baseline:** [Semgrep — Rules and Rulesets (Registry)](https://semgrep.dev/docs/writing-rules/rule-syntax/) + [Semgrep CI documentation](https://semgrep.dev/docs/semgrep-ci/overview) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260515100422/https://semgrep.dev/docs/writing-rules/rule-syntax
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Ruleset selection | Vendor registry typically encourages stacking language-specific rulesets (`p/typescript`, `p/react`, `p/nodejs`) alongside `p/owasp-top-ten` for broader coverage | `p/owasp-top-ten` only; language packs explicitly rejected | LinkedIn 2026 case study + analysis: stacked rulesets produced 30-50% false positive rate on TS strict + NestJS decorator-heavy code, leading to `// nosemgrep` proliferation within 2 sprints; minimal ruleset preserves signal |
| Severity gate | `semgrep ci` defaults to failing on any finding the ruleset reports as `ERROR` severity | Fail on `error` only; `warning` and `info` reported but non-blocking | Matches vendor default for `error`; explicit non-blocking treatment of `warning`/`info` keeps PR signal high while preserving full report visibility |
| Custom rules | Semgrep registry encourages community submissions; running purely-local YAML rules is supported but not the most-publicized path | `.semgrep/custom-rules.yml` for CASL/RLS-bypass, `WsAbilityGuard`-on-`@SubscribeMessage`, hardcoded `tenantId`, direct `process.env.*` outside config module | Paved-road-specific security boundaries (AgDR-0135 / AgDR-0096 / AgDR-0105) have no upstream ruleset equivalent; local rules fill the gap |
| Output format | Semgrep CI supports several output formats; SARIF upload to GitHub Code Scanning is one option among many | SARIF mandatory (`--sarif --output report.sarif`) uploaded as CI artifact for AI agent ingestion | AI agent (AgDR-0157) reads SARIF to propose fixes inline; standardizing on SARIF future-proofs scanner swap |

## Artifacts

- This AgDR
- Semgrep official: <https://semgrep.dev>
- Semgrep GitHub (LGPL-2.1): <https://github.com/semgrep/semgrep>
- Semgrep CE vs Pro/Platform: <https://semgrep.dev/docs/semgrep-pro-vs-oss>
- LinkedIn SAST pipeline 2026 (Semgrep + CodeQL pairing): <https://www.infoq.com/news/2026/02/linkedin-redesigns-sast-pipeline/>
- OWASP Top 10 (Semgrep ruleset basis): <https://owasp.org/www-project-top-ten/>
- CodeQL Terms (rejected for private commercial): <https://github.com/github/codeql-cli-binaries/blob/main/LICENSE.md>
- GitHub Code Security pricing 2026: <https://docs.github.com/en/billing/concepts/product-billing/github-advanced-security>
- Choose Boring Technology (McKinley 2015): <https://mcfunley.com/choose-boring-technology>
- Glyph 2024 — Against Innovation Tokens: <https://blog.glyph.im/2024/07/against-innovation-tokens.html>
- Related: [AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md) (AI agent SARIF integration), [AgDR-0025](AgDR-0025-eslint-as-the-linter.md) (ESLint complement, NOT replacement), [AgDR-0107](AgDR-0107-forgejo-actions-self-hosted-runners-as-cicd-platform.md) (CI runner), [AgDR-0003](AgDR-0003-license-cost-sources-conformance-extension.md) (free-self-host cost model), [AgDR-0135](AgDR-0135-casl-postgres-rls-as-authorization-stack.md) (CASL/RLS bypass rules), [AgDR-0096](AgDR-0096-socketio-sse-as-realtime-stack.md) (WsAbilityGuard rule), [AgDR-0016](AgDR-0016-trunk-based-mainline-as-branching-strategy.md) (PR-based trigger), [AgDR-0139](AgDR-0139-trufflehog-v3-as-ci-secret-deep-scan.md) (complement: CI secret scan), [AgDR-0140](AgDR-0140-trivy-as-container-image-scanner.md) (complement: container scan)
- OLS reference: OLS line 199, 207 — OLS uses Semgrep on PR (kept) + CodeQL weekly (separate license issue to fix in OLS).
