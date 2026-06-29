---
id: AgDR-0014
timestamp: 2026-05-06T23:00:00Z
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
    config: templates/tests/commitlint.config.js
    sha256: 60a75ea02e82128c2a08b2bdc1f09abeee12c4b0e51f2d4d6258275653b87476
  - subject: code
    mechanism: script
    invocation: automated
    script: scripts/fitness/run-conventional-commits-adoption.sh
---

# Adopt Conventional Commits v1.0.0 as the commit message format

> In the context of a paved-road already running commitlint + config-conventional via commit-msg hook where Conventional Commits v1.0.0 is the universal commit-message incumbent, I decided Conventional Commits v1.0.0 as-is with canonical type enum, to achieve ecosystem compatibility and changelog automation, accepting no customization headroom.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Conventional Commits v1.0.0** | Universal incumbent; dovetails with SemVer; enables auto-changelog; AI tooling default; OLS continuity | None for our context |
| gitmoji | Visual, fun | Informal, no SemVer integration, niche |
| Custom format | Full control | Reinvents the spec; loses tooling ecosystem |
| No convention (freeform) | Zero overhead | Loses changelog automation; hard to scan history |

## Decision

Chosen: **Conventional Commits v1.0.0**, because (1) Choose Boring Technology framework — universal incumbent ~10M+ weekly downloads of `commitlint`+`@commitlint/config-conventional`; (2) Glyph 2024 within-Node-ecosystem boring; (3) AI tooling default (Claude/v0/ChatGPT output Conventional Commits format by default); (4) foundational for SemVer auto-bump ([AgDR-0015](AgDR-0015-semver-adoption.md)) and release automation ([AgDR-0108](AgDR-0108-semantic-release-with-gitea-plugin-and-monorepo-wrapper.md)); (5) OLS continuity (already enforced); (6) zero McKinley innovation token spent.

## Consequences

- All paved-road repos adopt Conventional Commits v1.0.0 as-is — link to spec is the source of truth, this AgDR does not redefine the format
- Type enum: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert` (already in [AgDR-0013](AgDR-0013-husky-lint-staged-as-git-hooks-stack.md) commitlint config)
- `BREAKING CHANGE:` footer triggers SemVer major bump post-1.0 / minor bump pre-1.0 (see [AgDR-0015](AgDR-0015-semver-adoption.md))
- Scope is project-specific (defined per-repo in commitlint config); paved-road template suggests `auth`, `billing`, `i18n`, `audit`, `realtime` as starting points
- Bot allowlist (Renovate, Dependabot) already configured in [AgDR-0013](AgDR-0013-husky-lint-staged-as-git-hooks-stack.md)
- Re-evaluation trigger: Conventional Commits spec breaks compatibility (no realistic risk in 2026)

## Baseline & Deviations

**Baseline:** [Conventional Commits v1.0.0 specification](https://www.conventionalcommits.org/en/v1.0.0/) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260515095009/https://www.conventionalcommits.org/en/v1.0.0/
**SourceTier:** standards-body
**Alignment:** Full

**Verified aspects:**
- **Required types (Rules 2-3):** We require `feat` for new features and `fix` for bug fixes, matching the spec's only two mandatory types.
- **Extended type enum (Rule 14):** Our additional types `docs, style, refactor, perf, test, build, ci, chore, revert` are explicitly permitted by Rule 14 ("Types other than `feat` and `fix` MAY be used") and align with the Angular convention referenced by the spec and shipped by `@commitlint/config-conventional`.
- **Optional scope (Rules 1, 4):** We treat scope as optional and use the `type(scope):` parenthesized noun form; our suggested scopes (`auth, billing, i18n, audit, realtime`) are project-specific guidance, not a spec-level constraint.
- **Commit header structure (Rules 1, 5):** Enforced shape is `type(scope)?!?: description` with the required terminal colon-and-space before the description.
- **Breaking change indicators (Rules 11-13, 16):** Both spec-sanctioned mechanisms are accepted — `!` before the colon in the header and/or a `BREAKING CHANGE:` (or synonym `BREAKING-CHANGE:`) footer — and either one triggers a SemVer major bump post-1.0.
- **Body and footer grammar (Rules 6-10):** Body separated by one blank line, free-form paragraphs; footers use `token: value` or `token #value` with `-` replacing whitespace in tokens (exception: `BREAKING CHANGE`).
- **Case sensitivity (Rule 15):** Type tokens are treated case-insensitively except for the uppercase `BREAKING CHANGE` token, per spec.
- **Tooling fidelity:** Enforcement via `@commitlint/config-conventional`, the reference implementation aligned with CC v1.0.0; the bot allowlist (Renovate, Dependabot) governs *who* may bypass enforcement and is orthogonal to the spec grammar.

## Artifacts

- This AgDR
- Conventional Commits v1.0.0 spec: <https://www.conventionalcommits.org/en/v1.0.0/>
- @commitlint/config-conventional: <https://github.com/conventional-changelog/commitlint/tree/master/%40commitlint/config-conventional>
- npm trends `@commitlint/config-conventional`: <https://npmtrends.com/@commitlint/config-conventional>
- Choose Boring Technology (McKinley 2015): <https://mcfunley.com/choose-boring-technology>
- Glyph 2024 — Against Innovation Tokens: <https://blog.glyph.im/2024/07/against-innovation-tokens.html>
- Related: [AgDR-0013](AgDR-0013-husky-lint-staged-as-git-hooks-stack.md) (commitlint binary setup + bot allowlist), [AgDR-0015](AgDR-0015-semver-adoption.md) (SemVer integration), [AgDR-0108](AgDR-0108-semantic-release-with-gitea-plugin-and-monorepo-wrapper.md) (release automation consumes this)
