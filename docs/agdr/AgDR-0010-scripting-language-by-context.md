---
id: AgDR-0010
timestamp: 2026-05-13T20:15:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: not-applicable
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: code
    mechanism: checklist
    invocation: manual
    checklist: fragments/checklists/scripting-language-by-context.md
---

# Scripting language by context: bash for thin vendor wrappers, TypeScript for parse / mutate / cross-platform

> In the context of a paved-road mixing.sh/.ts/.mjs/.py scripts, I decided a five-criterion split — bash for thin vendor-CLI wrappers, TypeScript for JSON parse / FS mutation / cross-platform — matching ThoughtWorks Radar, to achieve per-context discipline, accepting migration of 5 fitness scripts + 1 ratchet to.ts.

## Context

- Phase I.F.5 (Y-statement above) produced an in-thread confusion where the same agent (myself) reproducibly mis-interpreted [AgDR-0008](AgDR-0008-typescript-strict-as-the-language.md) ("all paved-road source files use `.ts` / `.tsx`") as covering utility scripts, then over-corrected via [AgDR-0001](AgDR-0001-adopt-extended-agdr.md) ("`run-*.sh` placeholders") as a blanket sanction. Both interpretations are too broad. A neutral evidence-based research pass (sourced section below) returned a per-context split as the 2026 boring default.
- The boring 2026 evidence base, as compiled by the research pass:

 | Source | Stance |
 |---|---|
 | ThoughtWorks Technology Radar — [ShellCheck](https://www.thoughtworks.com/radar/tools/shellcheck) | Adopt — shell scripts retain a role; ShellCheck mitigates the arcane-syntax risk |
 | ThoughtWorks Technology Radar — [TypeScript](https://www.thoughtworks.com/radar/languages-and-frameworks/typescript) | Adopt — "sensible default" at scale |
 | ThoughtWorks Radar (cross-cutting) | No entry recommends migrating shell → TS wholesale; both stay in Adopt |
 | [David Sherret (Deno) GitNation 2025](https://gitnation.com/contents/replacing-shell-scripts-with-cross-platform-typescript) | TS for cross-platform scripting eliminates CI/local drift |
 | [Joyee Cheung — Node startup macOS 2025](https://joyeecheung.github.io/blog/2025/01/11/executable-loading-and-startup-performance-on-macos/) | Node cold start measured 30–50 ms; non-trivial when multiplied across many invocations |
 | [Lefthook vs Husky — PkgPulse 2026](https://www.pkgpulse.com/guides/husky-vs-lefthook-vs-lint-staged-git-hooks-nodejs-2026) | Lefthook ~10× faster than Husky for git hooks (bash + Go) |
 | [Turborepo docs](https://turborepo.dev/) + [google/zx README](https://github.com/google/zx) | Bash chaining `&&` is the wrong tool for build pipeline orchestration |
 | [sqlpey — sed -i portability](https://sqlpey.com/bash/sed-in-place-portability-fix/) + [tech-champion — cross-platform shell breakers](https://tech-champion.com/programming/write-cross-platform-shell-linux-vs-macos-differences-that-break-production/) | BSD vs GNU divergence is the top production breaker for shell scripts in 2025–26 |

- The evidence is **context-dependent**, not absolute. ThoughtWorks Radar's stance is load-bearing: neither tool is on Hold; neither is recommended for wholesale migration.

## Options Considered

| Option | Pros | Cons |
|---|---|---|
| **Per-context split with five sourced criteria (chosen)** | Aligned with ThoughtWorks Radar (no wholesale migration) + Joyee Cheung startup measure + David Sherret cross-platform argument + sqlpey/tech-champion portability evidence; each criterion is mechanically applicable per script | Per-script reviewer judgement still required for borderline cases |
| TypeScript everywhere (migrate the ~43 legacy + all future scripts) | Single mental model | Contradicts ThoughtWorks Radar; wastes Node startup × 43 scripts in CI; net-negative for thin vendor wrappers per Joyee Cheung; no published case study endorsing wholesale migration |
| Bash everywhere (revert `.ts` hooks) | Single mental model the other way | Contradicts [AgDR-0008](AgDR-0008-typescript-strict-as-the-language.md) spirit, [AgDR-0071](AgDR-0071-admin-processes-prisma-migrate-deploy-as-one-off-bullmq-scheduler-nestjs-standalone.md), [AgDR-0035](AgDR-0035-material-design-3-colors-via-build-time-generator.md); BSD vs GNU portability evidence; impossible to parse JSON natively without jq |
| Status quo ([AgDR-0001](AgDR-0001-adopt-extended-agdr.md) default `.sh`, ad-hoc `.ts` exceptions) | Zero AgDR work | Reproduced this very thread's confusion → recurring cost; the "default `.sh`" is documented too broad per criterion evidence above |

## Decision — five criteria

Adopted because the Y-statement above identifies ThoughtWorks Radar's dual-adopt stance (no wholesale migration recommendation) + Joyee Cheung 2025 Node startup measure + David Sherret cross-platform argument + sqlpey/tech-champion portability evidence as converging on a per-context split rather than a single language.

The five criteria are sourced and documented in detail in [`fragments/checklists/scripting-language-by-context.md`](../../fragments/checklists/scripting-language-by-context.md). Summary table:

| Criterion | Outcome | Load-bearing source |
|---|---|---|
| 1. Thin wrapper over a single vendor CLI (`pnpm exec X`, `gh X`, `pnpm dlx X`) — exit code is the result | **`.sh`** | Joyee Cheung 2025 Node cold-start ; ThoughtWorks ShellCheck Adopt ; CI runners ship bash + coreutils preinstalled |
| 2. Parses structured data (JSON / YAML / TOML) | **`.ts`** | David Sherret 2025 (Deno) ; Node native parse vs bash jq/yq shell-out portability |
| 3. Mutates FS with `sed`/`awk` cross-platform, or runs locally on Windows / macOS / Linux | **`.ts`** | sqlpey 2025-26 BSD vs GNU `sed -i` ; tech-champion CRLF + GNU/BSD shell breakers |
| 4. Orchestrates a build / test pipeline | **Neither — Turborepo / Just** | Turborepo docs ; google/zx README on bash chaining failure modes |
| 5. Git hook | **Match existing Husky stack**: logic `.ts`, entrypoint wrapper `.sh` | [AgDR-0013](AgDR-0013-husky-lint-staged-as-git-hooks-stack.md) Husky already pays Node startup ; Lefthook 10× faster but separate trip wire per PkgPulse 2026 |

### Application immédiate

| File | Before | After | Triggering criterion |
|---|---|---|---|
| `scripts/fitness/run-agents-md-authoring-discipline.sh` | `.sh` | **`.ts`** | (3) cross-OS-fragile `awk` block |
| `scripts/fitness/run-opencode-permission-baseline.sh` | `.sh` | **`.ts`** | (2) parses `opencode.json` |
| `scripts/fitness/run-opencode-budget-baseline.sh` | `.sh` | **`.ts`** | (2) parses `opencode.json` |
| `scripts/fitness/run-aibom-completeness.sh` | `.sh` | **`.ts`** | (2) parses `opencode.json` + `sbom/aibom.cdx.json` |
| `scripts/fitness/run-subagent-policy.sh` | `.sh` | **`.ts`** | (2) parses YAML frontmatter + JSON |
| 43 legacy `scripts/fitness/run-*.sh` | `.sh` | **`.sh`** unchanged | (1) thin vendor-CLI wrapper |
| `scripts/ratchet-agdr-pins.mjs` | `.mjs` | **`.ts`** | (3) mutates FS; consistent with [AgDR-0008](AgDR-0008-typescript-strict-as-the-language.md) (TS strict for non-tooling-config files) |
| `scripts/audit_pass1.py` | `.py` | **Evaluate**: delete if obsolete, else migrate `.ts` | No AgDR sanctions Python; one-shot audit |
| `scripts/audit/*.sh` (3) | `.sh` | **`.sh`** unchanged | (1) wrappers / one-shot single-machine |
| `scripts/git-hooks/check-agent-trailer.ts` | `.ts` | **`.ts`** unchanged | (5) Husky stack logic |
| `scripts/git-hooks/agdr-conformance.ts` | `.ts` | **`.ts`** unchanged | (5) Husky stack logic |
| `scripts/git-hooks/pre-commit-agdr-check.sh` | `.sh` | **`.sh`** unchanged | (5) Husky entrypoint wrapper convention |

## Consequences

- The Phase I.F.5 cluster gets corrected mechanically (5 fitness scripts migrated + 5 AgDR frontmatters updated to point at `.ts`).
- [AgDR-0001](AgDR-0001-adopt-extended-agdr.md) line 65 example gets a chirurgical rewrite-over to illustrate both `.sh` and `.ts` conventions, preventing future readers from over-generalising the default.
- The 43 legacy fitness wrappers remain `.sh` — they all match criterion 1 and benefit from the bash startup time advantage. No legacy migration churn.
- `scripts/ratchet-agdr-pins.mjs` is migrated to `.ts` (criterion 3, FS mutation).
- `scripts/audit_pass1.py` is flagged for evaluation — Python is not sanctioned by any AgDR; the script is either obsolete (delete) or worth migrating to `.ts` (criterion 3).
- The checklist file is the **canonical decision aid** for every future script PR. The decision is content judgement, not a fitness function — a Tier-3 verification per [AgDR-0156](AgDR-0156-architectural-fitness-functions-neal-ford.md).

### Trip wires

- **Reopen** if the team migrates from Husky to Lefthook — git-hook stack changes the criterion-5 outcome (Lefthook native bash, no Node startup, → `.sh` logic).
- **Reopen** if Node ships a meaningfully faster startup (target: under 10 ms cold start) — criterion 1 weakens, more scripts qualify for `.ts`.
- **Reopen** if ThoughtWorks Radar changes the stance on ShellCheck (Hold) or TypeScript (Hold for scripts specifically) — re-anchor the criteria.
- **Reopen** if the 43 legacy `.sh` wrappers measurably break for a Windows / macOS dev outside the devcontainer — criterion 1 narrows.

### Token budget

McKinley innovation tokens spent: **0**. Every criterion is sourced; the per-context split mirrors what major engineering blogs (Vercel, Deno, Google zx, ThoughtWorks Radar) describe as the 2026 default. No invention.

## Baseline & Deviations

**Baseline:** [ThoughtWorks Technology Radar — ShellCheck (Adopt)](https://www.thoughtworks.com/radar/tools/shellcheck) + [ThoughtWorks Technology Radar — TypeScript (Adopt)](https://www.thoughtworks.com/radar/languages-and-frameworks/typescript) + [David Sherret Deno team GitNation 2025](https://gitnation.com/contents/replacing-shell-scripts-with-cross-platform-typescript) + [Joyee Cheung Node startup measure 2025](https://joyeecheung.github.io/blog/2025/01/11/executable-loading-and-startup-performance-on-macos/) — **Accessed:** 2026-05-13
**Archived:** https://web.archive.org/web/20251211002414/https://www.thoughtworks.com/radar/tools/shellcheck
**SourceTier:** vendor-docs
**Alignment:** Full

**Verified aspects:**

- ThoughtWorks Radar maintains both ShellCheck and TypeScript in Adopt with no wholesale migration recommendation — matches the per-context split exactly.
- Joyee Cheung's 30-50 ms Node cold-start measure is the load-bearing data point for criterion 1 (thin wrappers stay `.sh`).
- David Sherret's Deno talk identifies cross-platform `sed`/`awk` portability as the specific cross-OS failure mode that drives criteria 2 and 3 — verbatim referenced.

## Artifacts

- [fragments/checklists/scripting-language-by-context.md](../../fragments/checklists/scripting-language-by-context.md) — Tier-3 checklist (canonical decision aid)
- ThoughtWorks Radar — ShellCheck: <https://www.thoughtworks.com/radar/tools/shellcheck>
- ThoughtWorks Radar — TypeScript: <https://www.thoughtworks.com/radar/languages-and-frameworks/typescript>
- David Sherret (Deno) — Replacing Shell Scripts with Cross-Platform TypeScript: <https://gitnation.com/contents/replacing-shell-scripts-with-cross-platform-typescript>
- Joyee Cheung — Node startup performance on macOS (2025): <https://joyeecheung.github.io/blog/2025/01/11/executable-loading-and-startup-performance-on-macos/>
- Husky vs Lefthook 2026 (PkgPulse): <https://www.pkgpulse.com/guides/husky-vs-lefthook-vs-lint-staged-git-hooks-nodejs-2026>
- sqlpey — sed -i portability: <https://sqlpey.com/bash/sed-in-place-portability-fix/>
- tech-champion — cross-platform shell breakers: <https://tech-champion.com/programming/write-cross-platform-shell-linux-vs-macos-differences-that-break-production/>
- Turborepo docs: <https://turborepo.dev/>
- google/zx README: <https://github.com/google/zx>
- tsx shell-scripts docs: <https://tsx.is/shell-scripts> <!-- # agdr-skip-url-check -->
- Cross-references: [AgDR-0001](AgDR-0001-adopt-extended-agdr.md), [AgDR-0008](AgDR-0008-typescript-strict-as-the-language.md), [AgDR-0009](AgDR-0009-nodejs-lts-as-canonical-runtime.md), [AgDR-0013](AgDR-0013-husky-lint-staged-as-git-hooks-stack.md), [AgDR-0071](AgDR-0071-admin-processes-prisma-migrate-deploy-as-one-off-bullmq-scheduler-nestjs-standalone.md), [AgDR-0035](AgDR-0035-material-design-3-colors-via-build-time-generator.md), [AgDR-0156](AgDR-0156-architectural-fitness-functions-neal-ford.md), [AgDR-0022](AgDR-0022-turborepo-as-monorepo-task-runner-with-ducktors-self-hosted-remote-cache.md), [AgDR-0151](AgDR-0151-just-as-root-task-runner.md), [AgDR-0159](AgDR-0159-agents-md-authoring-discipline.md), [AgDR-0162](AgDR-0162-ai-agent-tool-permission-baseline.md), [AgDR-0164](AgDR-0164-ai-agent-budget-guardrails.md), [AgDR-0165](AgDR-0165-aibom-mcp-plugin-model-provenance.md), [AgDR-0167](AgDR-0167-single-agent-default-with-bounded-sub-agent-delegation.md).
