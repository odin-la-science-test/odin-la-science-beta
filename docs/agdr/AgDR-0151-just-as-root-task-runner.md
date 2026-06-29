---
id: AgDR-0151
timestamp: 2026-05-12T17:00:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: CC0-1.0
license_osi: true
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/monorepo-base/justfile
    sha256: e762251a789319a3caa0365fccf315ed98e0c5b058af915f79ec75c05138b9a5
---

# just as the root-level task runner (cross-cutting infra orchestration)

> In the context of a paved-road needing a cross-cutting infra task runner, I decided just as the root task runner, to achieve infra-orchestration outside the JS workspace, accepting one more binary in dev toolchain.

## Context

- Three orthogonal categories of dev-loop commands exist in a B2B SaaS paved road and they fit different tools:
 1. **In-package commands** (build, test, lint a single package) → `pnpm <script>` per package (covered by [AgDR-0019](AgDR-0019-pnpm-as-package-manager.md))
 2. **Cached per-package pipelines** (build/test/lint across packages with caching) → `turbo run <task>` (covered by [AgDR-0022](AgDR-0022-turborepo-as-monorepo-task-runner-with-ducktors-self-hosted-remote-cache.md))
 3. **Cross-cutting infra orchestration** (start Docker Compose stack, reset local DB, kill ports, follow combined logs, open tunnels) → THIS AgDR — no tool yet selected
- Layer 3 commands typically shell out to several tools in sequence (`docker compose`, `pnpm -F`, `turbo run`, `prisma`, custom scripts) and benefit from named recipes, deps, and discoverability that a flat `package.json` `scripts: {}` block does not give.
- The paved road target multi-platform team includes **Windows-native devs** (not WSL-only). This is a hard constraint and rules out tools that work only via WSL/MSYS2/cygwin or that have weak PowerShell stories.
- OLS reference uses a `Makefile` at the infra root with targets `dev / infra / stop / reset / kill-ports / logs / test`. The pattern is right but Make is structurally Windows-hostile for a Windows-native paved road.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **`just` (casey/just)** | First-class Windows-native via `set windows-shell := ["pwsh",...]` (official docs); single Rust static binary (scoop / winget / brew / cargo / apt); built-in `just --list` discoverability with docstrings and groups; deps between recipes; ≥28k GitHub stars; CC0-1.0 public-domain; recipes resemble Makefile syntax without tab-only indentation | One extra single-file binary install step; recipes are mostly thin wrappers around shell calls so the syntax sugar is limited |
| GNU Make / Makefile | Boring incumbent on Linux/macOS; ubiquitous | Not Windows-native (needs MSYS2 / Git-Bash / Chocolatey-make / WSL); hard-coded `/bin/sh` semantics; tab-only indentation clashes with `.editorconfig`; no native `--list`; PowerShell footguns documented |
| pnpm scripts in root `package.json` | Zero new install — pnpm already adopted | No variables, no inter-task deps, no PowerShell-vs-sh abstraction; `&&`-soup beyond 5 commands; no discoverability beyond a flat `scripts: {}` block; quoting nightmares on Windows |
| mise tasks | Already adopted for tool versions ([AgDR-0150](AgDR-0150-devcontainer-and-mise-as-reproducible-dev-environment.md)) | Windows status remains "basic / via shims" per [jdx/mise#66](https://github.com/jdx/mise/discussions/66) (last substantive update 2024-08); PowerShell task execution not native; keep mise for tool versions, do NOT overload it as the task runner |
| devbox tasks | Composable env + tasks | Nix on Windows = WSL-only; disqualifying for Windows-native constraint |
| Task (go-task/task) | Cross-platform Go binary; YAML tasks | YAML-as-DSL more verbose than just's recipe syntax; smaller adoption tier; no clear advantage over just on any dimension that matters here |
| Custom bash/PowerShell scripts | Maximum control | Reinvents per-project what just standardizes; no discoverability; bus factor of the author |

## Decision

Chosen: **`just` (casey/just) as the layer-3 root task runner**, because (1) it is the **only candidate that delivers genuine Windows-native PowerShell support** — `set windows-shell := ["pwsh", "-NoLogo", "-Command"]` is officially documented and recipes work without WSL/MSYS2 dependency, which the paved-road Windows-native constraint demands; (2) it provides **built-in discoverability** via `just --list` with docstrings and groups — critical for a multi-dev + AI-agent team onboarding cleanly; (3) it offers **task dependencies** (`recipe-name: dep1 dep2`) and parameter passing that pnpm scripts cannot express without ugly `&&`-chains; (4) it ships as a **single static Rust binary** available in every package manager the paved road already uses (scoop on Windows, brew on macOS, cargo / apt / dnf on Linux, mise plugin) so install is one line on each platform; (5) it is **boring within the cross-platform single-binary task-runner segment** (≥28k stars, mature since 2016, broad ecosystem adopters), even though Make remains the absolute boring incumbent — Make is structurally Windows-hostile so it doesn't satisfy the hard constraint, and adopting just is the same "boring within the segment we can actually use" reasoning that [AgDR-0138](AgDR-0138-semgrep-ce-as-sast-tool.md) (Semgrep CE) and [AgDR-0090](AgDR-0090-seaweedfs-as-s3-compatible-object-storage.md) (SeaweedFS) applied; (6) it **does not overlap** with the other two layers: pnpm scripts remain the in-package primitive (AgDR-0019), `turbo run` remains the cached per-package pipeliner (AgDR-0022), and mise remains the tool-version manager (AgDR-0150) — `just` only owns cross-cutting infra orchestration. 0 McKinley innovation tokens spent (boring within the segment + zero overlap with already-adopted layers).

## Consequences

- A `justfile` at the repo root is the canonical entrypoint for cross-cutting dev commands. All paved-road projects MUST ship one.
- The first line of every paved-road `justfile` is `set windows-shell := ["pwsh", "-NoLogo", "-Command"]` so Windows devs get PowerShell natively. Recipes that must run sh-only commands use a per-recipe shebang line (`#!/usr/bin/env bash`).
- Recipes ARE thin wrappers — they SHOULD shell out to `docker compose`, `pnpm -F <pkg>`, `turbo run <task>`, or short scripts under `scripts/`. They MUST NOT replicate logic already owned by Turbo or pnpm.
- New devs run `just --list` as the first onboarding step to discover available commands; every recipe carries a `# docstring` rendered in the list.
- Trip wires to **re-evaluate**: (a) if casey adopts a non-OSS posture (CC0-1.0 change), (b) if Windows-native team becomes WSL-only (Make becomes acceptable again), (c) if a credibly-boring zero-install alternative emerges that beats `just` on Windows-native + discoverability.
- mise remains in scope per AgDR-0150 for tool versions, but **mise tasks** are NOT promoted to canonical — overlap explicitly forbidden. If mise's Windows tasks story matures (PowerShell-native), this AgDR may be revisited.

### Anti-patterns explicitly forbidden

- Mixing root task runners (`justfile` + `Makefile` in the same repo) — single source of truth at layer 3.
- Replicating Turbo tasks inside `just` recipes (defeats Turbo's caching).
- Embedding multi-line shell logic inline in `just` recipes when a script in `scripts/` is clearer — keep recipes ≤5 lines, extract longer logic.
- Using `just` for per-package commands (use `pnpm -F` instead — that's layer 1).

## Baseline & Deviations

**Baseline:** [just official documentation (just.systems/man/en)](https://just.systems/man/en/) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260503170508/https://just.systems/man/en/
**SourceTier:** vendor-docs
**Alignment:** Full

**Verified aspects:**
- `set windows-shell` directive used as documented for cross-platform recipes (per [Settings reference](https://just.systems/man/en/settings.html))
- `just --list` discoverability with docstrings and `[group]` annotations adopted as the onboarding entrypoint (per [Listing Recipes](https://just.systems/man/en/listing-available-recipes.html))
- Recipe dependencies via `recipe-name: dep1 dep2` syntax (per [Dependencies](https://just.systems/man/en/dependencies.html))

## Artifacts

- [just official documentation (just.systems)](https://just.systems/man/en/) — primary baseline reference
- [casey/just GitHub repository](https://github.com/casey/just) — source, releases, issue tracker
- [just installation page (covers scoop, winget, brew, cargo, apt, mise)](https://just.systems/man/en/packages.html)
- [just Settings reference — windows-shell directive](https://just.systems/man/en/settings.html#windows-shell)
- [jdx/mise discussion #66 — Windows native support status (rejection rationale)](https://github.com/jdx/mise/discussions/66)
- [Earthly blog — Makefiles on Windows pain points (rejection rationale for Make)](https://earthly.dev/blog/makefiles-on-windows/)
- Sister AgDR layer 1: [AgDR-0019 pnpm as package manager](AgDR-0019-pnpm-as-package-manager.md)
- Sister AgDR layer 2: [AgDR-0022 Turborepo as monorepo task runner](AgDR-0022-turborepo-as-monorepo-task-runner-with-ducktors-self-hosted-remote-cache.md)
- Sister AgDR (tool versions, NOT task runner): [AgDR-0150 devcontainer + mise reproducible dev env](AgDR-0150-devcontainer-and-mise-as-reproducible-dev-environment.md)
- OLS reference: "Dev Environment" section — OLS uses Makefile, paved road replaces with just for Windows-native constraint
