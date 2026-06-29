---
id: AgDR-0026
timestamp: 2026-05-05T15:05:00Z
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
    config: templates/monorepo-base/.prettierrc
    sha256: 5df795caedfb7e19368763f8d80f0d35075176f7abc73fae78db3c035dbecef3
  - subject: code
    mechanism: script
    invocation: automated
    script: scripts/fitness/run-prettier-as-the-formatter.sh
---

# Prettier as the formatter

> In the context of a paved-road on ESLint v9 where OLS runs Prettier via eslint-config-prettier, I decided to use Prettier as the formatter, to achieve dominant JS-ecosystem formatting incumbent and zero-config alignment, accepting Prettier's deliberate non-configurability.

## Context

- ESLint is fixed by [AgDR-0025](AgDR-0025-eslint-as-the-linter.md); the formatter must coexist with ESLint without rule conflicts.
- OLS already runs Prettier with `eslint-config-prettier` to disable the ESLint formatting rules that would conflict.
- Prettier remains the de-facto JS/TS formatter in 2026 with ~12M+ weekly downloads and broad multi-format support (JS, TS, JSX, TSX, CSS, SCSS, Less, HTML, JSON, JSONC, YAML, GraphQL, Markdown, MDX).
- Faster Rust-based formatters exist but each has trade-offs: Biome formatter lacks GraphQL formatting, has known import-sorting regressions (`mangles imports`), and is JSON-config-only; dprint requires per-format plugins; Oxfmt is still beta as of May 2026.
- A solo-developer paved road has no measurable formatter speed problem to solve: Prettier formats a typical SaaS repo in a couple of seconds, well below the threshold where switching tools would matter.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Prettier + `eslint-config-prettier`** | De-facto standard (~12M weekly DL); broad format coverage (JS/TS/CSS/MD/JSON/YAML/GraphQL/HTML); minimal config / opinions; OLS continuity; clean separation from ESLint via `eslint-config-prettier` | Slower than Rust formatters (12s/10k files vs 0.3s for Biome) — irrelevant at our scale |
| Biome formatter only | 40× faster than Prettier; single binary if Biome were also the linter | Loses GraphQL formatting; documented import-sorting regressions; JSON-only config; pairing it with ESLint (kept per AgDR-0025) creates a two-tool formatter/linter split with conflict-resolution overhead |
| dprint | Fast Rust core; flexible plugin model | Plugins per file type — more setup for the same coverage Prettier gives out of the box; smaller community |
| Oxfmt (beta) | Same toolchain as Oxlint; ~3× Biome formatter | Still beta in May 2026; not production-ready per official guidance |
| No formatter (rely on ESLint formatting rules + EditorConfig) | One less tool | Reintroduces the formatting-rule conflicts that `eslint-config-prettier` was created to eliminate; manual style enforcement is a known time sink |

## Decision

Chosen: **Prettier + `eslint-config-prettier`**, because (1) **broad format coverage at zero config**: JS, TS, JSX, TSX, CSS, MD, JSON, YAML, GraphQL, HTML are all handled by a single tool with no per-format plugins, which matches the file diversity of a real SaaS repo (app code + content + config + docs); (2) **clean separation of concerns**: ESLint enforces correctness rules, Prettier enforces style — `eslint-config-prettier` removes any overlap so neither tool fights the other on save; (3) **the speed gap is meaningless at our scale**: Prettier formatting a typical SaaS repo finishes in seconds, and switching to a Rust formatter would save fractions of a second per format pass; (4) **OLS continuity**: the reference project already runs this exact pairing, so we validate a working setup; (5) **opinion-free baseline**: Prettier's deliberately tiny option surface means the team never re-debates style choices — a real productivity gain for a paved road that wants to remove decision noise from every new project.

## Consequences

- All paved-road projects use Prettier as the canonical formatter for JS/TS/JSX/TSX/CSS/MD/JSON/YAML/GraphQL/HTML.
- Configuration via `.prettierrc.json` (or `prettier` field in `package.json` for tiny projects) — kept minimal, only deviations from defaults are documented inline.
- `eslint-config-prettier` is appended last in the ESLint flat config to disable style rules that would conflict with Prettier — wired into [AgDR-0025](AgDR-0025-eslint-as-the-linter.md)'s canonical plugin set.
- npm scripts: `pnpm format` runs Prettier with `--write` over the project; `pnpm format:check` runs `--check` for CI verification (no auto-write).
- VS Code default formatter is set to Prettier (`editor.defaultFormatter: "esbenp.prettier-vscode"`) and `editor.formatOnSave: true` is the recommended workspace setting; ESLint's `source.fixAll.eslint` runs after Prettier on save without conflict thanks to `eslint-config-prettier`.
- A `.prettierignore` file mirrors `.gitignore` plus build outputs; vendored / generated files are excluded.
- If a future paved-road project hits a real formatter speed problem (very large monorepo, CI cost), the migration path to Biome formatter or Oxfmt (when stable) is non-destructive — supersede via AgDR scoped to that project.

## Baseline & Deviations

**Baseline:** [Prettier documentation (prettier.io)](https://prettier.io/docs/en/install) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20250126103536/https://prettier.io/docs/en/install
**SourceTier:** vendor-docs
**Alignment:** Full

**Verified aspects:**
- **Configuration file:** `.prettierrc.json` (or `prettier` field in `package.json`) per prettier.io "Configuration File" reference; kept minimal so only documented deviations from defaults appear.
- **ESLint integration:** `eslint-config-prettier` appended last in the ESLint flat config per prettier.io "Integrating with Linters" guide (disables conflicting style rules).
- **Ignore file:** `.prettierignore` mirrors `.gitignore` plus build outputs per prettier.io "Ignoring Code" reference.
- **CLI usage:** `prettier --write` for fixing, `prettier --check` for CI verification per prettier.io CLI docs.
- **Editor integration:** `esbenp.prettier-vscode` as default formatter with `editor.formatOnSave: true`, per prettier.io editor integration page.

## Artifacts

- This AgDR
- Prettier official site: <https://prettier.io>
- `eslint-config-prettier`: <https://github.com/prettier/eslint-config-prettier>
- OLS reference: OLS (`eslint-config-prettier` line 225)
- Future migration paths (deferred until justified):
 - Biome formatter: <https://biomejs.dev/formatter/>
 - dprint: <https://dprint.dev>
 - Oxfmt: <https://oxc.rs/docs/guide/usage/formatter.html>
