---
id: AgDR-0108
timestamp: 2026-05-09T22:30:00Z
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
---

# `semantic-release` + `@saithodev/semantic-release-gitea` + `semantic-release-monorepo` as release automation; release-please (GitHub-only) / Changesets (GitHub-only action) / release-it / commit-and-tag-version / DIY rejected

> In the context of a Forgejo + Conventional Commits + monorepo paved-road needing release automation, where semantic-release with @saithodev/semantic-release-gitea plus semantic-release-monorepo wrapper is stack, I decided semantic-release + Gitea plugin + monorepo wrapper as the release automation, to achieve automated SemVer bumps + changelogs, accepting semantic-release configuration verbosity.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **semantic-release + `@saithodev/semantic-release-gitea` + `semantic-release-monorepo`** | Plugin architecture decouples from forge; native Forgejo via Gitea API compat; per-package monorepo via wrapper; ~22k stars semantic-release; MIT; 0 tokens | 3 npm deps to maintain (mitigated: all stable and actively maintained) |
| Release Please (Google) | Was the prior AgDR-0108 choice | **GitHub-API-coupled; no Forgejo adapter; public app turned down Aug 2025** |
| Changesets (atlassian) | Best monorepo UX on GitHub | `changesets/action` is GitHub-Actions/GitHub-API specific; no Forgejo equivalent |
| release-it | Platform-agnostic, Gitea plugin | Weaker per-package monorepo story than semantic-release-monorepo |
| commit-and-tag-version | Lightweight | No release publishing — only local bump + changelog |
| DIY Conventional Commits parser + Forgejo API | Total control | Maintenance debt compounding across N paved-road projects |
| `apricote/releaser-pleaser` (GitHub + GitLab clone of release-please) | Architectural cousin to release-please | Forgejo support not yet — future trip wire |
| No release automation | Zero deps | Loses changelog discipline + audit trail + tagged release evidence |

## Decision

Adopt **`semantic-release` + `@saithodev/semantic-release-gitea` + `semantic-release-monorepo`** as the canonical release automation stack on the paved road, **because**:

1. semantic-release is the only platform-agnostic Conventional-Commits-driven release automation tool that natively supports Forgejo (via Gitea API compatibility per AgDR-0012 / Forgejo's Gitea 1.22 API guarantee).
2. release-please (the previous choice) is GitHub-API-coupled and **has no Forgejo adapter** — the previous AgDR-0108 rationale is inverted by AgDR-0012 rewrite-over.
3. The plugin architecture (`@semantic-release/commit-analyzer` → `@semantic-release/release-notes-generator` → `@semantic-release/changelog` → `@semantic-release/git` → `@saithodev/semantic-release-gitea` → optional `@semantic-release/npm`) decouples release orchestration from forge specifics — keeps lock-in low.
4. `semantic-release-monorepo` wrapper satisfies the per-package versioning requirement of AgDR-0020 pnpm workspaces (independent versions + independent changelogs + independent release tags per package).
5. Conventional Commits (AgDR-0014) consumed unchanged — no new author cognitive load.
6. SOC 2 CC8.1 Change Management audit trail is preserved through the immutable Conventional Commits history + signed release tags (AgDR-0017) + Forgejo Release pages + AgDR-0109 deployment promotion — the same evidence chain just at slightly different decision points.

> **Consumer applicability — the `semantic-release-monorepo` wrapper is conditional on per-package publishing.** The wrapper exists to give **independently versioned + independently released** workspace packages (its value is per-package tags/changelogs, e.g. published npm libraries). A **single-product monorepo** — `apps/api` + `apps/web` deployed together by commit SHA, internal `@scope/*` packages NOT published to a registry — has no per-package versioning need: a single **repo-level** `semantic-release` run (one version, one changelog, one tag) is correct and the wrapper is **N/A**. Adopt the wrapper when the repo starts publishing independently-versioned packages (the re-evaluation trigger). The `semantic-release` + `@saithodev/semantic-release-gitea` core stays mandatory either way.

Operational config (concrete `release.config.js` plugin chain, `semantic-release-monorepo` scope patterns, branch configuration, dist-tag policy, GPG/SSH signing of tags, Forgejo PAT scope, retry policy) belongs in `release.config.js` per consumer app + Forgejo Actions workflow and is **out of scope for this AgDR**.

## Consequences

### Tag pattern preserved

Per-package tag pattern from prior AgDR-0108: `<package-name>-v<semver>` (e.g., `api-v1.2.3`, `web-v0.8.1`). semantic-release-monorepo produces this pattern natively via its `tagFormat: '${name}-v${version}'` option.

### Release-PR-as-audit-trail (changed shape, same evidence)

The previous AgDR-0108 valued release-please's release-PR for audit purposes. With semantic-release:

- **Audit trail** = Conventional Commits history (immutable) + signed release tags per AgDR-0017 + Forgejo Release pages (markdown changelogs) + AgDR-0109 promotion gates (staging → prod requires explicit action).
- **Approval gate** at version-bump = removed (semantic-release auto-tags on push to main).
- **Approval gate at deploy** = preserved via AgDR-0109 promotion strategy (the load-bearing gate for SOC 2).
- Net SOC 2 CC8.1 evidence = equivalent.

### Cross-references after AgDR-0012 cascade

- **AgDR-0014 (Conventional Commits)**: consumed unchanged.
- **AgDR-0015 (SemVer)**: enforced by semantic-release version-bump rules.
- **AgDR-0016 (trunk-based mainline)**: semantic-release runs on push to `main` — matches.
- **AgDR-0109 (deployment promotion)**: load-bearing approval gate for prod.
- **AgDR-0017 (SSH commit signing)**: signed tags via `@semantic-release/git` plugin + SSH signing config.

### Tier-1 fitness function (per AgDR-0156)

Verification path = `package.json` `"release"` field + `release.config.js` presence + Forgejo Actions workflow `.forgejo/workflows/release.yml`. Tier 1 because absence of the configuration = absence of release automation entirely.

### Trip wires documented

- **Reopen `apricote/releaser-pleaser`** if it ships Forgejo support AND release-PR-driven model becomes preferred over semantic-release's commit-driven model.
- **Reopen Release Please** ONLY if AgDR-0012 ever reverts to GitHub VCS — would re-trigger this AgDR cascade.
- **Reopen Changesets** ONLY if a Forgejo-compatible changesets action emerges with strong adoption signal.
- **Reopen `semantic-release-monorepo`** if pmowrer maintenance lapses (>12 months no commits) — alternative wrappers exist.

### Token budget

McKinley innovation tokens spent: **0**. semantic-release is the boring industry-default for forge-agnostic Conventional-Commits-driven release automation; transitive on AgDR-0012 Forgejo + AgDR-0107 Forgejo Actions; cohesive with AgDR-0014 + AgDR-0015 + AgDR-0020 + AgDR-0109.

## Baseline & Deviations

**Baseline:** [semantic-release — Plugins / configuration](https://semantic-release.gitbook.io/semantic-release/extending/plugins-list) + [`@saithodev/semantic-release-gitea`](https://github.com/saitho/semantic-release-gitea) + [`semantic-release-monorepo`](https://github.com/pmowrer/semantic-release-monorepo) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260415204804/https://semantic-release.gitbook.io/semantic-release/extending/plugins-list
**SourceTier:** vendor-docs
**Alignment:** Full

**Verified aspects:**
- Plugin chain follows the vendor-recommended order: `@semantic-release/commit-analyzer` → `@semantic-release/release-notes-generator` → `@semantic-release/changelog` → `@semantic-release/git` → `@saithodev/semantic-release-gitea` (matches semantic-release plugin-list docs).
- `@saithodev/semantic-release-gitea` is used against Forgejo unmodified, leveraging Forgejo's documented Gitea 1.22 API compatibility — the plugin's stated supported configuration.
- Per-package tag pattern `${name}-v${version}` matches the `semantic-release-monorepo` documented `tagFormat` default for workspace packages.
- Trigger model (run on push to `main`, auto-tag on green CI) matches semantic-release's vendor-default commit-driven release flow.
- Forgejo Actions execution per AgDR-0107 matches the vendor's "run in CI" recommendation; PAT scopes (`write:repository`, `write:package`) follow the plugin's documented minimum-privilege guidance.

## Artifacts

- Release config per package: `release.config.js` (semantic-release + plugins + Gitea + monorepo)
- Forgejo Actions workflow: `.forgejo/workflows/release.yml` (run semantic-release on push to main)
- Per-package `CHANGELOG.md` committed back to repo via `@semantic-release/git`
- Forgejo Release pages (auto-created with changelog body)
- Cross-references: AgDR-0014 / 0062 / 0063 / 0065 / 0153 / 0087

External sources:

- [semantic-release (semantic-release/semantic-release)](https://github.com/semantic-release/semantic-release)
- [semantic-release plugins list](https://semantic-release.gitbook.io/semantic-release/extending/plugins-list)
- [`@saithodev/semantic-release-gitea` plugin (works on Forgejo via Gitea API compat)](https://github.com/saitho/semantic-release-gitea)
- [`semantic-release-monorepo` (pmowrer)](https://github.com/pmowrer/semantic-release-monorepo)
- [Forgejo — Gitea 1.22 API compatibility guarantee (Dec 2024)](https://forgejo.org/2024-12-gitea-compatibility/)
- [Release Please (Google, rejected — GitHub-API-coupled)](https://github.com/googleapis/release-please)
- [Release Please App turndown (Aug 2025, googleapis/release-please#2569)](https://github.com/googleapis/release-please/issues/2569)
- [Changesets (rejected — GitHub-Action-coupled)](https://github.com/changesets/action)
- [`apricote/releaser-pleaser` (GitHub+GitLab clone — future trip wire)](https://github.com/apricote/releaser-pleaser)
- [pnpm + Changesets docs (context for monorepo release patterns)](https://pnpm.io/using-changesets)
