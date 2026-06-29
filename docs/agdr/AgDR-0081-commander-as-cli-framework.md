---
id: AgDR-0081
timestamp: 2026-05-12T20:30:00Z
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

# Commander.js v14 + extra-typings as the canonical CLI framework

> In the context of a Node-based paved-road CLI bootstrapper (`spr`) needing a TS-friendly framework, where Commander.js v14 + extra-typings is Node CLI library, I decided Commander.js + extra-typings as CLI framework, to achieve typed sub-command parsing with minimal bundle, accepting Commander's imperative API vs declarative alternatives like oclif.

## Context

- The sensa paved-road CLI surface is **shallow**: 4-5 top-level subcommands maximum (`init`, `sync`, `verify`, `list`, possibly `override`), each with a small number of flags. No nested plugin trees, no extension marketplace, no IDE integration — just a bootstrapper-style CLI consumers run via `pnpm dlx`.
- The paved road stack is **TypeScript strict + ESM-only** (AgDR-0008 + Node LTS 22+ ESM modules + `type: "module"` in package.json). The CLI framework MUST work cleanly with `strict: true` + `noUncheckedIndexedAccess` + `verbatimModuleSyntax`.
- Distribution is **npm registry** (per Phase I.E discussion: consumer runs `pnpm dlx sensa-paved-road init`). Single npm package, no separate binary build.
- The team is **multi-platform Windows-native** (per AgDR-0151 just decision rationale). CLI framework MUST run identically on Windows/macOS/Linux without OS-specific footguns.
- Adopter signal at our tier: **shadcn/cli v4** (`shadcn-ui/ui` `packages/shadcn/package.json`) ships `commander ^14.0.0`. Verified live May 2026.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Commander.js v14 + `@commander-js/extra-typings` v0.5** | 402M weekly npm downloads (verified live May 2026 — absolute boring incumbent); 15+ years mature (since 2011); zero runtime dependencies; shadcn CLI v4 production adopter at our tier; TS-first companion via extra-typings (compile-time arg type inference); dual ESM/CJS; well-known to every JS dev (zero onboarding) | Doesn't bundle interactive prompts (must pair with `@clack/prompts` or `prompts` if needed later); plugin system is bring-your-own |
| oclif (Salesforce/Heroku) | Polished framework; built-in plugin system; scaffolded help/autocomplete; used by Heroku CLI, Salesforce CLI, npm-check-updates | ~300 KB bundle (vs ~25 KB for Commander); over-engineered for a 4-5 subcommand bootstrapper; opinionated directory structure forces a project shape we don't need; bus factor concentrated in Salesforce; not a fit for the shallow sensa paved-road CLI surface |
| Citty (UnJS / Nuxt ecosystem) | Modern TS-first; UnJS-coherent (Nuxt CLI, Nitro, magicast all use it); built-in consola colored output | Still at **0.2.2** after 3 years (no 1.0 release); ~700k weekly downloads vs 402M for Commander — small ecosystem; bus factor concentrated in UnJS core team; "modern not yet boring" per McKinley framework |
| yargs | Mature competitor to Commander | No edge over Commander in 2026 on any axis that matters; ~150M weekly DL (smaller); Commander has clearly won the JS CLI mindshare war; choosing yargs would burn a McKinley innovation token for no benefit |
| Pure Node 22+ `node:util.parseArgs` (stdlib stable) | Zero dep; built-in; modern Node | Would have to re-implement subcommand routing, help generation, validation, error formatting — reinvents Commander badly; loses the "boring incumbent" alignment benefit; ergonomic gap is significant for the 4-5 subcommand structure |
| Bespoke argv parser | Maximum control | Reinvents a solved problem; ships new bugs; non-boring per McKinley; opportunity cost vs writing actual CLI features |

## Decision

Chosen: **Commander.js v14 with `@commander-js/extra-typings` v0.5** as the canonical CLI framework for the paved-road bootstrapper tool, **because** (1) **boring incumbent absolu**: Commander has dominated JS CLI tooling since 2011 (15 years), with ~402M weekly npm downloads verified live May 2026 — there is no other JS CLI framework even in the same order of magnitude; (2) **direct adopter signal at our exact tier**: shadcn CLI v4 ships `commander ^14.0.0` (verified in `shadcn-ui/ui` `packages/shadcn/package.json` May 2026) — shadcn is the canonical example of a TypeScript-strict, ESM, npm-distributed paved-road-style CLI at the same scale we target; (3) **zero runtime dependencies**: aligns with the corpus-wide preference for low-deps tooling, no transitive footguns; (4) **TypeScript-strict native via extra-typings**: the official `@commander-js/extra-typings` companion package provides compile-time inference of argument types from `program.option`/`program.argument` declarations — works cleanly with our `noUncheckedIndexedAccess` + `verbatimModuleSyntax` tsconfig; (5) **right-sized for our surface**: the CLI is shallow (4-5 subcommands), oclif's plugin/scaffold-system overhead is wasted weight; (6) **mind-share at zero onboarding cost**: every JS dev has used Commander — no team learning tax; (7) **ESM-native** with dual CJS fallback for legacy consumers if ever needed. Interactive prompts remain a separate concern — `ols init` v1 ships args/flags only; if interactive mode becomes valuable later, pair with `@clack/prompts` (modern boring incumbent for CLI prompts, used by create-vite/create-next-app/shadcn) as a follow-up AgDR. **0 McKinley innovation tokens spent** — Commander is the universal boring choice; extra-typings is the official typings companion (same maintainer organization).

## Consequences

- All sensa paved-road CLI code is built on Commander.js v14 — no parallel adoption of oclif/yargs/citty/bespoke parsers without superseding this AgDR.
- `@commander-js/extra-typings` v0.5 is added as a regular runtime dep (it re-exports Commander's types with stricter inference; needs to be available at runtime).
- The CLI entrypoint lives at `bin/ols` (or whatever name the repo gets in Phase I.H rename), declared in `package.json` `bin` field.
- Subcommand handlers MUST be in separate files under `src/commands/<name>.ts` for clean Vitest unit-testability (deferred to Phase I.F.4).
- Help output uses Commander's auto-generation. Custom help formatters NOT introduced unless a concrete UX gap surfaces.
- Exit codes are explicit: `0` success, `1` runtime error, `2` user error (per POSIX convention; Commander supports this).
- Trip wires to **re-evaluate**:
 - (a) if the CLI surface grows beyond ~8 subcommands AND a plugin marketplace becomes warranted → reconsider oclif
 - (b) if Tanner Linsley's TanStack ecosystem ships a CLI sub-framework that becomes adopter-rich at our tier → reconsider
 - (c) if a credibly-boring zero-dep type-first alternative emerges that beats both Commander and extra-typings on TS DX without losing maturity → reconsider
 - (d) if Commander goes dormant (>12 months without release) → reopen
- `@clack/prompts` is the documented future pick for interactive prompts if/when needed (separate AgDR at adoption time, NOT v1).

### Anti-patterns explicitly forbidden

- Mixing CLI frameworks within the paved-road tool (single source of truth at the framework layer)
- Bypassing extra-typings to write loosely-typed `.option(...)` chains (defeats the TS-strict benefit)
- Embedding business logic in command handlers (handlers MUST delegate to library functions in `src/lib/` for testability)
- Building bespoke help formatters or argv parsers on top of Commander (use the framework's built-ins)
- Skipping `--help` testing on every command in CI (the auto-help IS the canonical user-facing surface)

## Baseline & Deviations

**Baseline:** [Commander.js official documentation (github.com/tj/commander.js)](https://github.com/tj/commander.js) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260514141217/https://github.com/tj/commander.js
**SourceTier:** community-repo
**Alignment:** Full

**Verified aspects:**
- Subcommand routing via `program.command('<name>').action(...)` adopted as documented (per [Commander commands](https://github.com/tj/commander.js#commands))
- Type-first arg inference via `@commander-js/extra-typings` adopted as documented (per [extra-typings README](https://github.com/commander-js/extra-typings))
- Auto-generated help via `program.helpOption` defaults adopted (per [Commander help](https://github.com/tj/commander.js#automated-help))

## Artifacts

- [tj/commander.js GitHub repository](https://github.com/tj/commander.js) — source, releases, 15-year project history
- [Commander.js on npm](https://www.npmjs.com/package/commander) — registry page (402M weekly downloads verified May 2026)
- [@commander-js/extra-typings on npm](https://www.npmjs.com/package/@commander-js/extra-typings) — official TS strict companion
- [commander-js/extra-typings GitHub repository](https://github.com/commander-js/extra-typings) — TS inference layer
- [shadcn-ui/ui packages/shadcn/package.json — production adopter at our tier (verified May 2026)](https://github.com/shadcn-ui/ui/blob/main/packages/shadcn/package.json)
- [npm downloads API endpoint used for weekly DL verification](https://api.npmjs.org/downloads/point/last-week/commander)
- [bundlephobia size report for commander](https://bundlephobia.com/package/commander)
- [oclif documentation (rejected alternative)](https://oclif.io/docs/introduction)
- [citty on npm (rejected alternative — still 0.2.2)](https://www.npmjs.com/package/citty)
- [Node 22 `util.parseArgs` stable since 22.0 (rejected alternative)](https://nodejs.org/api/util.html#utilparseargsconfig)
- Sister AgDR: [AgDR-0008 TypeScript strict as the language](AgDR-0008-typescript-strict-as-the-language.md) — strict TS constraint motivating extra-typings
- Sister AgDR: [AgDR-0009 Node.js LTS as canonical runtime](AgDR-0009-nodejs-lts-as-canonical-runtime.md) — Node 22+ ESM runtime
- Sister AgDR: [AgDR-0019 pnpm as package manager](AgDR-0019-pnpm-as-package-manager.md) — pnpm dlx distribution path
- Sister AgDR: [AgDR-0006 paved-road override mechanism](AgDR-0006-paved-road-override-mechanism.md) — the CLI behaviour spec this framework implements
