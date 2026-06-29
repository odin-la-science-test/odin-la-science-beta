---
id: AgDR-0015
timestamp: 2026-05-06T23:05:00Z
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
  - subject: process
    mechanism: runbook
    invocation: manual
    runbook: fragments/runbooks/semver-adoption.md
---

# Adopt SemVer 2.0.0 as the versioning convention

> In the context of a paved-road already running Conventional Commits with downstream release automation, where SemVer 2.0.0 is universal across npm/Cargo/Go/Maven, I decided SemVer 2.0.0 with pre-1.0/post-1.0 rules and a '1.0.0 when B2B API stabilizes' trigger, to achieve toolchain compatibility, accepting explicit 1.0.0 cut timing.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **SemVer 2.0.0** | Universal standard; aligns with Conventional Commits; enables auto-bump tooling; familiar to all developers | Strict semantics can feel constraining for marketing (e.g., "v2.0.0" as a marketing event vs technical breaking change) |
| CalVer (Calendar Versioning, e.g., `2026.05.0`) | Reflects deploy date; used by Sentry, Pipenv, Ubuntu | Loses "is this a breaking change?" semantics; doesn't compose with Conventional Commits ecosystem |
| Custom (e.g., Spring `7.0.0-RC1`) | Full control | Reinvents semantics; non-standard; tooling friction |

## Decision

Chosen: **SemVer 2.0.0**, because (1) Conventional Commits spec ([AgDR-0014](AgDR-0014-conventional-commits-adoption.md)) explicitly "dovetails with SemVer" — adopting both together is the consistent boring choice; (2) universal adoption across npm/Cargo/Go/Maven; (3) AI tooling assumes SemVer for version-bump logic; (4) `conventional-recommended-bump` produces SemVer bumps from Conventional Commits; (5) zero McKinley innovation token spent (universal standard).

## Consequences

- All paved-road projects use SemVer 2.0.0 as-is — link to spec is the source of truth
- **Pre-1.0 bump rules** (`0.x.y`):
 - `feat:` → minor bump (`0.x.0` → `0.(x+1).0`)
 - `fix:` → patch bump
 - `BREAKING CHANGE:` → **minor** bump (SemVer §4 explicitly allows breaking changes in any 0.x release)
- **Post-1.0 bump rules**:
 - `feat:` → minor bump
 - `fix:` → patch bump
 - `BREAKING CHANGE:` → major bump
- **Cut 1.0.0 when** the public API/contract for paying B2B customers stabilizes — not before
- Other Conventional Commits types (`docs`, `style`, `refactor`, `test`, `build`, `ci`, `chore`) → no version bump (release script skips when no `feat`/`fix`/`BREAKING CHANGE` since last tag)
- Pre-release identifiers (`-alpha.1`, `-beta.2`, `-rc.1`) used for release candidates per SemVer §9
- Build metadata (`+build.123`) NOT used by default (precedence-irrelevant per SemVer §10)
- Re-evaluation trigger: marketing decision to adopt CalVer for product visibility (would require migration AgDR)

### Monorepo versioning policy (per AgDR-0020 / AgDR-0021)

In a monorepo, SemVer applies **per-package**, NOT per-repo (semver.org spec defines versions for "a versioned package", does not address monorepos). Decision for the paved road:

- **Each `apps/*` and `packages/*` is versioned independently** under `package.json#version`
- **Internal packages** (`packages/shared`, `packages/config`, etc.) consumed only via pnpm `workspace:*` protocol and NOT published externally → SemVer is moot for dependency resolution (pnpm pins to the in-repo source) but version + CHANGELOG still maintained for audit / human readability
- **Applications** (`apps/api`, `apps/web`) versioned independently per release cadence — no forced linking
- **Lockstep releases** — a single repo-level `semantic-release` run (one version, one changelog, one tag) per [AgDR-0108](AgDR-0108-semantic-release-with-gitea-plugin-and-monorepo-wrapper.md) — used when two packages MUST be released together (e.g., `packages/api-types` must bump together with `apps/api` API contract change); the `semantic-release-monorepo` wrapper is adopted only once packages are versioned independently — defer until that need surfaces
- **Tag format**: `${packageName}-v${version}` (e.g., `api-v1.2.3`, `shared-v0.4.1`) per the `semantic-release-monorepo` `tagFormat: '${name}-v${version}'` option (AgDR-0108) — not unified `v${version}`

## Baseline & Deviations

**Baseline:** [SemVer 2.0.0 specification](https://semver.org/spec/v2.0.0.html) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260514132201/https://semver.org/spec/v2.0.0.html
**SourceTier:** vendor-docs
**Alignment:** Full

**Verified aspects:**
- **Version core (§2):** `MAJOR.MINOR.PATCH` numeric triple is the canonical project version stored in each `package.json#version`.
- **Pre-1.0 semantics (§4):** Initial development versions `0.y.z` allow breaking changes within any increment; our rule "BREAKING CHANGE → minor bump pre-1.0" matches the spec's permissive 0.x behaviour.
- **Post-1.0 bumps (§§6-8):** `BREAKING CHANGE` → MAJOR, `feat:` → MINOR, `fix:` → PATCH match the spec verbatim once the project is at 1.0.0+.
- **1.0.0 cutover (§5):** We cut 1.0.0 only when the public API/contract stabilizes for paying B2B customers, exactly as the spec defines "the public API SHOULD be considered stable".
- **Pre-release identifiers (§9):** We use `-alpha.N`, `-beta.N`, `-rc.N` per the spec's dot-separated identifiers with lower precedence than the associated normal version.
- **Build metadata (§10):** Not used by default on the paved road; the spec marks it precedence-irrelevant which matches our choice not to rely on it.
- **Conventional Commits dovetail:** Our integration with `conventional-recommended-bump` and the Conventional Commits spec (AgDR-0014) reflects the spec's explicit "dovetails with SemVer" statement from CC §summary.
- **Monorepo scope per-package:** SemVer defines versions for "a versioned package"; our per-package versioning + per-package tag format (`packageName-vX.Y.Z`) preserves that scope rather than inventing an aggregate repo version.

## Artifacts

- This AgDR
- SemVer 2.0.0 spec: <https://semver.org/spec/v2.0.0.html>
- Conventional Commits ↔ SemVer: <https://www.conventionalcommits.org/en/v1.0.0/#summary>
- conventional-recommended-bump: <https://github.com/conventional-changelog/conventional-changelog/tree/master/packages/conventional-recommended-bump>
- CalVer (rejected alternative): <https://calver.org>
- Choose Boring Technology (McKinley 2015): <https://mcfunley.com/choose-boring-technology>
- Related: [AgDR-0014](AgDR-0014-conventional-commits-adoption.md) (Conventional Commits dovetails with SemVer), [AgDR-0108](AgDR-0108-semantic-release-with-gitea-plugin-and-monorepo-wrapper.md) (release automation produces SemVer bumps)
