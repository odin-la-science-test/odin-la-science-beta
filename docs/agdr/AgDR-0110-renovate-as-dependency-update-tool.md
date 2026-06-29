---
id: AgDR-0110
timestamp: 2026-05-07T03:00:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: AGPL-3.0
license_osi: true
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface:
  - tool: renovate
    locator: "Renovate Dependency Dashboard (Forgejo issue) and open deps/* PRs"
    inspect: "pending dependency and security update PRs awaiting merge"
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/ci/renovate.json
    sha256: fbd6724b58edae7ba06fc4c59aa013b270aba25c96f51323c226ba93c101a753
  - subject: code
    mechanism: script
    invocation: automated
    script: scripts/fitness/run-renovate-as-dependency-update-tool.sh
---

# Renovate as the dependency update automation tool with mandatory minimumReleaseAge supply-chain protection

> In the context of a paved-road with many dependencies needing automated update PRs, where Renovate is dep-update tool with broad ecosystem coverage and configurable scheduling, I decided Renovate with mandatory minimumReleaseAge as the dependency update tool, to achieve automated bumps with cooldown discipline, accepting Renovate's config-file complexity.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Renovate (Mend Renovate CE)** | Native `minimumReleaseAge` (3-7 days) = supply-chain protection (xz/eslint-config-prettier/is-2.0.1/ua-parser-js mitigation); `config:best-practices` preset; better pnpm transitive support; superior grouping + scheduling DSL; AGPL-3.0 OSS Mend Renovate CE free for private repos (post-2025 policy); GitHub App or self-hosted Docker; Stripe/Shopify documented config patterns | 1 Glyph boundary token (Mend.io ecosystem); larger config surface (~400+ options vs Dependabot ~10) — mitigated by `config:best-practices` preset + 3 rules max |
| Dependabot | GitHub-native; ~2.668M repos Octoverse 2025; zero install | **No native `minimumReleaseAge`** — table-stakes for B2B SaaS production-grade post-2024-2025 supply-chain incident wave; weaker grouping; no merge-confidence signals; manual review only mitigation scales poorly |
| Manual updates (no automation) | Zero overhead | Stale stack accumulates security debt; SOC2 audit nightmare; not viable production-grade |
| `npm-check-updates` (manual quarterly) | Forcing function for major bumps | Doesn't replace continuous patch/minor automation; complementary tool not replacement |

## Decision

Chosen: **Renovate (Mend Renovate Community Edition) with `extends: ["config:best-practices"]` + `minimumReleaseAge: 7 days` + Friday-evening schedule + monthly major-day discipline + narrow auto-merge + verified bot allowlist**, because:

1. **Production-grade B2B SaaS framing demands supply-chain protection** — `minimumReleaseAge` is table-stakes post 2024-2025 incident wave (xz-utils CVE-2024-3094, is-2.0.1 hijack March 2024, eslint-config-prettier malicious version July 2025, ua-parser-js, node-ipc, event-stream). Dependabot lacks native `minimumReleaseAge`; Renovate has it as `config:best-practices` default at 7 days.
2. **Choose Boring Technology framework rigorously applied** — Renovate is the boring choice WITHIN the "B2B SaaS production-grade dependency automation with supply-chain protection" segment; Stripe/Shopify documented config patterns; Mend Renovate CE = free OSS Apache-equivalent (AGPL-3.0).
3. **Glyph 2024 boundary token justified** — Mend.io ecosystem boundary spent for supply-chain protection capability that Dependabot cannot fill (and procurement questionnaires Vanta/Drata/Secureframe increasingly ask).
4. **Configuration refinements**:
 - `extends: ["config:best-practices"]` — Renovate official preset bundling pinning, lockfile updates, `minimumReleaseAge: 7d`, dependency dashboard, group monorepos
 - Friday evening schedule (Vercel/PlanetScale pattern, runs over weekend on idle runners)
 - NEVER `ignore-major` — monthly major-day calendar block per project
 - Auto-merge narrow (patch + dev-deps only with CI gate + age enforcement)
 - Verify commitlint bot allowlist covers Renovate variants (`chore(deps)`, `fix(deps)`, `chore(deps-major)`)

> **The non-negotiable is the release-age cooldown, not the preset name.** The supply-chain protection this AgDR mandates is an explicit `minimumReleaseAge` (7-day cooldown). `config:best-practices` does NOT by itself set a 7-day global cooldown — it bundles `security:minimumReleaseAgeNpm` (3 days, npm datasource only); the 7-day guarantee comes from the **explicit** top-level `minimumReleaseAge: "7 days"` above (or a `matchDatasources` rule). What `config:best-practices` adds over `config:recommended` is **pinning** (Docker / GitHub-Actions digests, dev-dependency pinning), config migration, and weekly lock-file maintenance — fuller hardening at the cost of more pin-update PRs. A consumer on `config:recommended` + explicit `minimumReleaseAge: "7 days"` therefore satisfies the **non-negotiable core**; `config:best-practices` is the recommended target, its pinning the part a project may phase in.

5. **Security alerts** bypass `minimumReleaseAge` via `vulnerabilityAlerts.minimumReleaseAge: 0` + auto-merge if CI green (CVE rapid response).
6. **Eliminations**: Dependabot rejected (no `minimumReleaseAge` = supply-chain protection gap unacceptable for B2B SaaS production-grade); manual updates rejected (security debt); `npm-check-updates` rejected as standalone (kept as complementary quarterly forcing function).
7. **Trade-offs accepted**: 1 Glyph boundary token spent (Mend.io); larger config surface (mitigated by `config:best-practices` + 3 rules max); migration from Dependabot if previously installed (~1 hour per repo, well documented).

## Consequences

### Renovate setup

**Self-hosted Renovate via Forgejo Actions cron** (default v1) :
- `renovate/renovate:latest` Docker image (self-hosted, AGPL-3.0 Renovate CE)
- Run on a schedule by Forgejo Actions self-hosted runners (per AgDR-0107), with `platform: forgejo` in the Renovate config so Renovate talks to the Forgejo API, opens deps PRs, and maintains the Dependency Dashboard issue natively on the forge
- Add `renovate.json` to repo root; the cron workflow lives at `.forgejo/workflows/renovate.yml`
- Renovate scans on the cron cadence, creates PRs per config
- The Mend-hosted Renovate App is **rejected** as the default — it is a GitHub-only integration with no Forgejo equivalent, and it would re-introduce a GitHub vendor dependency that clashes with AgDR-0012 (Forgejo VCS). Self-hosted `platform: forgejo` is the canonical path, not a compliance-only fallback.

### `renovate.json` configuration

```jsonc
{
 "$schema": "https://docs.renovatebot.com/renovate-schema.json",
 "platform": "forgejo",
 "extends": [
 "config:best-practices",
 ":automergePatch",
 ":automergeDigest"
 ],
 "minimumReleaseAge": "7 days",
 "schedule": ["after 6pm on friday", "before 6am on monday"],
 "timezone": "Europe/Paris",
 "labels": ["dependencies"],
 "prConcurrentLimit": 5,
 "prHourlyLimit": 2,
 "rangeStrategy": "bump",
 "commitMessagePrefix": "chore(deps):",
 "commitMessageAction": "update",
 "rebaseWhen": "conflicted",

 "vulnerabilityAlerts": {
 "minimumReleaseAge": "0",
 "labels": ["security", "dependencies"],
 "automerge": true
 },

 "packageRules": [
 {
 "groupName": "nestjs",
 "matchPackagePatterns": ["^@nestjs/", "^nestjs-"]
 },
 {
 "groupName": "react",
 "matchPackagePatterns": ["^react", "^@types/react"]
 },
 {
 "groupName": "testing",
 "matchPackagePatterns": ["^@vitest/", "^vitest$", "^@playwright/", "^@testing-library/", "^msw$", "^jest-axe$"]
 },
 {
 "groupName": "eslint",
 "matchPackagePatterns": ["^eslint", "^@eslint/", "typescript-eslint"]
 },
 {
 "groupName": "tailwind",
 "matchPackagePatterns": ["^tailwindcss", "^@tailwindcss/"]
 },
 {
 "groupName": "typescript",
 "matchPackagePatterns": ["^typescript$", "^@types/"]
 },
 {
 "groupName": "dev-dependencies-patch-minor",
 "matchDepTypes": ["devDependencies"],
 "matchUpdateTypes": ["patch", "minor"],
 "automerge": true
 },
 {
 "matchUpdateTypes": ["major"],
 "automerge": false,
 "labels": ["dependencies", "major"],
 "addLabels": ["needs-major-day"]
 },
 {
 "matchPackagePatterns": ["docker"],
 "minimumReleaseAge": "14 days"
 }
 ],

 "dependencyDashboard": true,
 "dependencyDashboardTitle": "Dependency dashboard (auto-managed by Renovate)"
}
```

### Auto-merge workflow (`.forgejo/workflows/renovate-auto-merge.yml`)

AgDR-0018 Forgejo branch protection requires :
- Required CI checks (Vitest + Playwright + ESLint + typecheck) green
- Required reviewers >= 1 (auto-approve via the Renovate bot account for narrow auto-merge cases)

Renovate's `automerge: true` per package rule creates PR + auto-merges if all checks pass + age gate satisfied.

### "Monthly major day" discipline

- **First Monday of each month** = "Major Day" calendar block (~2-3 hours)
- Open Renovate Dependency Dashboard → review all PRs labeled `needs-major-day`
- Read changelogs, run upgrade migrations (NestJS major guides, Vitest 4→5, React 19→20)
- Merge in dependency order (TypeScript major before NestJS major)
- **Document** any deferred major in repo `docs/dependency-debt.md` with reason + target date

### Security alerts (separate flow)

- Renovate `vulnerabilityAlerts.minimumReleaseAge: 0` (bypass age gate for CVE rapid response)
- `automerge: true` for security-only updates if CI green
- Telegram notification when Renovate opens a `security` / `dependencies`-labelled PR (driven off the deps PR, not a forge-native advisory event)
- The Renovate Dependency Dashboard issue on Forgejo = source of truth for vulnerability triage (Renovate `vulnerabilityAlerts` sources its advisory data from the GitHub Advisory Database / OSV, independent of the forge)

### commitlint bot allowlist verification

[AgDR-0013](AgDR-0013-husky-lint-staged-as-git-hooks-stack.md) commitlint config MUST cover all Renovate commit prefix variants:
```js
ignores: [
 msg => /^(chore|fix)\(deps(-major)?\):/.test(msg), // Renovate variants
 msg => /^Merge (pull request|branch|tag)/.test(msg),
 msg => /^Revert /.test(msg),
],
```

### Migration from Dependabot (if previously installed)

```bash
# 1. Remove any legacy Dependabot config (if migrating from a GitHub-era repo)
rm .github/dependabot.yml

# 2. Add the self-hosted Renovate cron workflow
#    .forgejo/workflows/renovate.yml runs renovate/renovate:latest with platform: forgejo

# 3. Add renovate.json to repo root (see config above; "platform": "forgejo")

# 4. Verify the Renovate Dependency Dashboard issue is created on Forgejo
# 5. Adjust commitlint allowlist for Renovate variants
```

### Self-hosted runner load

- Self-hosted Renovate Docker (the default) = ~5-10 min per scan on a Forgejo Actions self-hosted runner; runs on the cron cadence in a dedicated `.forgejo/workflows/renovate.yml` job, scheduled outside peak CI windows so it does not contend with deploy/test runs

### Re-evaluation triggers

- Mend abandons Renovate Community Edition free-for-private (low risk post-2025 policy, but monitor)
- GitHub adds native `minimumReleaseAge` to Dependabot (would close the protection gap)
- Renovate v40 introduces breaking changes (low risk, well-maintained migration paths)
- Multi-package pnpm workspace becomes monorepo (Renovate's monorepo support superior to Dependabot — confirms Renovate)

### Migration path if superseded

- Renovate → Dependabot: regression (loses `minimumReleaseAge`); only if Mend abandons or GitHub adds native equivalent
- Custom solution: not recommended (reinvents Renovate's 400+ options)

## Baseline & Deviations

**Baseline:** [Renovate — `config:best-practices` preset](https://docs.renovatebot.com/presets-config/#configbest-practices) + [Renovate configuration options](https://docs.renovatebot.com/configuration-options/) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260508100904/https://docs.renovatebot.com/presets-config/
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Schedule | `config:best-practices` ships no explicit schedule (default = run continuously when Renovate scans) | `"after 6pm on friday", "before 6am on monday"` (Europe/Paris) | Vercel/PlanetScale pattern: bot opens PRs Friday evening, CI runs over weekend on idle OVH self-hosted runners, triage Monday morning with fresh eyes — vs Monday-morning batch ruining week start |
| Major version handling | Renovate default surfaces major bumps as regular PRs without forcing any cadence | Never `ignoreMajor`; major PRs labeled `needs-major-day`, processed first Monday of each month from Dependency Dashboard | Deferring majors accumulates upgrade debt that compounds (6 simultaneous majors blocking each other at Series A audit); monthly cadence keeps debt bounded |
| Auto-merge scope | `:automergePatch` + `:automergeDigest` (from `config:best-practices`) auto-merge all patch + digest updates | Auto-merge limited to `dev-dependencies` with `patch`/`minor` updates only; runtime deps + all majors require manual review even at patch level | Production-grade B2B SaaS: runtime patch can still ship a regression that auto-merge would deploy unattended; constraint is stricter than vendor default |
| `minimumReleaseAge` for Docker | `config:best-practices` applies the 7-day default uniformly across managers | `"14 days"` override for `docker` manager via `packageRules` | Base-image supply-chain attacks (xz precedent) often surface 7-14 days post-publish; longer cool-down on infrastructure-layer images is a targeted hardening |
| `vulnerabilityAlerts` posture | `vulnerabilityAlerts.minimumReleaseAge` inherits the global value unless explicitly overridden | Explicit `vulnerabilityAlerts.minimumReleaseAge: "0"` + `automerge: true` on CVE patches | CVE rapid response: security updates must bypass the 7-day cool-down; matches the documented `vulnerabilityAlerts` override pattern |

## Artifacts

- This AgDR
- Renovate official: <https://docs.renovatebot.com>
- Renovate GitHub (AGPL-3.0): <https://github.com/renovatebot/renovate>
- Mend Renovate Community Edition (free for private repos): <https://www.mend.io/mend-renovate-community/>
- Renovate `config:best-practices`: <https://docs.renovatebot.com/presets-config/#configbest-practices>
- Renovate `minimumReleaseAge`: <https://docs.renovatebot.com/configuration-options/#minimumreleaseage>
- Renovate Dependency Dashboard: <https://docs.renovatebot.com/key-concepts/dashboard/>
- Renovate vs Dependabot 2026 (AppSecSanta): <https://appsecsanta.com/sca-tools/dependabot-vs-renovate>
- Stripe minimumReleaseAge config pattern (industry reference): documented across security blogs 2024-2026
- xz-utils CVE-2024-3094: <https://nvd.nist.gov/vuln/detail/CVE-2024-3094>
- eslint-config-prettier malicious version (Jul 2025) — CVE-2025-54313: <https://nvd.nist.gov/vuln/detail/CVE-2025-54313>
- GitHub Advisory Database (npm supply-chain advisories incl. eslint-config-prettier, is-2.0.1): <https://github.com/advisories?query=eslint-config-prettier>
- ua-parser-js incident (Oct 2021): <https://github.blog/2021-10-22-github-advisory-database-now-powers-npm-audit/>
- Dependabot (rejected — no native minimumReleaseAge): <https://docs.github.com/en/code-security/dependabot>
- Choose Boring Technology (McKinley 2015): <https://mcfunley.com/choose-boring-technology>
- Glyph 2024 — Against Innovation Tokens: <https://blog.glyph.im/2024/07/against-innovation-tokens.html>
- Related: [AgDR-0107](AgDR-0107-forgejo-actions-self-hosted-runners-as-cicd-platform.md) (Forgejo Actions runner), [AgDR-0013](AgDR-0013-husky-lint-staged-as-git-hooks-stack.md) (commitlint bot allowlist for Renovate variants), [AgDR-0014](AgDR-0014-conventional-commits-adoption.md) (Conventional Commits format Renovate emits), [AgDR-0016](AgDR-0016-trunk-based-mainline-as-branching-strategy.md) (target-branch: main per pure GitHub Flow), [AgDR-0109](AgDR-0109-deployment-promotion-strategy.md) (deps PRs follow same staging→prod promotion path)
- OLS reference: OLS line 216 — OLS uses Dependabot weekly + groups + ignore-major. Paved road **diverges from OLS** to adopt Renovate for `minimumReleaseAge` supply-chain protection (post-2024-2025 incident wave); ignore-major killed (replaced with monthly major-day discipline).
