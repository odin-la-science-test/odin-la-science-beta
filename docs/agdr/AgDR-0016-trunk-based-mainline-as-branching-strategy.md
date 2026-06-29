---
id: AgDR-0016
timestamp: 2026-05-09T22:45:00Z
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
user_validated_date: 2026-05-09
user_validated_by: Gabriel
operational_surface: false
verifications:
  - subject: process
    mechanism: runbook
    invocation: manual
    runbook: fragments/runbooks/trunk-based-mainline-as-branching-strategy.md
---

# Trunk-based mainline with feature-branch PRs (GitHub Flow pattern) as branching strategy

> In the context of a small paved-road team with mandatory PR review, I decided trunk-based mainline with feature-branch PRs, to achieve continuous integration discipline and minimal merge conflicts, accepting no long-lived release branches.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Trunk-based mainline with GitHub Flow PR pattern** (`feature/*` → `main`) | Industry incumbent (GitHub, Vercel, Linear, Stripe); simple; auto-deploy compatible; no env divergence; documented best practice; **platform-agnostic** (pattern works on Forgejo identically) | Requires deployment promotion strategy as separate concern (AgDR-0109) |
| Env-branch pattern (`feature/*` → `staging` → `main`) | Explicit pre-prod gate via branch | Considered **anti-pattern** by Atlassian, GitLab, CD community (Dave Farley, Jez Humble); causes staging↔main divergence; cherry-pick hell on promote |
| GitFlow (Driessen 2010) | Verbose, well-known | Over-engineered B2B SaaS; develop/release/hotfix branches; widely deprecated since 2020 |
| Trunk-Based Development (no PRs, direct commit + feature flags) | Fastest velocity; CI-required | Requires mature feature flags + aggressive testing; risky B2B SaaS without flag infrastructure |
| Microsoft Release Flow | Sprint-based | Enterprise-scale, overkill B2B SaaS |
| OneFlow (Adam Ruka) | main + topic branches, no develop | Niche, smaller community than GitHub Flow pattern |

## Decision

Chosen: **trunk-based mainline with the GitHub Flow PR pattern**, because (1) Choose Boring Technology framework — used by GitHub itself + Vercel + Linear + Stripe + Shopify (verified industry incumbent); (2) the pattern is **platform-agnostic** — its name preserves the published-pattern recognition (Scott Chacon 2011, githubflow.github.io) but its workflow runs identically on Forgejo per AgDR-0012; (3) compatible with our auto-deploy CI/CD pattern via [AgDR-0107](AgDR-0107-forgejo-actions-self-hosted-runners-as-cicd-platform.md); (4) avoids environment-branch anti-pattern documented by Atlassian, GitLab, and CD community (Dave Farley, Jez Humble); (5) deployment promotion (staging/prod environments) is properly separated as a deployment concern in [AgDR-0109](AgDR-0109-deployment-promotion-strategy.md) — branch ≠ environment; (6) OLS env-branch pattern explicitly rejected as anti-pattern despite OLS continuity (mitigated by documented migration path); (7) zero McKinley innovation token spent.

## Consequences

- All paved-road repos use **trunk-based mainline**: single long-lived `main` branch + short-lived feature branches + PR-based review + merge to main + deploy from main
- **Branch naming convention** mirrors Conventional Commits type enum:
 - `feat/<short-description>` — new features (`feat:` commits)
 - `fix/<short-description>` — bug fixes (`fix:` commits)
 - `chore/<short-description>` — maintenance (`chore:` commits)
 - `docs/<short-description>` — documentation (`docs:` commits)
 - `refactor/<short-description>` — refactoring (`refactor:` commits)
 - `perf/<short-description>` — performance (`perf:` commits)
 - `ci/<short-description>` — CI/build (`ci:`/`build:` commits)
- **Direct commits to `main` forbidden** (Forgejo branch protection per [AgDR-0017](AgDR-0017-ssh-commit-signing-as-canonical.md) + [AgDR-0013](AgDR-0013-husky-lint-staged-as-git-hooks-stack.md))
- **PR titles** must follow Conventional Commits format (validated by `validate-pr-title.yml` Forgejo Actions workflow)
- **Squash-merge** PRs into `main` (single Conventional Commit per merge → cleaner changelog for [AgDR-0108](AgDR-0108-semantic-release-with-gitea-plugin-and-monorepo-wrapper.md))
- **No staging branch** — staging environment is a deployment target ([AgDR-0109](AgDR-0109-deployment-promotion-strategy.md)), not a Git branch
- **OLS migration**: existing OLS repos using `staging`+`main` env-branch pattern to migrate to trunk-based mainline; staging environment deploys from `main` post-merge with smoke tests gate before prod promotion
- Re-evaluation triggers:
 - Adoption of feature flags (separate AgDR) → may shift to pure Trunk-Based Development (no PRs, direct commit + flags)
 - Multi-region deploy with sprint cadence → may shift to Release Flow
 - Single-tenant on-prem deployments per customer → may shift to release-branch pattern

## Baseline & Deviations

**Baseline:** [GitHub Flow (Scott Chacon 2011)](https://githubflow.github.io) + [GitHub Docs — GitHub Flow](https://docs.github.com/en/get-started/using-github/github-flow) + [Martin Fowler — Branching Patterns](https://martinfowler.com/articles/branching-patterns.html) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260416214750/https://githubflow.github.io/
**SourceTier:** personal-blog
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Hosting platform | GitHub Flow pattern doc and GitHub Docs describe the workflow on GitHub | Same workflow run identically on self-hosted Forgejo per AgDR-0012 | The pattern is platform-agnostic; only the published name reflects its origin. Workflow + branch protection + PR review + CI gates all map 1:1 to Forgejo |
| Branch name convention | GitHub Flow leaves branch names "descriptive" without prescribed prefixes | Mandatory `feature/`, `fix/`, `chore/`, `docs/`, `refactor/`, `perf/`, `ci/` prefixes mirroring Conventional Commits type enum | Aligns branch namespace with AgDR-0014 commit types + AgDR-0108 release automation; mechanical extraction of release notes per type |
| Merge mode | GitHub Flow is merge-mode-agnostic | Mandatory squash-merge into `main` | Single Conventional Commit per merge → cleaner changelog for semantic-release (AgDR-0108) |
| Environment branches | GitHub Flow has no environment branches by design; some teams add `staging`/`production` | Explicit prohibition; staging + prod are deployment targets in AgDR-0109, never Git branches | Atlassian + GitLab + Dave Farley + Jez Humble all classify environment branches as anti-pattern (staging↔main divergence, cherry-pick promotion); OLS env-branch pattern explicitly rejected with documented migration |
| PR title format | GitHub Flow does not constrain PR titles | Mandatory Conventional Commits format on PR titles (`validate-pr-title.yml` Forgejo Actions check) | Required for squash-merged commit to land Conventional Commits-shaped on `main` |

## Artifacts

- This AgDR
- GitHub Flow original pattern doc (Scott Chacon 2011): <https://githubflow.github.io>
- GitHub Docs — GitHub Flow (pattern reference, platform-agnostic content): <https://docs.github.com/en/get-started/using-github/github-flow>
- Martin Fowler — Patterns for Managing Source Code Branches: <https://martinfowler.com/articles/branching-patterns.html>
- Dave Farley — Continuous Delivery (env branches anti-pattern): <https://www.davefarley.net/?p=247>
- GitFlow (rejected — verbose/declining): <https://nvie.com/posts/a-successful-git-branching-model/>
- Trunk-Based Development (rejected — needs feature flags): <https://trunkbaseddevelopment.com/>
- OneFlow (rejected — niche): <https://www.endoflineblog.com/oneflow-a-git-branching-model-and-workflow>
- Microsoft Release Flow (rejected — enterprise): <https://learn.microsoft.com/en-us/devops/develop/how-microsoft-develops-devops>
- Choose Boring Technology (McKinley 2015): <https://mcfunley.com/choose-boring-technology>
- Related: [AgDR-0012](AgDR-0012-forgejo-self-hosted-on-ovh-as-vcs-hosting.md) (Forgejo VCS hosting — branching strategy works identically), [AgDR-0107](AgDR-0107-forgejo-actions-self-hosted-runners-as-cicd-platform.md) (CI/CD platform), [AgDR-0013](AgDR-0013-husky-lint-staged-as-git-hooks-stack.md) (commitlint enforces PR title format + branch protection), [AgDR-0014](AgDR-0014-conventional-commits-adoption.md) (branch naming mirrors commit types), [AgDR-0109](AgDR-0109-deployment-promotion-strategy.md) (deployment promotion is the OTHER half — branch ≠ environment), [AgDR-0017](AgDR-0017-ssh-commit-signing-as-canonical.md) (Forgejo branch protection enforces signed commits + no direct push to main)
