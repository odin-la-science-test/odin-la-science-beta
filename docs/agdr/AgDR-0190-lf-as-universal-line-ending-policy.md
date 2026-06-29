---
id: AgDR-0190
timestamp: 2026-05-17T13:00:00Z
agent: claude-opus-4-7
model: claude-opus-4-7
trigger: recurring CRLF/LF drift across 6+ OLS-monorepo alignment sessions — `_ols-skeleton-v2/` emitted with a mix of LF and CRLF (79 CRLF files in `templates/` against a `.gitattributes eol=lf` setting that was never enforced), breaking lockfile SHA stability cross-OS and producing hundreds of false-positive `git status` modified entries that no longer reflect any real diff
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: code
    mechanism: script
    invocation: automated
    script: scripts/fitness/run-lf-as-universal-line-ending-policy.sh
---

# LF as universal line ending policy

> In the context of a cross-OS monorepo, facing CRLF drift that breaks lockfile SHA stability, I decided to mandate LF universally via `.gitattributes eol=lf` + `core.autocrlf=input` + a fitness check, accepting per-file CRLF opt-in for rare Windows-native edge cases.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **A — LF-only universal** | Cross-OS byte-identity; modern tooling default (Prettier, EditorConfig, ESLint, Docker, Node); deterministic lockfile SHAs across emitting OS; simpler mental model | Windows `.bat` / `.cmd` scripts need an explicit `text eol=crlf` opt-in if any are added later |
| B — CRLF-only | Native Windows shell scripts run without thought | Breaks `#!/bin/sh` shebangs, container scripts, sed/awk on Linux, every CI runner default, Git modernity, web tooling defaults |
| C — Mixed (per-file `.gitattributes`) | Granular control per file type | Cognitive overhead; drift-prone under Windows `autocrlf=true`; lockfile SHAs become OS-dependent (the exact failure mode we're fixing) |

## Decision

Chosen: **Option A — LF-only universal**, because:

1. **Industry default.** Linux/macOS native; Git/GitHub default; web tooling default (Prettier `endOfLine: "lf"` since v2.0, EditorConfig default, ESLint `linebreak-style: unix`).
2. **Cross-OS byte-identity is load-bearing for AgDR-0007.** The paved-road emits skeletons whose SHAs end up in consumer `.paved-road.lock.json`. If those SHAs vary by emitting-OS, consumers on a different OS see false-positive `skip-local` entries — the exact failure mode this AgDR addresses (observed 6× in OLS-monorepo over the last ~10 days).
3. **Already partially baselined; the gap was enforcement.** Paved-road has `* text=auto eol=lf` in `.gitattributes`, but no fitness check → drifted to 79 CRLF files under Windows `autocrlf=true` history. The policy is the obvious next step.
4. **Windows `.bat`/`.cmd` are an edge case.** None present in current paved-road. If a consumer adds them, they get the documented per-file opt-in `*.bat text eol=crlf` in their own root `.gitattributes`. This AgDR explicitly preserves that affordance.

## Consequences

**Enforced (fitness function, tier-2):** `scripts/fitness/run-lf-as-universal-line-ending-policy.sh` runs `git ls-files templates/` and `file` on each tracked file, fails on any CRLF detection. Runs in CI on every PR.

**Consumer onboarding requirement:** Consumer repos on Windows MUST set `git config core.autocrlf input` (commit LF, no smudge to CRLF on checkout) — the `eol=lf` attribute alone is not enough if `autocrlf=true` writes CRLF on initial checkout. Captured in the consumer onboarding section of the paved-road README.

**spr engine note:** `writeFileSync(path, content, 'utf-8')` is binary write — no implicit EOL conversion. LF input ⇒ LF output. Verified in `src/commands/init.ts`. No engine change required.

**Migration trigger for existing consumers:** consumers with WT-CRLF files matching paved-road CRLF anomalies (cristallized into pre-AgDR-0190 lockfiles) will see one round of `skip-local` regression after regen until they `git config core.autocrlf input` + `git rm --cached -r . && git reset --hard`. Documented in the AgDR-0007 lockfile-refresh runbook.

**Trip-wires (when to revisit):**
- A consumer adopts a Windows-native build chain that mandates CRLF (e.g. legacy PowerShell signing requirements). Solution: per-file `.gitattributes` opt-in, not policy reversal.
- A vendored upstream insists on CRLF (rare). Same per-file opt-in.

## Baseline & Deviations

**Baseline:** [GitHub docs — Configuring Git to handle line endings](https://docs.github.com/en/get-started/getting-started-with-git/configuring-git-to-handle-line-endings) — **Accessed:** 2026-05-17
**Archived:** https://web.archive.org/web/20250226111417/https://docs.github.com/en/get-started/getting-started-with-git/configuring-git-to-handle-line-endings
**SourceTier:** vendor-docs
**Alignment:** Full
**Verified aspects:**
- **Repo storage:** LF-only via `.gitattributes * text=auto eol=lf` — matches GitHub doc's recommended baseline configuration.
- **Consumer working-copy:** `core.autocrlf=input` on Windows, default elsewhere — matches GitHub doc's "Per-repository settings" section.
- **Per-file overrides:** `*.bat text eol=crlf` / `*.png binary` documented affordance — matches GitHub doc's "End-of-line conversion" granular control example.

## Artifacts

- [Pro Git book §8.1.1 — `core.autocrlf`](https://git-scm.com/book/en/v2/Customizing-Git-Git-Configuration#_core_autocrlf)
- [GitHub docs — Configuring Git to handle line endings](https://docs.github.com/en/get-started/getting-started-with-git/configuring-git-to-handle-line-endings)
- [Prettier `endOfLine` option — default `"lf"` since v2.0](https://prettier.io/docs/options#end-of-line)
- [EditorConfig spec — `end_of_line` property](https://editorconfig.org/)
- [Linux kernel coding style — LF only](https://www.kernel.org/doc/html/latest/process/coding-style.html)
