---
id: AgDR-0033
timestamp: 2026-05-09T19:30:00Z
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
    config: templates/monorepo-base/package.json
    sha256: a47bdc52ef74f63f1939a81cc7f21b9adbdff382c1af50446e767c40f6714988
  - subject: code
    mechanism: script
    invocation: automated
    script: scripts/fitness/run-markdownlint-cli2-and-cspell-as-docs-quality-stack.sh
---

# `markdownlint-cli2` (DavidAnson, MIT) + `cspell` (streetsidesoftware, MIT) as the docs quality stack — strict glossary enforcement chosen over `typos` for B2B SaaS jargon consistency

> In the context of a paved-road with markdown documentation needing quality checks, where markdownlint-cli2 handles markdown rules and cspell handles spell checking, I decided markdownlint-cli2 + cspell as the docs quality stack, to achieve mechanical markdown + spell enforcement, accepting cspell's custom-dictionary maintenance.

## Options Considered

### Markdown lint scope

| Option | Pros | Cons |
|--------|------|------|
| **`markdownlint-cli2`** (DavidAnson, MIT) | Faster than cli v1; glob-aware; per-directory configs; fix mode; dedicated GH Action; sensible MD001-MD059 default ruleset; 0 tokens | None for our context |
| `markdownlint-cli` v1 (same author) | Still works | Author explicitly steers new users to cli2 |
| `remark-lint` (unifiedjs) | Plugin-based; MDX-friendly | Heavier config burden; only justified for MDX or existing remark transforms |
| `mdl` (Ruby) | Mature | Ruby stack mismatch |

### Spell + glossary scope

| Option | Pros | Cons |
|--------|------|------|
| **`cspell`** (streetsidesoftware, MIT) | Dictionary-based; code-aware (CamelCase / snake_case); per-language overrides; `// cspell:ignore` inline directives; **enforces project glossary** | `project-words.txt` curation cost upfront |
| `typos` (crate-ci, Rust) | Near-zero config; Rust-fast; correction-list | **Cannot enforce a project glossary** — only known-typo detection |
| `codespell` (Python) | Correction-list approach | Python stack mismatch; superseded by typos in this lane |

### "Do nothing" baseline

| Option | Pros | Cons |
|--------|------|------|
| Rely on PR review for docs quality | Zero infra | Clash AgDR-0002 English consistency + AgDR-0156 verifier coverage; drift cost compounds at ~150 AgDR scale |

## Decision

Adopt **`markdownlint-cli2` + `cspell`** as the docs-quality stack, **because**:

1. `markdownlint-cli2` is uncontested in the TS paved road context (the v1 author himself steers users to cli2; remark-lint is MDX-only justified).
2. `cspell` over `typos` is the real choice and falls on cspell for the glossary-enforcement reason: the paved road ships ~150 AgDRs with deep technical jargon (Turborepo / AgDR / OVHcloud Secret Manager / Caddy / WAL-G / Loki / Tempo / SeaweedFS / GlitchTip / Valkey / BullMQ / etc.) where consistent capitalization and spelling is a leadership-visible quality signal that typos' correction-list approach cannot enforce.
3. Both tools are MIT, free-self-host, and run inside the existing GH Actions lint workflow — cohesive with the AgDR-0028 config-linting pattern.

Operational configuration (`.markdownlint-cli2.jsonc` rule tuning, `cspell.json` language packs, `project-words.txt` seed, ignore patterns for generated files) belongs in repo-root config files and is **out of scope for this AgDR**.

## Consequences

### Tier-2 fitness function (per AgDR-0156)

Both tools run in the Forgejo Actions lint workflow alongside ESLint, jscpd (AgDR-0029), dependency-cruiser (AgDR-0023), size-limit (AgDR-0030), knip (AgDR-0032), squawk + sqlfluff (AgDR-0034), and the config-linting trio (AgDR-0028). Findings fail the lint job; PR is blocked until docs are fixed or `cspell:ignore` directive + glossary entry approved via PR review (per AgDR-0155).

### Verifier-to-AgDR coverage (per AgDR-0156 mapping)

| Prior AgDR | How AgDR-0033 verifies it |
|---|---|
| AgDR-0002 (English canonical language) | `cspell` (English dictionary + glossary) |
| AgDR-0144 (Diataxis docs framework) | `markdownlint-cli2` (Markdown structure consistency) |
| AgDR-0145 (Starlight external docs) | both tools on Starlight Markdown sources |
| AgDR-0147 (C4 docs in Markdown + Mermaid) | both tools |
| AgDR-0154 (clean-code consistency) | both tools |

### cspell vs typos — documented for future re-debate

This AgDR explicitly documents the cspell-vs-typos call so the question is not silently re-debated. The decisive factor is **glossary enforcement** for a ~150-AgDR paved road with heavy domain jargon. If glossary curation becomes a daily DX blocker, the trip-wire to swap cspell → typos is documented.

### Trip wires documented

- **Reopen typos as a swap** if `cspell project-words.txt` curation cost becomes a daily DX blocker.
- **Reopen remark-lint** if MDX is later adopted for product docs (currently not — AgDR-0145 Starlight uses plain MD).
- **Reopen markdownlint-cli2 ruleset selection** if defaults cause friction (defaults preferred over bespoke per AgDR philosophy).
- **Reopen if MD authoring shifts away from human/AI markdown** (e.g., generated docs that bypass these tools).

### Token budget

McKinley innovation tokens spent: **0**. Both MIT npm devDeps inside the existing Forgejo Actions lint workflow + already-committed Node stack; cohesive with AgDR-0028 config-linting pattern.

## Baseline & Deviations

**Baseline:** [`markdownlint-cli2` README (DavidAnson)](https://github.com/DavidAnson/markdownlint-cli2) + [`cspell` documentation (cspell.org)](https://cspell.org/) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260430130124/https://github.com/DavidAnson/markdownlint-cli2
**SourceTier:** community-repo
**Alignment:** Full

**Verified aspects:**
- **Default MD001–MD059 ruleset:** markdownlint-cli2 docs document the default rule set as the recommended starting point — adopted unchanged per AgDR-philosophy "defaults preferred over bespoke".
- **Config file location:** docs prescribe `.markdownlint-cli2.jsonc` at repo root with optional per-directory configs — used as documented.
- **Official GitHub Action:** `markdownlint-cli2-action` is the docs-recommended CI integration — adopted verbatim.
- **cspell glossary via `project-words.txt`:** cspell docs document the `dictionaryDefinitions` / `words` mechanism for custom glossaries — used as the canonical path for paved-road jargon enforcement.
- **cspell language packs:** cspell docs recommend `@cspell/dict-*` packs for code-aware spell-check (TS, NestJS, etc.) — selected as documented.
- **`cspell-action` CI integration:** official GitHub Action documented for CI — adopted verbatim.
- **Inline ignore directives:** cspell docs document `// cspell:ignore` for narrow scoped overrides — used as documented over per-file blanket disables.

## Artifacts

- markdownlint-cli2 config: `.markdownlint-cli2.jsonc` at repo root
- cspell config: `cspell.json` (or `.cspell.json`) at repo root
- Project glossary seed: `project-words.txt` referenced from cspell config
- CI workflow: `.forgejo/workflows/lint.yml` (extends with markdownlint-cli2-action + cspell-action steps)

External sources:

- [`markdownlint-cli2` GitHub (DavidAnson)](https://github.com/DavidAnson/markdownlint-cli2)
- [`markdownlint-cli2` on npm](https://www.npmjs.com/package/markdownlint-cli2)
- [`markdownlint-cli2-action` GitHub Action](https://github.com/DavidAnson/markdownlint-cli2-action)
- [`cspell` homepage (cspell.org)](https://cspell.org/)
- [`cspell` GitHub (streetsidesoftware)](https://github.com/streetsidesoftware/cspell)
- [`cspell-action` GitHub Action](https://github.com/streetsidesoftware/cspell-action)
- [`typos` GitHub (crate-ci, rejected as primary)](https://github.com/crate-ci/typos)
- [`remark-lint` — Comparison to markdownlint (rejected — MDX-only justified)](https://github.com/remarkjs/remark-lint/blob/main/doc/comparison-to-markdownlint.md)
