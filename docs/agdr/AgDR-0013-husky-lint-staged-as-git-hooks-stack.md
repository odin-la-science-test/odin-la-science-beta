---
id: AgDR-0013
timestamp: 2026-05-06T22:00:00Z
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
    config: templates/tests/.lintstagedrc.json
    sha256: 1344d50a936d517c4b0c8210b5e19f5372548b8f60875395fd2b17440952fed7
---

# Husky 9 + lint-staged as the git hooks stack with gitleaks pre-commit and minimal pre-push gate

> In the context of a solo-dev paved-road needing git hooks where Husky 9 is the unambiguous npm incumbent, I decided to standardize Husky 9 + lint-staged 16.4+ + commitlint + gitleaks + TruffleHog (CI) + branch-protection as the real gate, to achieve zero-token boring choice and gap-free coverage, accepting Husky's bus factor.

## Context

- **Git hooks scope on the paved road**:
- **pre-commit**: fast feedback before commit (≤3s budget) — formatter, linter, secret-scan-staged
- **commit-msg**: enforce Conventional Commits format
- **pre-push**: fast guard before push — secret-scan (gitleaks on the push range) + dependency-boundary (`deps:graph`) + paved-road anti-tamper; full typecheck/lint/test are CI-authoritative-only (running them per-push breeds `--no-verify` culture and blows the fast-feedback budget)
- **CI (Forgejo Actions)**: full gate — Vitest full + Playwright + Semgrep + TruffleHog verified + Lighthouse + container scan
- **`.claude/hooks/*.sh` are OUT of scope** — those are OLS-specific Claude Code agent harness hooks (TruffleHog, Semgrep, quality, audit), not git hooks. They run via Claude PreToolUse and are bypassable via direct terminal commits. Paved road keeps them OPTIONAL per-project; this AgDR formalizes git hooks only.
- **Choose Boring Technology framework rigorously applied** ([AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md)) **with factual May 2026 data**:
- **Husky** = unambiguous boring incumbent: ~24M weekly npm downloads, 35k GitHub stars, 13 years production, used by React/Next.js/Vite/Vue official templates, OLS continuity (Husky 9.1.7)
- **lint-staged** = canonical Husky companion: ~12M weekly downloads, used by every major framework template
- **commitlint** = Conventional Commits incumbent: ~10M weekly, single-purpose well-understood
- **gitleaks** = secret-scan boring: native binary, sub-second on staged files, MIT, well-documented allowlist
- **TruffleHog** for CI = `--only-verified` mode is the standard for low-FP CI secret scanning
- **Glyph 2024 boundary tokens correctly applied**: Husky/lint-staged/commitlint/TruffleHog all stay within Node + Forgejo Actions ecosystems already committed to. **Lefthook would be a Go-binary devtool boundary token** (currently no Go binaries in the dev tooling layer of our stack — infrastructure tools like Caddy/SeaweedFS/WAL-G are Go but they run as services, not as dev tooling).
- **OLS production reference**: backend AND frontend run `Husky ^9.1.7` + `lint-staged ^16.4.0` with `scripts/git-hooks/*.sh`. Direct continuity for the paved road.
- **Known issues** (verified May 2026):
  the following bug categories:
- **Husky worktree handling** — issues #202 (Nov 2017, closed without fix) and #580 ("v3 won't install or work from a git worktree directory", longstanding) — Husky's `core.hooksPath` is per-repo not per-worktree; hooks land in `.git/worktrees/<name>/hooks` and aren't picked up cleanly. **Mitigation**: manual `husky` invocation after `git worktree add` IF/WHEN worktrees become routine paved-road usage. Currently the solo dev does not use worktrees in routine workflow.
- **lint-staged stash corruption on task crash** — issues #1428 (Ctrl+C lost work), #1296 (corrupt repo), #1666 (--fail-on-changes discards unstaged), #880/#826/#550/#750/#1366 (multiple longstanding stash failure reports). **Mitigation**: pin `lint-staged ≥16.4` (PR #1740 fixed #1732 stash regression in 16.3.1); document "don't Ctrl+C mid-commit" as forbidden user action; Forgejo branch protection catches any half-applied state in PR review.
- **Husky `prepare` script runs in CI** via `pnpm install` → wasted overhead + may break shallow clones. **Mitigation**: `"prepare": "is-ci || husky"`.
- **`core.hooksPath` hijack** — Husky overwrites global git config; warns devs with custom global hooks. Not a paved-road blocker (we own the paved-road repo's git config).
- **lint-staged glob ≠ ESLint glob**: `**/*.{ts,tsx}` doesn't match dotfiles. Mitigation: explicit pattern documentation in `.lintstagedrc.json`.
- **lint-staged passes ESLint-ignored files (e.g. generated code) to ESLint**: lint-staged feeds every staged match to the command, so committing a generated-but-eslint-ignored file (`src/api/generated/**`, etc.) makes ESLint emit a "File ignored" warning that trips `--max-warnings=0`. **Mitigation**: `--no-warn-ignored` on the lint-staged ESLint command (silently skips ignored files instead of warning) — keeps the gate green when generated artifacts are committed.
- **lint-staged Windows ENAMETOOLONG** on 300+ staged files: argv length cap. Mitigation: `--shell` mode + xargs OR chunk via custom function (rare for a solo dev).
- **ESLint `--fix` + Prettier `--write` ordering**: silent reformatting risk if both write. Mitigation: Prettier `--check` (no write) on pre-commit + ESLint `--fix` ONLY for `problem,suggestion` types; full Prettier `--write` runs in pre-push or CI.
- **TS `--noEmit` is NOT a partial typecheck** — typing errors in unchanged files referencing changed file are missed. **Mitigation**: full project typecheck on pre-push only (incremental ~5-10s); never on pre-commit.
- **Vitest `--related`/`--changed`**: false negatives via dynamic imports + barrel files + Vite aliases. **Mitigation**: never on pre-commit; CI matrix only.
- **2026 ecosystem signals** (cross-checked May 2026):
- **Husky v9.1.7** (Nov 2024 — 18 months stale but not abandoned, single maintainer Mathias Pedro/Typicode)
- **Lefthook v2.1.6** (April 2026 — actively maintained, 215 total releases, 1.25M weekly dl)
- **lint-staged v16.4+** (handed off to a maintainer team in 2024 by okonet — healthier than Husky)
- **commitlint v19+** stable
- **gitleaks v8+** maintained
- **Real-world Lefthook migration claims** (Discord/Shopify/Bytedance): UNVERIFIED — zero primary evidence, blog hype repeated across pkgpulse / dev.to articles
- **Verified Lefthook adopters**: Discourse (Ruby, via maintainer's case study), evilmartians clients, Logux, OpenStax — all Ruby/Rails-flavored shops
- **AI-agent worktree narrative pushing teams to Lefthook**: marketing extrapolation, not observed reality (worktree handling is a Git issue affecting Husky AND Lefthook equally per primary research)
- **Compliance + audit alignment**:
- **Secret detection** (gitleaks pre-commit + TruffleHog verified CI) catches credential leakage before merge — directly maps to SOC2 CC6.1 (logical access control)
- **Audit logs ([AgDR-0136](AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md))** are unaffected by git hooks (audit logs cover application runtime, not dev workflow)

## Options Considered

### Git hook manager

| Option                        | Pros                                                                                                                                                                                                                                                    | Cons                                                                                                                                                                                                                                                                                                     |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Husky 9**                   | Unambiguous boring incumbent (~24M weekly dl, 35k stars, 13 yrs); used by every major TS/JS framework template; OLS direct continuity; native `core.hooksPath` since v9 (lighter than v4); JS-native (within-Node-ecosystem boring); AI tooling default | Single-maintainer bus factor; release cadence slowed (18 months since v9.1.7); worktree handling longstanding issue (mitigated by manual install if needed); `prepare` script CI overhead (mitigated by `is-ci`)                                                                                         |
| Lefthook 2.x                  | Active maintenance (April 2026 release); parallel by default; Go binary cross-platform; worktree-friendly; built-in `{staged_files}` (drops lint-staged)                                                                                                | **Modern challenger NOT incumbent** (~1.25M weekly dl, 19× less than Husky); Go binary boundary token (out of Node-only dev tooling); zero verified FAANG/unicorn TS adopters (Discord/Shopify/Bytedance claims = blog hype); Ruby/Rails-flavored adopters dominant; would migrate-away from OLS pattern |
| simple-git-hooks              | Minimal (~1M weekly); zero deps                                                                                                                                                                                                                         | No staged-files runner; no per-hook config UX; toy-repo level — insufficient for paved road                                                                                                                                                                                                              |
| pre-commit (Python framework) | Battle-tested in Python world                                                                                                                                                                                                                           | Forces Python runtime on a Node shop = boundary token violation; ecosystem mismatch                                                                                                                                                                                                                      |

### Staged-files runner

| Option                             | Pros                                                                                                                                                                | Cons                                                                                                                                                                                |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **lint-staged 16.4+**              | Canonical Husky companion (~12M weekly dl); used by every major framework template; mature glob support; OLS continuity; partial-staged-file stash/restore handling | Stash corruption on task crash (mitigated: pin ≥16.4 + don't Ctrl+C); Windows ENAMETOOLONG on 300+ files (rare for a solo dev); single-team maintainer (healthy as of 2024 handoff) |
| Lefthook built-in `{staged_files}` | Drops lint-staged dependency entirely; no stash dance                                                                                                               | Only relevant if Lefthook chosen (we chose Husky)                                                                                                                                   |
| Custom pnpm script                 | Full control                                                                                                                                                        | Reinvent stash/restore + glob matching badly; multi-week effort                                                                                                                     |

### What runs on pre-commit (≤3s budget)

| Option                                                                                                      | Verdict | Reasoning                                                                                                                   |
| ----------------------------------------------------------------------------------------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------- |
| **Prettier `--check` (NOT `--write`) on staged**                                                            | INCLUDE | Fast (<200ms cached); rejects unformatted (devs run editor format-on-save); avoids re-staging dance                         |
| **ESLint `--fix --max-warnings=0` on staged** with cache                                                    | INCLUDE | Cache makes it sub-second; auto-fixes common issues; ESLint flat config v9+ supports parallel cached runs                   |
| **gitleaks** staged scan (`gitleaks git --staged`; the `protect --staged` verb is deprecated since v8.19.0) | INCLUDE | ~300ms regex scan; catches credentials before commit; low FP with project allowlist                                         |
| **commitlint** (commit-msg hook, separate)                                                                  | INCLUDE | ~50ms; Conventional Commits enforcement; bot-author allowlist for Renovate/Dependabot                                       |
| TypeScript `--noEmit`                                                                                       | EXCLUDE | Not a meaningful partial typecheck (misses cross-file errors); 5-10s incremental too slow for ≤3s budget — move to pre-push |
| Vitest `--related`/`--changed`                                                                              | EXCLUDE | False negatives via dynamic imports + barrel files; CI matrix only                                                          |
| Semgrep SAST                                                                                                | EXCLUDE | 10-30s = unacceptable; CI only                                                                                              |
| TruffleHog `--only-verified`                                                                                | EXCLUDE | 1-2s + network calls (Stripe/AWS) + privacy concern; gitleaks faster locally + TruffleHog verified runs CI only             |

### What runs on pre-push (fast guard — NOT a full gate)

Pre-push is a fast local guard; CI ([AgDR-0107](AgDR-0107-forgejo-actions-self-hosted-runners-as-cicd-platform.md) branch protection) is the authoritative, non-bypassable gate. Running the full typecheck/lint/test suite on every push is a recognised anti-pattern — on a growing Turborepo it blows the fast-feedback budget and breeds `--no-verify` culture (which defeats the hook entirely). Keep pre-push to a secret-scan + the cheap structural guards; the heavy checks live in CI.

| Option                                                                                                                                     | Verdict | Reasoning                                                                                                                                                           |
| ------------------------------------------------------------------------------------------------------------------------------------------ | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **gitleaks** secret-scan on push range (`gitleaks git --log-opts="@{u}..HEAD"`; the `detect`/`protect` verbs are deprecated since v8.19.0) | INCLUDE | Fast on the commit range; the last LOCAL checkpoint before secrets leave the machine (pre-commit only scans staged files + is bypassable with `commit --no-verify`) |
| **`pnpm deps:graph`** (dependency-cruiser, [AgDR-0023](AgDR-0023-dependency-boundary-enforcement-eslint-plugin-boundaries-and-dependency-cruiser.md))                 | INCLUDE | ~3s; no-circular + boundary rules                                                                                                                                   |
| **Paved-road anti-tamper** (`spr sync --check`, [AgDR-0007](AgDR-0007-paved-road-lockfile-format-canonical-schema.md))                            | INCLUDE | Fast; managed surface + lockfile freshness                                                                                                                          |
| Full `tsc --noEmit` (`pnpm -r typecheck`)                                                                                                  | EXCLUDE | CI-only — full project typecheck is minutes on a real monorepo, not ≤30s; per-push = `--no-verify` culture                                                          |
| Full ESLint (`pnpm -r lint`)                                                                                                               | EXCLUDE | CI-only — same fast-feedback / `--no-verify` reasoning                                                                                                              |
| Vitest unit run (`pnpm -r test --run`)                                                                                                     | EXCLUDE | CI-only — the unit suite belongs in the authoritative CI gate, not on every push                                                                                    |
| Playwright E2E                                                                                                                             | EXCLUDE | 30s+ cold start; CI only                                                                                                                                            |
| Semgrep full ruleset                                                                                                                       | EXCLUDE | CI only                                                                                                                                                             |
| TruffleHog verified-credential sweep                                                                                                       | EXCLUDE | CI only                                                                                                                                                             |
| Lighthouse CI ([AgDR-0142](AgDR-0142-lighthouse-ci-as-performance-budget-enforcement.md))                                                  | EXCLUDE | CI only                                                                                                                                                             |
| `pnpm audit`                                                                                                                               | EXCLUDE | CI only (Renovate handles routine dep updates)                                                                                                                      |

### Bypass policy

| Option                                                           | Pros                                                                                                                             | Cons                                                                                                                                  |
| ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| **`--no-verify` allowed; Forgejo branch protection = real gate** | Honest about client-side limits; emergencies have escape hatch; CI + PR review enforce truth; McKinley-correct security layering | Trust developer not to abuse (solo dev = no abuse risk; team scaling = require code review)                                           |
| Forbid `--no-verify` via `core.hooksPath` wrapper                | Strict                                                                                                                           | Fundamentally unenforceable (devs can `unset core.hooksPath`, edit hooks, `git commit -n`); breaks IDE integrations; security theatre |
| No bypass at all (e.g., `prepare-commit-msg` check)              | Maximum strict                                                                                                                   | Same fundamental unenforceability + IDE breakage                                                                                      |

## Decision

Chosen: **Husky 9 + lint-staged 16.4+ + commitlint + @commitlint/config-conventional + gitleaks (pre-commit staged + pre-push range scan) + TruffleHog `--only-verified` (CI only) + fast pre-push guard (gitleaks range + deps:graph + anti-tamper; typecheck/lint/test = CI) + Forgejo branch protection as real gate**, because:

1. **Choose Boring Technology framework rigorously applied with factual May 2026 data** — Husky is the unambiguous boring incumbent at ~24M weekly npm downloads vs Lefthook's 1.25M (~19× ratio), 35k GitHub stars, 13 years of production use, used by React/Next.js/Vite/Vue official templates, OLS direct continuity. Lefthook is a solid challenger but **NOT the incumbent** in the TS/JS ecosystem; the "Discord/Shopify/Bytedance use Lefthook" claim was demystified by sourced research (zero primary evidence — verified adopters limited to Discourse/Ruby + evilmartians clients + Logux + OpenStax). lint-staged is the canonical Husky companion (~12M weekly dl). gitleaks is the boring secret-scan-on-staged-files. commitlint is the boring Conventional Commits enforcer.
2. **Glyph 2026 boundary-token reasoning correctly applied** — every component stays within Node + Forgejo Actions ecosystems already committed to. Lefthook would be a Go-binary devtool boundary token; while we have Go-based infrastructure tools (Caddy, SeaweedFS, WAL-G), they run as **services**, not as **dev tooling** — adopting Lefthook would extend the Go boundary into the dev tooling layer for no validated payoff (the supposed worktree benefit affects Husky and Lefthook equally per Git's own design).
3. **Adversarial-validated implementation refinements are critical**:

- Pre-commit budget ≤3s (anything slower = `--no-verify` culture)
- TS `--noEmit` is not a partial typecheck → pre-push only
- Vitest `--related` has false negatives → CI matrix only
- Semgrep too slow for pre-commit/pre-push → CI only
- `--no-verify` is technically unenforceable → Forgejo branch protection = real gate (McKinley-correct layering)
- Husky `prepare` must guard CI runs via `is-ci`
- lint-staged `≥16.4` pin (PR #1740 fixes #1732 stash regression)

4. **OLS production continuity** — backend + frontend already use `Husky ^9.1.7` + `lint-staged ^16.4.0` with `scripts/git-hooks/*.sh`. Direct paved-road adoption with explicit `is-ci`, gitleaks, commitlint, branch-protection additions.
5. **AI tooling alignment** — Claude/v0/ChatGPT default to Husky+lint-staged for TS/JS shops; the dominant ecosystem reduces hallucination on the paved road.
6. **Zero McKinley innovation token spent** — strict within-ecosystem boring choice across all 6 sub-decisions.
7. **Lefthook migration trip wire documented** — re-evaluate if Husky abandons (no release for 24+ months — currently 18 months, borderline but not abandoned) OR worktree workflows become routine paved-road usage OR lint-staged stash corruption hits production despite mitigation.
8. **Eliminations**: **Lefthook at v1** rejected (modern challenger ~19× less downloads, Go-binary boundary token, unverified adoption claims, no validated payoff for paved road template); **simple-git-hooks** rejected (toy-repo minimal, no staged-files runner); **pre-commit Python framework** rejected (forces Python runtime, ecosystem violation); **`--no-verify` forbid via wrapper** rejected (technically unenforceable, security theatre); **TS/Vitest on pre-commit** rejected (budget overrun + false negatives); **Semgrep on pre-commit/pre-push** rejected (10-30s minimum); **TruffleHog on pre-commit** rejected (network calls + privacy + slower than gitleaks).
9. **Trade-offs accepted**: Husky single-maintainer bus factor (mitigated by minor pinning + Renovate watch + Lefthook trip wire); lint-staged stash corruption on Ctrl+C remains a known foot-gun (mitigated by user education + ≥16.4 pin + branch protection catching half-applied state); `--no-verify` bypassable (accepted as documented escape hatch with CI + branch protection as real gate).

## Consequences

### Dependencies (every paved-road project)

```jsonc
// package.json devDependencies
{
  "husky": "^9.1.7", // pin minor for stability
  "lint-staged": "^16.4.0", // ≥16.4 mandatory (stash regression fix)
  "@commitlint/cli": "^19",
  "@commitlint/config-conventional": "^19",
  "is-ci": "^4",
}
```

Plus binary tools (installed via system package manager or CI step):

- `gitleaks` (current stable v8+)

### Husky setup

```jsonc
// package.json scripts
{
  "scripts": {
    "prepare": "is-ci || husky", // CRITICAL: don't install hooks in CI (shallow clones)
  },
}
```

```bash
#.husky/pre-commit (executable)
pnpm exec lint-staged

#.husky/commit-msg (executable)
pnpm exec commitlint --edit "$1"

#.husky/pre-push (executable)
pnpm -r typecheck && pnpm -r lint && pnpm -r test --run && \
 gitleaks detect --source=. --log-opts="$(git rev-parse @{u})..HEAD"
```

### lint-staged config

```jsonc
//.lintstagedrc.json (paved-road template)
{
  "*.{ts,tsx,js,jsx,json,md,yml,yaml,css}": "prettier --check",
  "*.{ts,tsx,js,jsx}": "eslint --fix --max-warnings=0 --fix-type problem,suggestion",
  "*": "gitleaks protect --staged --redact",
}
```

**Critical ordering rule**: Prettier `--check` (no write) BEFORE ESLint `--fix` to avoid re-staging dance. Full `prettier --write` is on pre-push (full file set) and CI (gate).

### commitlint config

```js
// commitlint.config.js
module.exports = {
  extends: ['@commitlint/config-conventional'],
  ignores: [
    // Bot allowlist - bypass conventional format requirement
    (msg) => /^(chore|build)\(deps\)/.test(msg), // Renovate / Dependabot
    (msg) => /^Merge (pull request|branch|tag)/.test(msg), // GitHub merge commits
    (msg) => /^Revert /.test(msg), // Reverts
  ],
  rules: {
    'type-enum': [
      2,
      'always',
      [
        'feat',
        'fix',
        'docs',
        'style',
        'refactor',
        'perf',
        'test',
        'build',
        'ci',
        'chore',
        'revert',
      ],
    ],
    'scope-enum': [1, 'always' /* project-specific scopes */], // warning, not error
    'header-max-length': [2, 'always', 100],
  },
};
```

### Forgejo branch protection (the REAL gate)

```yaml
# Configured in Forgejo repo settings (NOT in code; documented in paved-road README)
branch_protection:
  main:
  required_status_checks:
  strict: true
  contexts:
    - 'ci/lint'
    - 'ci/typecheck'
    - 'ci/test-unit'
    - 'ci/test-e2e'
    - 'ci/secret-scan'
    - 'ci/sast'
  enforce_admins: true # solo dev protects from self
  required_pull_request_reviews:
  required_approving_review_count: 1 # solo dev = self-review pass via Forgejo UI checkbox
  dismiss_stale_reviews: true
  required_signatures: false # opt-in if Sigstore/gitsign adopted
  allow_force_pushes: false
  allow_deletions: false
```

### Performance targets

- **pre-commit total**: ≤3 seconds (Husky overhead ~50ms + Prettier check ~200ms + ESLint cached ~1s + gitleaks ~300ms = ~1.5-2s achievable)
- **commit-msg total**: ≤100ms (commitlint ~50ms)
- **pre-push total**: ≤30 seconds (tsc incremental ~10s + ESLint cached ~5s + Vitest unit ~10s + gitleaks range ~2s = ~25-30s)

### Cross-platform compatibility

- **Husky 9 hooks are POSIX shell** — runs under Git Bash on Windows (bundled with Git for Windows)
- **gitleaks** has native Windows + Mac + Linux binaries (single binary, no runtime deps)
- **commitlint / lint-staged** are Node — universal
- **Forbid PowerShell-only commands** in `.husky/*` files (use `cross-env`, `concurrently` if multi-command needed)

### Known mitigations applied

- **`is-ci || husky`** in `prepare` script (skip hook install in CI)
- **`lint-staged ≥16.4` pin** (stash regression fix via PR #1740)
- **gitleaks `.gitleaksignore` allowlist** committed for known false-positives (Prisma migration UUIDs, JWT fixtures in tests)
- **User education**: "Don't Ctrl+C mid-commit" documented in CONTRIBUTING.md
- **Worktree handling**: if/when worktrees become routine, document `cd <worktree-path> && pnpm husky` as post-`worktree add` step (defer until trip wire)

### Bypass policy (documented)

- **`git commit --no-verify`** is **technically possible** — the paved road documents this as accepted escape hatch for emergencies
- **Real gate** = Forgejo branch protection + required CI checks; bypassed local commits CANNOT merge to `main`
- **CONTRIBUTING.md** explicitly states: "Local hooks are for fast feedback. Server-side rules are the gate."
- **Sigstore/gitsign signed commits** = optional opt-in (deferred AgDR if/when team grows beyond solo)

### Audit integration ([AgDR-0136](AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md))

- **Git hooks are dev-workflow concern**, not application runtime → NO audit logs from hook execution
- **Forgejo Actions deploy events** ([AgDR-0107](AgDR-0107-forgejo-actions-self-hosted-runners-as-cicd-platform.md)) ARE audited via separate AgDR-0136 events (`deployment.executed`, `deployment.failed`)

### CI parity

- Same scripts (`pnpm typecheck`, `pnpm lint`, `pnpm test`) called by both pre-push hook and Forgejo Actions self-hosted runners ([AgDR-0107](AgDR-0107-forgejo-actions-self-hosted-runners-as-cicd-platform.md)) — single source of truth in `package.json`
- CI adds: full Vitest with coverage, Playwright E2E, Semgrep, TruffleHog `--only-verified` full-history sweep, Lighthouse CI, pnpm audit, container scan

### Re-evaluation triggers (Lefthook trip wire)

Re-evaluate Lefthook adoption if ANY of:

- Husky truly stalls (no release for 24+ months — current is 18 months, borderline but not abandoned)
- lint-staged stash corruption hits production despite ≥16.4 pin
- Worktree workflows become routine paved-road usage (e.g., AI-agent orchestrator pattern moves from optional to default)
- Husky single-maintainer abandons project AND no fork takes over within 6 months
- Lefthook crosses 5M weekly downloads AND verified FAANG/unicorn TS adoption (real evidence, not blog hype)

### Migration path if superseded

- Husky → Lefthook: bounded migration (`lefthook install` + translate `.husky/*` to `lefthook.yml` YAML); takes ~1 hour per project; documented case studies show ~10 minutes for typical migrations
- lint-staged → Lefthook `{staged_files}`: same migration step; drops lint-staged dep
- Hooks themselves (the actual checks: prettier, eslint, gitleaks, commitlint, tsc, vitest) are tool-manager-agnostic; trip wire = swap manager, not checks

## Baseline & Deviations

**Baseline:** [Husky documentation](https://typicode.github.io/husky/) + [lint-staged](https://github.com/lint-staged/lint-staged) + [commitlint](https://commitlint.js.org) + [gitleaks](https://github.com/gitleaks/gitleaks) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260415224005/https://typicode.github.io/husky/
**SourceTier:** community-repo
**Alignment:** Partial

**Deviations:**

| Aspect                      | Baseline recommendation                                                             | Our choice                                                                                                                                                                 | Rationale                                                                                                                                                                  |
| --------------------------- | ----------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `prepare` script            | Husky docs show `"prepare": "husky"`                                                | Mandatory `"prepare": "is-ci \|\| husky"`                                                                                                                                  | CI shallow clones lack `.husky/` and don't need hooks installed; bare `husky` in `prepare` wastes CI time and can break shallow installs                                   |
| `lint-staged` version floor | lint-staged docs do not pin a minimum                                               | Mandatory `lint-staged >= 16.4`                                                                                                                                            | PR #1740 fixed stash regression #1732 in 16.3.1; older versions corrupt working tree on Ctrl+C                                                                             |
| Pre-commit scope            | Husky docs are tool-agnostic; common Husky tutorials run tsc + Vitest on pre-commit | Pre-commit budget hard-capped ≤3s: Prettier `--check` + ESLint `--fix` cached + gitleaks `protect --staged` only; tsc, Vitest, Semgrep, TruffleHog FORBIDDEN on pre-commit | TS `--noEmit` is not a partial typecheck; Vitest `--related` has false negatives via dynamic imports/barrel files; >3s pre-commit → `--no-verify` culture defeats the gate |
| Prettier + ESLint ordering  | lint-staged tutorials commonly chain both with `--write`                            | Mandatory Prettier `--check` (no write) BEFORE ESLint `--fix` with `--fix-type problem,suggestion` only                                                                    | Both writing simultaneously triggers re-staging loop; full Prettier `--write` runs on pre-push / CI                                                                        |
| Bypass policy               | Husky docs do not address `--no-verify` enforcement                                 | `--no-verify` accepted as documented escape hatch; Forgejo branch protection + required CI checks are the real gate                                                        | Client-side `--no-verify` is technically unenforceable; McKinley-correct security layering = convenience locally, enforcement at trust boundary                            |
| Secret scanning             | Husky/lint-staged docs do not prescribe a scanner                                   | gitleaks `protect --staged` mandatory on pre-commit; TruffleHog `--only-verified` runs in CI only                                                                          | gitleaks is ~300ms regex (sub-budget); TruffleHog makes network calls (Stripe/AWS) — too slow + privacy concern for pre-commit                                             |

## Artifacts

- This AgDR
- Husky official site: <https://typicode.github.io/husky/>
- Husky GitHub (MIT): <https://github.com/typicode/husky>
- lint-staged: <https://github.com/lint-staged/lint-staged>
- commitlint official: <https://commitlint.js.org>
- @commitlint/config-conventional: <https://github.com/conventional-changelog/commitlint>
- gitleaks: <https://github.com/gitleaks/gitleaks>
- TruffleHog: <https://github.com/trufflesecurity/trufflehog>
- is-ci: <https://github.com/watson/is-ci>
- npm trends Husky vs Lefthook vs lint-staged: <https://npmtrends.com/husky-vs-lefthook-vs-lint-staged>
- pkgpulse — Husky vs Lefthook vs lint-staged 2026: <https://www.pkgpulse.com/blog/husky-vs-lefthook-vs-lint-staged-git-hooks-nodejs-2026>
- Husky 9 with v9 docs: <https://itenium.be/blog/dev-setup/git-hooks-with-husky-v9/>
- Husky worktree issue #202: <https://github.com/typicode/husky/issues/202>
- Husky worktree issue #580: <https://github.com/typicode/husky/issues/580>
- lint-staged stash issues #1428, #1296, #1666: <https://github.com/lint-staged/lint-staged/issues/1428>
- Lefthook (modern challenger considered + deferred): <https://github.com/evilmartians/lefthook>
- Evil Martians — Lefthook case study (Discourse migration): <https://evilmartians.com/chronicles/lefthook-knock-your-teams-code-back-into-shape>
- gitleaks vs TruffleHog 2026 benchmark: <https://appsecsanta.com/sast-tools/gitleaks-vs-trufflehog>
- Adam Johnson — Git: how to skip hooks: <https://adamj.eu/tech/2023/02/13/git-skip-hooks/>
- Choose Boring Technology (McKinley 2015): <https://mcfunley.com/choose-boring-technology>
- Glyph 2024 — Against Innovation Tokens (boundary tokens): <https://blog.glyph.im/2024/07/against-innovation-tokens.html>
- Conventional Commits spec: <https://www.conventionalcommits.org>
- Related decisions: [AgDR-0019](AgDR-0019-pnpm-as-package-manager.md) (pnpm — workspace filter), [AgDR-0025](AgDR-0025-eslint-as-the-linter.md) (ESLint flat config — pre-commit/pre-push), [AgDR-0026](AgDR-0026-prettier-as-the-formatter.md) (Prettier — pre-commit check / pre-push write), [AgDR-0112](AgDR-0112-vitest-as-unit-component-test-runner.md) (Vitest — pre-push unit run), [AgDR-0115](AgDR-0115-playwright-as-e2e-test-framework.md) (Playwright — CI only), [AgDR-0008](AgDR-0008-typescript-strict-as-the-language.md) (TypeScript strict — tsc --noEmit pre-push), [AgDR-0107](AgDR-0107-forgejo-actions-self-hosted-runners-as-cicd-platform.md) (Forgejo Actions — branch protection + CI gate), [AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md) (boring_choice + boundary-token framework)
- OLS reference: OLS lines 228-231 — OLS uses `Husky ^9.1.7` + `lint-staged ^16.4.0` on backend AND frontend with `scripts/git-hooks/*.sh`. Direct continuity. Paved road adds `is-ci` guard, gitleaks pre-commit, commitlint commit-msg hook, Forgejo branch protection as real gate.
