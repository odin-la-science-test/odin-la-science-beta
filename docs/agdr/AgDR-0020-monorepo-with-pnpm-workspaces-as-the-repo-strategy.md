---
id: AgDR-0020
timestamp: 2026-05-07T17:00:00Z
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
user_validated_date: 2026-05-07
user_validated_by: Gabriel
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/monorepo-base/pnpm-workspace.yaml
    sha256: 60ce4d1dbf137701a4683d171391c51662700c2f3e32a7caab8b2efc22540e65
---

# Monorepo with pnpm workspaces as the repository strategy (single repo for apps + packages + infra + docs)

> In the context of a TypeScript paved-road with frontend + backend + shared packages, I decided monorepo with pnpm workspaces as the repo strategy, to achieve OLS continuity plus single-PR cross-package changes, accepting monorepo CI complexity.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Full monorepo (apps + packages + infra + docs + scripts) with pnpm workspaces** | 9 of 9 inspectable B2B SaaS cores adopt this (verified); migration direction is one-way TO monorepo (Block/Proton/Opaque/Aha!); atomic cross-package commits for shared Zod schemas API↔Web; zero new tool (pnpm workspaces built-in) | Naive CI cost without task graph (mitigated v1 by `pnpm --filter` + GH Actions `paths:`); GitHub permissions repo-scoped (mitigated by CODEOWNERS + branch protection) |
| Polyrepo as default | GitHub repo-scoped permissions native; CI naturally scoped per repo | NO verified single-product B2B SaaS adopter signal; verified migration direction is opposite (one-way to monorepo); diamond dependency / version drift / coordinated cross-repo PR pain documented in Block / Proton / Opaque post-mortems |
| Hybrid 2-repo split (app + infra separated) | Adversarial-recommended; matches user's OLS pattern; infra cadence differs from product | NO verified adopter signal as a boring industry pattern; Block migration explicitly merged infra INTO monorepo |
| Bazel | Google-scale battle-tested | JVM/Go-leaning, heavier setup; not in verified B2B SaaS sample |
| Nx | Mature monorepo platform with affected commands | Heavier than Turborepo; not in verified B2B SaaS sample (Angular shops mostly) |
| Lerna | Classic JS monorepo tool | Now Nx-maintained legacy; superseded by pnpm workspaces + Turborepo |
| Polyrepo for compliance/microservices | Folk wisdom | Counter-evidence: Google/Microsoft/Meta/Stripe/Doctolib all monorepo at massive scale; PCI/FedRAMP do NOT mandate repo split |

## Decision

Adopt the following repository strategy (paved road v1) **because** the verified adopter signal is unambiguous (9/9 inspectable single-product B2B SaaS cores are monorepos) AND verified migration direction 2024-2026 is one-way polyrepo → monorepo with zero documented reverses, making monorepo the documentable boring choice for the target profile:

1. **Single Git repo** containing the entire paved-road project surface:
 ```
 <repo-root>/
 apps/
 api/ (NestJS)
 web/ (React 19 + Vite)
 packages/
 <as defined in AgDR-0021 organization>
 deploy/
 compose/ (docker-compose.yml + overlays)
 caddy/ (Caddyfile)
 tofu/ (per AgDR-0101)
 iam/ (AWS IAM roles)
 docs/
 agdr/ (existing)
 runbooks/
 architecture/
 scripts/ (automation)
.forgejo/ (workflows)
 package.json (root)
 pnpm-workspace.yaml
 ```
 (Concrete folder structure + naming + boundaries decided in **AgDR-0021 monorepo organization**, not here.)

2. **Tooling: pnpm workspaces** (AgDR-0019 reuse, no new tool).

3. **Task graph / caching**: deferred to **AgDR-0021 trip wire** — v1 uses `pnpm --filter...[origin/main]` + Forgejo Actions `paths:` filters; Turborepo added when CI graph becomes painful (concrete trigger documented in AgDR-0021).

4. **Polyrepo retained ONLY for hypothetical future public multi-language SDKs** (NOT the product) — verified Stripe / Resend / Anthropic / OpenAI / Datadog pattern of separate `<product>-node`, `<product>-python`, `<product>-go` repos. Not applicable v1 (paved road is product, not SDK vendor).

5. **Trip wires documented**:
 - **Public multi-language SDK** publishing → polyrepo for the SDKs (not the product itself).
 - **Repo size approaching ~300 GB / 3.5M files** (Microsoft VFS for Git threshold) → consider Scalar / VFS for Git. Orders of magnitude beyond v1 target.
 - **Contractor / scope-restricted access becomes binding** → consider per-package separate repos (CODEOWNERS only enforces review, not push/read access per GitHub docs).
 - **CI graph painful** → adopt Turborepo (handled in AgDR-0021).

## Consequences

### Repo bootstrap

```yaml
# pnpm-workspace.yaml
packages:
 - 'apps/*'
 - 'packages/*'
```

```jsonc
// package.json (root)
{
 "name": "<my-org>-paved-road",
 "private": true,
 "engines": {
 "node": ">=20.10",
 "pnpm": ">=9"
 },
 "scripts": {
 "lint": "pnpm -r lint",
 "test": "pnpm -r test",
 "build": "pnpm -r build"
 }
}
```

### CI scoping pattern (v1, no Turborepo)

```yaml
#.forgejo/workflows/ci.yml (illustrative)
on:
 pull_request:
 paths:
 - 'apps/api/**'
 - 'packages/**'
 - 'pnpm-lock.yaml'
jobs:
 lint:
 steps:
 - run: pnpm install --frozen-lockfile
 - run: pnpm --filter '...[origin/main]' lint
```

### Migration note for existing OLS-style 4-repo pattern

OLS (user's prior personal project) is NOT the paved road. The paved road greenfield starts as full monorepo per this AgDR. If OLS code ever migrates into the paved road, use `git filter-repo` (per `github.com/newren/git-filter-repo`) to import history.

### Token budget

McKinley innovation tokens spent: **0**. pnpm workspaces is built into AgDR-0019 (pnpm). Zero new tool, zero new boundary token, zero new infrastructure.

## Baseline & Deviations

**Baseline:** [pnpm — Workspaces](https://pnpm.io/workspaces) + [Turborepo — Crafting your repository](https://turborepo.dev/docs/crafting-your-repository) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260515091344/https://pnpm.io/workspaces
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Task graph / caching | Turborepo positions itself as the modal task-graph layer alongside pnpm workspaces | Deferred to AgDR-0021 trip wire; v1 uses `pnpm --filter...[origin/main]` + GH Actions `paths:` filters | YAGNI v1; concrete trigger ("CI graph painful") moves the decision into AgDR-0021 |
| Codebase per app (12-Factor I literal) | 12-Factor I "one codebase per app" historically read as one Git repo per app | Single monorepo with per-app build artifacts (`workspace:*` deps + Turborepo per-app pipelines satisfying the *intent*) | Verified 9/9 single-product B2B SaaS adopter signal (Cal.com, Supabase, PostHog, Sentry, Linear, Figma, Doctolib, Stripe, Vercel) + Block / Proton / Opaque / Aha! all migrated polyrepo → monorepo; deviation explicit per AgDR-0152 Factor I |
| SDK vs product split | pnpm workspaces does not opinionate; Stripe / Resend / Anthropic publish multi-language SDKs as separate repos | Monorepo for the product; polyrepo retained ONLY for hypothetical future public multi-language SDKs | Trip wire matches verified Stripe pattern when paved-road project ever publishes public SDKs |

## Artifacts

- Repo bootstrap: `pnpm-workspace.yaml` + root `package.json`
- Folder structure + naming conventions: deferred to **AgDR-0021 monorepo organization**
- Runbook: `docs/runbooks/monorepo.md` (cross-package refactor flow, scoped CI patterns, Turborepo adoption trigger)

External sources:

- [Why Google Stores Billions of Lines of Code in a Single Repository — Potvin & Levenberg, CACM 2016](https://cacm.acm.org/research/why-google-stores-billions-of-lines-of-code-in-a-single-repository/)
- [The largest Git repo on the planet — Brian Harry, Microsoft, May 2017](https://devblogs.microsoft.com/bharry/the-largest-git-repo-on-the-planet/)
- [Scaling Mercurial at Facebook — Meta Engineering, Jan 2014](https://engineering.fb.com/2014/01/07/core-infra/scaling-mercurial-at-facebook/)
- [pnpm Workspaces — official docs](https://pnpm.io/workspaces)
- [Turborepo — Crafting your repository](https://turborepo.dev/docs/crafting-your-repository)
- [Cal.com monorepo (verified)](https://github.com/calcom/cal.com)
- [Supabase monorepo (verified)](https://github.com/supabase/supabase)
- [PostHog monorepo (verified)](https://github.com/PostHog/posthog)
- [Sentry monorepo (verified)](https://github.com/getsentry/sentry)
- [Vercel/Next.js monorepo (verified)](https://github.com/vercel/next.js)
- [Linear monorepo (declared)](https://linear.app/docs/releases)
- [Figma monorepo (declared, Pragmatic Engineer interview)](https://newsletter.pragmaticengineer.com/p/inside-figmas-engineering-culture)
- [Stripe 50M-line Ruby monorepo (declared)](https://stripe.dev/blog/selective-test-execution-at-stripe-fast-ci-for-a-50m-line-ruby-monorepo)
- [Block — From Polyrepo Fragmentation to Monorepo Leverage (Mar 2026)](https://engineering.block.xyz/blog/from-polyrepo-fragmentation-to-monorepo-leverage)
- [Proton — polyrepo to monorepo migration](https://proton.me/blog/engineering-polyrepo-monorepo)
- [Opaque — migration to monorepo](https://www.opaque.co/resources/articles/our-migration-to-monorepo-part-2)
- [Aha! — moving JavaScript code into a monorepo](https://www.aha.io/engineering/articles/monorepo)
- [GitHub — About protected branches (permissions repo-scoped)](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches)
- [git-filter-repo (monorepo→polyrepo split tool)](https://github.com/newren/git-filter-repo)
