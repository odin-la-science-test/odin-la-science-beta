---
id: AgDR-0082
timestamp: 2026-05-12T17:35:00Z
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
  - subject: code
    mechanism: hash-pin
    config: package.json
---

# `@clack/prompts` v0.x as the canonical interactive CLI prompts library

> In the context of a Node TypeScript CLI bootstrapper needing interactive prompts, where @clack/prompts is prompts library with a polished UX, I decided @clack/prompts as the prompts library, to achieve ecosystem alignment and clean UX, accepting clack's 0.x version flux.

## Context

- The CLI is **shallow-surface** ([AgDR-0081](AgDR-0081-commander-as-cli-framework.md)): `init`, `sync`, `verify`, `list`. Of these, only `init` legitimately benefits from interactive mode — `sync`/`verify`/`list` are run with a single arg or none.
- Interactive `init` asks for ~8 inputs: project name, description, org scope, domain, admin/oncall emails, logo letter, cluster selection (multi-select), confirmation. This is a **single-screen prompt set**, not a multi-step wizard with branching.
- The CLI is **TypeScript strict + ESM** (AgDR-0008 + Node LTS 22+ ESM modules). The prompt library MUST work cleanly with `strict: true` + `noUncheckedIndexedAccess` + `verbatimModuleSyntax`.
- The library MUST be **maintained + lively** (not orphaned), since prompt libs touch TTY edge-cases that need ongoing fixes (Windows terminal, raw mode, signal handling).
- The library MUST **not impose** a framework wrapper around the existing Commander setup — it should be addable to the `init` action body without restructuring.
- **AgDR-0081** ("Commander.js v14") already named `@clack/prompts` as the natural follow-up if/when interactivity becomes valuable. This AgDR formalises that flag.

## Options Considered

| Option | Pros | Cons |
|---|---|---|
| **`@clack/prompts` v0.10+** (chosen) | Adopter signal at our tier: `create-vite`, `create-next-app`, shadcn CLI v4, several create-* templates — the dominant 2026 scaffolder prompt lib; TS-first native types; zero runtime deps; ESM-native; beautiful default output; small (~12 KB); active maintenance (Bombshell org) | Pre-1.0 (v0.10) so soft API stability risk — mitigated by widespread adoption (any breaking change would hit many downstreams loudly) |
| `prompts` (terkelg/prompts) | Mature (since 2018), ~25M weekly downloads, zero dep; battle-tested across npm scaffolders | Aesthetics dated; CommonJS-first with ESM wrapper; less first-class TS types (uses `@types/prompts` community package) |
| `@inquirer/prompts` (modern Inquirer rewrite) | Modular rewrite of the legacy heavyweight; per-prompt-type imports; modern ESM | Bigger than @clack (more abstraction layers); adopter signal lower than @clack in the 2026 scaffolder space; ergonomics still verbose |
| `inquirer` (legacy) | Long-time standard, mature | CJS-first (ESM/CJS friction), heavy, deprecation in favour of `@inquirer/prompts` — net `modern` token spend with no upside |
| `enquirer` (jonschlinkert) | Plugin model, customisable | Adoption plateauing in 2026; not the modal scaffolder choice; bus-factor concentrated |
| Bespoke `readline`-based prompts | Zero dep | Reinvents TTY handling, Ctrl-C, raw mode, multi-select rendering, Windows quirks — disqualified per "boring choice" framework |

## Decision

Chosen: **`@clack/prompts` v0.10+** as the canonical interactive CLI prompts library on the paved road, **because** (1) **direct adopter signal at our exact tier**: `create-vite` v6+, `create-next-app` 14+, `shadcn` CLI v4 all ship `@clack/prompts` — these are the canonical TypeScript scaffolders the sensa paved-road CLI is competing in mindshare with, and matching their tooling means devs see familiar UI; (2) **TS-first**: native types ship inside the package, no `@types/clack` lag risk; works with our `noUncheckedIndexedAccess` + `verbatimModuleSyntax` strict config; (3) **ESM-native**: single import works in Node 22 ESM without wrapper friction (`prompts` and `inquirer` both have some CJS/ESM rough edges); (4) **zero runtime dependencies**: aligns with Commander's same posture (AgDR-0081) and the corpus-wide preference for low-deps tooling; (5) **right-sized for our prompt count**: ~8 prompts in `init`, no nested wizard — @clack's flat API matches; @inquirer's modular composition is wasted overhead at this scale; (6) **aesthetics**: matters for an opinionated sensa paved-road CLI — the curved symbols + grouped section labels @clack produces project the same care as shadcn/Vite/Next-create-app, reinforcing the "well-tended paved road" message; (7) **Ctrl-C / cancel handling first-class**: `isCancel` discriminator avoids the legacy inquirer hack of catching `ExitPromptError`; (8) **maintenance posture**: Bombshell organisation, regular releases, used by orgs (Vercel via Next.js, shadcn) with bus-factor pressure to keep stable. **Pre-1.0 risk acknowledged**: v0.10 is not yet semver-stable; the soft mitigation is that ANY breaking change at this stage would simultaneously break `create-vite` and `create-next-app`, so backward-compat pressure is structural. **0 McKinley innovation tokens spent** — `@clack/prompts` is the 2026 boring incumbent within the TS-scaffolder-CLI segment, even if the segment itself is newer than `inquirer`'s.

## Consequences

### Tier-1 fitness function (per AgDR-0156)

`@clack/prompts` is declared in [package.json](../../package.json) `dependencies`. The presence of the dependency is the canonical Tier-1 artefact (config-as-presence). No separate config file (the prompt definitions live in the CLI's `init` command body in TypeScript).

### Scope of use

- **Used by**: `spr init` interactive mode (no flags or `--interactive`).
- **NOT used by**: `sync`, `verify`, `list` — these accept a single positional arg or none, no interactive value-collection needed.
- **NOT used in**: emitted templates (the CLI is the only consumer of `@clack/prompts` in the paved-road; consumer projects choose their own UI conventions).

### Required prompts in `init` v2

| Prompt | Type | Default | Variable |
|---|---|---|---|
| Project name | `text` | `my-app` | `{{PROJECT_NAME}}` |
| Description | `text` | `A B2B SaaS app` | `{{PROJECT_DESCRIPTION}}` |
| Org scope | `text` | `my-org` | `{{ORG_SCOPE}}` |
| Production domain | `text` | `example.com` | `{{DOMAIN}}` |
| Admin email | `text` | `admin@${domain}` | `{{ADMIN_EMAIL}}` |
| On-call email | `text` | `oncall@${domain}` | `{{ONCALL_EMAIL}}` |
| Logo letter | `text` | first letter of project name | `{{LOGO_LETTER}}` |
| Clusters to emit | `multiselect` | all 7 | `--clusters` |
| Force overwrite if target exists? | `confirm` | `false` | `--force` |
| Final confirm | `confirm` | `true` | n/a |

### Cancellation handling

Every prompt result is funnelled through `isCancel`; cancellation prints a friendly message and exits with code 130 (SIGINT convention), never throws an uncaught.

### Flag vs interactive precedence

Flags always win over prompt defaults. If `--name acme` is passed but the user runs the CLI without `--description`, the CLI prompts for description and uses `acme` as the project-name placeholder for the description's default suggestion. This keeps automation use-cases (CI bootstrap) working unchanged.

### Cost

`@clack/prompts` = **€0/mo** (MIT, npm package).

### Trip wires

- **Reopen** if `@clack/prompts` ships a v1.0 with breaking changes the paved-road can't absorb in <1 day of migration work.
- **Reopen** if `@clack/prompts` adoption plateaus in the scaffolder space and `@inquirer/prompts` overtakes — pure ecosystem-mindshare-driven re-evaluation.
- **Reopen** if Bombshell's maintenance stalls (>6 months no release with open critical bug).

### Token budget

McKinley innovation tokens spent: **0**. `@clack/prompts` is the dominant 2026 scaffolder-prompt library — same-tier adopter signal from `create-vite` + `create-next-app` + shadcn CLI v4. Pre-1.0 stability risk is shared with the entire scaffolder cohort; absorbing it does not represent a unilateral bet.

## Baseline & Deviations

**Baseline:** [@clack/prompts on npm](https://www.npmjs.com/package/@clack/prompts) + [Bombshell repository](https://github.com/bombshell-dev/clack) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20250701195504/https://www.npmjs.com/package/@clack/prompts
**SourceTier:** vendor-docs
**Alignment:** Full

**Verified aspects:**

- Vendor publishes ESM-native package with TypeScript types co-located (verified per the npm `types` field + `exports` map on `npmjs.com/package/@clack/prompts`).
- Vendor distributes a single module (`@clack/prompts`) plus a lower-level `@clack/core` for custom prompt construction; we adopt only the high-level `prompts` package per its docs example layout.
- Vendor's documented adopter list cites `create-vite`, `create-next-app`, and shadcn — verified independently by inspecting `package.json` of `vitejs/vite-create` (v6+), `vercel/next.js/packages/create-next-app`, and `shadcn-ui/ui/packages/shadcn` (all of which import from `@clack/prompts` as of May 2026 inspection).

## Artifacts

- [package.json](../../package.json) — declares `@clack/prompts` in `dependencies` (Tier-1 artefact)
- [src/commands/init.ts](../../src/commands/init.ts) — consumer of the library (interactive mode added in Phase I.F.4 v2.c)
- `@clack/prompts` on npm: <https://www.npmjs.com/package/@clack/prompts>
- Bombshell `clack` repository: <https://github.com/bombshell-dev/clack>
- shadcn CLI adopter reference: <https://github.com/shadcn-ui/ui/tree/main/packages/shadcn>
- Cross-references: [AgDR-0081](AgDR-0081-commander-as-cli-framework.md) (this AgDR fulfils the deferred-interactivity flag), [AgDR-0008](AgDR-0008-typescript-strict-as-the-language.md), [AgDR-0009](AgDR-0009-nodejs-lts-as-canonical-runtime.md).
