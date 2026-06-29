---
id: AgDR-0150
timestamp: 2026-05-09T19:45:00Z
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
  - subject: process
    mechanism: runbook
    invocation: manual
    runbook: fragments/runbooks/devcontainer-and-mise-as-reproducible-dev-environment.md
---

# `.devcontainer/devcontainer.json` (Microsoft spec) + `mise` (jdx, Rust) as the reproducible dev environment stack — Nix / devenv / asdf / DIY rejected

> In the context of a paved-road needing a reproducible dev environment across machines, where.devcontainer plus mise is dev-env stack with broad IDE + tool-version support, I decided devcontainer + mise as the reproducible dev environment, to achieve consistent local dev across contributors, accepting devcontainer's Docker dependency.

## Options Considered

### Full env spec (container + workspace + IDE)

| Option | Pros | Cons |
|--------|------|------|
| **`.devcontainer/devcontainer.json`** (Microsoft spec, MIT) | Open industry spec ([containers.dev](https://containers.dev)); VS Code + Cursor + Codespaces + JetBrains Gateway + Ona; Features ecosystem; references existing docker-compose.yml; 0 tokens | Spec stewardship by Microsoft (mitigated by open MIT) |
| devenv.sh (Cachix, Nix) | Reproducible Nix env; v2.0 with C-FFI backend; auto-generates devcontainer.json | Nix learning curve = real backlash risk per devenv's own blog; not boring |
| Plain Nix / nix-shell | Maximum determinism | Same Nix curve, more bare-bones |
| GitHub Codespaces (required) | Zero-install for devs | Paid SaaS; clash AgDR-0003 if required (kept as optional) |
| IDE workspace settings only | Lightweight | IDE-specific; doesn't reproduce env outside IDE |
| Docker Compose + README baseline | Already in place | Outgrown once AI agents enter |

### Version pinning (Node / pnpm / etc.)

| Option | Pros | Cons |
|--------|------|------|
| **`mise`** (jdx, Rust, MIT) | Rust performance; ~950 tools; `.mise.toml` + task runner + env vars; works inside or outside container | Newer than asdf but well-adopted in 2026 |
| asdf | Mature | Legacy; mise is the successor |
| devcontainer Features only | Single tool ownership | Per-tool versioning is friction in Features model |

### "Do nothing" baseline

| Option | Pros | Cons |
|--------|------|------|
| Manual setup + README | Zero infra | Compound onboarding cost; AI-agent friction |

## Decision

Adopt **`.devcontainer/devcontainer.json` (Microsoft MIT) + `mise` (jdx, Rust MIT)** as the reproducible dev environment stack, **because**:

1. `devcontainer.json` is the industry standard for "open folder and dev env is ready" — supported natively by VS Code + Cursor + Codespaces + JetBrains Gateway + Ona on a single open MIT spec, zero IDE lock-in.
2. `dockerComposeFile` directive lets devcontainer reference the AgDR-0100 `docker-compose.yml` directly — services (Postgres, Valkey) are defined ONCE.
3. `mise` covers the tool-version-pinning slice that devcontainer Features handle awkwardly — `.mise.toml` is a single source of truth that also works for devs running outside the container (hybrid workflows).
4. Both tools are MIT, free-self-host, and stay within the already-committed Docker ecosystem.

Operational configuration (concrete Features list, `postCreateCommand`, IDE extensions, port forwarding, `.mise.toml` tool versions and tasks) belongs in `.devcontainer/devcontainer.json` + `.mise.toml` and is **out of scope for this AgDR**.

## Consequences

### Two-tool complementary scope split

| Scope | Tool | Why |
|---|---|---|
| Container + workspace + IDE spec | **devcontainer.json** | Full env reproducibility, IDE-agnostic |
| Tool / version pinning | **mise** | Inside + outside container, single source of truth |

### Codespaces is OPTIONAL

GitHub Codespaces rides the same devcontainer.json spec. The paved road allows devs to optionally open the repo in Codespaces (free tier for eligible repos) but does NOT require it. Self-hosted dev (laptop + Docker Desktop / OrbStack / Colima) is the default path; Codespaces is an off-site convenience.

### Tier-4 fitness function (per AgDR-0156)

This AgDR is process-only — verification = "does the file exist and conform to spec". Not a Tier-1/2/3 mechanical verifier of a separate AgDR-documented architectural property.

### Cohesion with prior AgDRs

| Prior AgDR | How AgDR-0150 supports it |
|---|---|
| AgDR-0099 (Docker) | devcontainer runs on Docker |
| AgDR-0100 (Docker Compose) | `dockerComposeFile` references the existing compose file |
| AgDR-0009 (Node LTS) | `mise` pins Node LTS version |
| AgDR-0020 (pnpm workspaces) | `mise` pins pnpm version; container has pnpm pre-installed |
| AgDR-0157 (OpenCode AI agent) | reproducible env reduces agent onboarding friction |

### Trip wires documented

- **Reopen devenv/Nix** if team grows past ~10 devs AND a serious Nix champion commits to onboarding.
- **Reopen mise** if asdf-rebirth or a new Rust tool eclipses it.
- **Reopen devcontainer stewardship** if Microsoft materially changes the open-spec posture.
- **Reopen Codespaces** to "required" if free-tier limits change or self-hosted dev becomes a friction point.

### Token budget

McKinley innovation tokens spent: **0**. Both MIT, both inside the already-committed Docker ecosystem; cohesive with AgDR-0099/0030.

## Baseline & Deviations

**Baseline:** [Dev Container specification (containers.dev)](https://containers.dev/) + [`mise` documentation (mise.jdx.dev)](https://mise.jdx.dev/) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260514140944/https://containers.dev/
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Tool/version pinning | devcontainer Features ecosystem documents installing Node, pnpm, etc. via Features (`ghcr.io/devcontainers/features/node`) | `mise` via `.mise.toml` at repo root (hybrid: inside container AND on host) | Features per-tool versioning is friction inside the JSON manifest; `mise` is a single source of truth that works in hybrid host+container workflows |
| Container definition | spec accepts standalone `Dockerfile`, `image`, or `dockerComposeFile` | `dockerComposeFile` pointing at the existing AgDR-0100 `docker-compose.yml` plus a `workspace` service | Services (Postgres, Valkey) defined ONCE per AgDR-0100; avoids duplication |
| Codespaces posture | spec is platform-neutral; GitHub docs encourage Codespaces adoption | Codespaces is OPTIONAL on the paved road, not REQUIRED | AgDR-0003 free-self-host preference; self-hosted laptop dev is the default path, Codespaces is an off-site convenience |

## Artifacts

- Devcontainer spec: `.devcontainer/devcontainer.json` (references `docker-compose.yml` via `dockerComposeFile`)
- Tool versions: `.mise.toml` at repo root (Node LTS per AgDR-0009 + pnpm + any other CLI tooling)
- Onboarding doc: `CONTRIBUTING.md` or `README.md` § "Dev setup" pointing at devcontainer + mise

External sources:

- [containers.dev (devcontainer spec homepage)](https://containers.dev/)
- [containers.dev/features (Features ecosystem)](https://containers.dev/features)
- [containers.dev/supporting (IDE / platform support matrix)](https://containers.dev/supporting)
- [containers.dev/implementors/json_reference (spec reference)](https://containers.dev/implementors/json_reference/)
- [VS Code Dev Containers docs](https://code.visualstudio.com/docs/devcontainers/containers)
- [mise homepage](https://mise.jdx.dev/)
- [mise GitHub (jdx/mise)](https://github.com/jdx/mise)
- [mise dev-tools docs](https://mise.jdx.dev/dev-tools/)
- [devenv.sh (rejected as too steep)](https://devenv.sh/)
- [devenv Codespaces / devcontainer integration (composes-not-replaces evidence)](https://devenv.sh/integrations/codespaces-devcontainer/)
