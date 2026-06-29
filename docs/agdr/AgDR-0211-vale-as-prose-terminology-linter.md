---
id: AgDR-0211
timestamp: 2026-05-29T12:00:00Z
agent: claude-code
model: claude-opus-4-8
trigger: user-prompt
status: executed
language: en
license: MIT
license_osi: true
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
user_validated_date: 2026-05-29
user_validated_by: Gabriel
operational_surface: false
verifications:
  - subject: code
    mechanism: linter
    invocation: automated
    script: scripts/fitness/run-vale.sh
---

# Vale as the prose / terminology linter — markup-aware docs style + deprecated-term enforcement

> In the context of a docs-heavy paved-road where deprecated terms and style drift in prose that spelling and link checkers miss, I decided to adopt Vale as the markup-aware prose linter, to achieve mechanical terminology and style enforcement, accepting per-rule configuration upkeep.

## Context

- The docs-quality stack covers two layers today: [AgDR-0033](AgDR-0033-markdownlint-cli2-and-cspell-as-docs-quality-stack.md) (markdownlint structure + cspell spelling) and [AgDR-0200](AgDR-0200-lychee-and-codegen-with-markers-cross-file-markdown-consistency.md) (lychee link integrity + codegen-with-markers for derived sections).
- **Neither catches stale free-prose terminology.** When a decision renames a technology (e.g. MinIO → SeaweedFS per [AgDR-0090](AgDR-0090-seaweedfs-as-s3-compatible-object-storage.md), or the Redis → Valkey cache per [AgDR-0091](AgDR-0091-valkey-as-in-memory-store.md)), prose sentences keep the old name: it is neither a misspelling (cspell passes), nor a broken link (lychee passes), nor a codegen-marked region. This was observed concretely — architecture diagrams and a live DR runbook still said "MinIO" weeks after the cutover.
- cspell `flagWords` was evaluated for this and **rejected for entangled terms**: `flagWords` is global and token-level and overrides the dictionary, so banning `minio` would fail the live code (`MinioService`, the `minio-js` client, `MINIO_ROOT_*` env) and the legitimate historical AgDR references. `flagWords` fits only zero-residual bans (`whitelist`→`allowlist`).
- The missing capability is a **markup-aware prose linter** that lints English prose while *excluding code*, with substitution rules ("use X instead of Y") and a suggestion message.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Vale (chosen)** | Markup-aware (excludes code snippets → no false positives on `MinioService`); substitution / existence / occurrence / readability rules; ships Microsoft / Google / Write-the-Docs style packages (`vale sync`); official CI action; MIT; adopted by GitLab, Grafana Labs, Microsoft, Red Hat, Fedora, Angular, Datadog, Elastic | New tool + per-rule config; spelling module overlaps cspell (disable it); false-positive risk on pedantic rules (mitigated by `MinAlertLevel = error`) |
| cspell `flagWords` only | Already adopted (AgDR-0033), zero new tool | Global + token-level, code-blind → breaks on entangled terms (`minio` in `MinioService` / `minio-js` / env); no prose scoping |
| textlint | Pluggable, JS-native | Smaller ecosystem; rule sprawl; no first-party Microsoft/Google style guides |
| proselint | Zero-config prose advice | Opinionated, hard to tune; not terminology/substitution-focused; near-unmaintained |
| write-good / retext | Lightweight | Style-only, no terminology substitution, no markup-aware code exclusion |

## Decision

Adopt **Vale** ([vale.sh](https://vale.sh/), [errata-ai/vale](https://github.com/errata-ai/vale), MIT) as the paved-road prose/terminology linter, **because** (1) it is **markup-aware and excludes code** — a deprecated-term rule like `MinIO → SeaweedFS` touches only prose, never the live `MinioService` / `minio-js` code, which is exactly the gap cspell `flagWords` cannot fill; (2) it adds substitution, existence, occurrence and readability rules that spelling (cspell) and link (lychee) checkers structurally cannot; (3) it ships ready-made **Microsoft / Google / Write-the-Docs** style packages via `vale sync` so rules are not authored from scratch; (4) it is the de-facto prose linter of the docs ecosystem (GitLab, Grafana Labs, Microsoft, Red Hat, Fedora, Angular, Datadog, Elastic) with an official CI action; (5) MIT, self-hosted, €0. It **complements, does not replace** cspell (cspell remains the spelling authority for code + docs; Vale's own spelling module is disabled) and composes with markdownlint (0033) + lychee/codegen (0200) as the third docs-quality fitness function under [AgDR-0156](AgDR-0156-architectural-fitness-functions-neal-ford.md).

### 1. Configuration

- `.vale.ini` at repo root: `MinAlertLevel = error` (per the LWN guidance, to avoid frustrating contributors with suggestion-level noise), `[*.md]` scope, `BasedOnStyles` referencing a project style + optionally a synced base guide.
- **Ready-made packages to reuse** (Vale Package Hub, fetched via `vale sync` — verified 2026-05-29): style guides **Microsoft, Google, RedHat, Readability** + linter ports **write-good, proselint, alex, Joblint**. The `errata-ai/packages` index and its implementations are **MIT** (verify the specific package's licence at sync time per [AgDR-0003](AgDR-0003-license-cost-sources-conformance-extension.md)). OLS starts with its **own** authored Substitution style (zero external-licence dependency) and may layer an MIT base guide (Microsoft/Google) later — no need to author style rules from scratch.
- A project **Substitution** style for paved-road terminology — the deprecated-tech rule set, e.g. `MinIO → SeaweedFS`, `Redis → Valkey` (in the cache context), `ADR → AgDR`. This is authored content (no external style-package licence dependency).
- Vale's built-in `Vale.Spelling` rule is **disabled** — cspell (AgDR-0033) owns spelling for both code and docs; running two spell engines is redundant.
- Code is excluded automatically (Vale's markup awareness); the `MinioService` / `minio-js` code identifiers are never linted as prose.

### 2. Verification (this AgDR's fitness function)

`scripts/fitness/run-vale.sh` (thin wrapper: `vale sync` then `vale .`) returns 0/1, wired into `pnpm fitness:check` (per AgDR-0156 §4) and a Forgejo Actions docs-quality step. Declared as the `mechanism: linter` verification in this AgDR's frontmatter. In the AgDR-0156 §7 coverage inventory Vale additionally covers the AgDRs whose terminology it enforces — [AgDR-0090](AgDR-0090-seaweedfs-as-s3-compatible-object-storage.md) (SeaweedFS naming), [AgDR-0091](AgDR-0091-valkey-as-in-memory-store.md) (Valkey naming), [AgDR-0002](AgDR-0002-english-as-canonical-language.md) (English canonical) — making the docs-conformance-to-decision mechanical.

### 3. Trip wires

- If prose-style noise outweighs value even at `MinAlertLevel = error`, narrow `BasedOnStyles` to the project Substitution style only (drop the imported base guide).
- If a second consumer project needs different terminology, the Substitution style moves to a shared paved-road `styles/` package consumed via `vale sync`.

## Consequences

- New `.vale.ini` + `styles/` (project Substitution rules) + `scripts/fitness/run-vale.sh`; Vale binary installed in CI via the official action / `apt`.
- Deprecated-term drift in prose is mechanically caught at PR time with a fix suggestion — closing the gap AgDR-0200 left open.
- cspell config unchanged except its dictionary (spelling stays cspell's job); `flagWords` reserved for zero-residual bans.
- One-time authoring of the Substitution rule list; ongoing additions when a decision deprecates a term.
- McKinley innovation tokens: **0** (Vale is the established, widely-adopted standard).

## Baseline & Deviations

**Baseline:** [Vale — vale.sh documentation](https://vale.sh/docs/) + [errata-ai/vale (MIT)](https://github.com/errata-ai/vale) — **Accessed:** 2026-05-29
**Archived:** https://web.archive.org/web/20260528132338/https://vale.sh/
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Spelling | Vale ships a `Vale.Spelling` rule (Hunspell) | Disabled — cspell (AgDR-0033) owns spelling | Vale is code-blind on identifiers; cspell parses code; running both spell engines is redundant per Vale's own guidance |
| Alert level | Vale default surfaces suggestion/warning/error | `MinAlertLevel = error` | Per LWN — suggestion-level noise frustrates contributors in larger repos; only hard violations block |
| Style source | Vale promotes synced base guides (Microsoft/Google) | Start with a project Substitution style (deprecated-term rules) + optional base guide | Terminology drift is the immediate need; a full base style guide can be layered later without re-tooling |

## Artifacts

- This AgDR
- `.vale.ini` + `styles/` (project Substitution rules) + `scripts/fitness/run-vale.sh` (fitness wrapper)
- Companion: [AgDR-0033](AgDR-0033-markdownlint-cli2-and-cspell-as-docs-quality-stack.md) (markdownlint + cspell — spelling/structure), [AgDR-0200](AgDR-0200-lychee-and-codegen-with-markers-cross-file-markdown-consistency.md) (lychee + codegen — links/derived), [AgDR-0156](AgDR-0156-architectural-fitness-functions-neal-ford.md) (fitness-function umbrella — Vale is a `mechanism: linter` verification), [AgDR-0002](AgDR-0002-english-as-canonical-language.md) (English canonical)

External sources:

- [Vale — official documentation (vale.sh)](https://vale.sh/docs/)
- [Vale — styles & rule types (substitution, existence, occurrence, readability)](https://vale.sh/docs/styles)
- [errata-ai/vale — source, MIT licence](https://github.com/errata-ai/vale)
- [LWN — Vale: enforcing style guidelines for text](https://lwn.net/Articles/964075/)
- [GitLab Docs — Vale documentation tests (adoption reference)](https://docs.gitlab.com/development/documentation/testing/vale/)
