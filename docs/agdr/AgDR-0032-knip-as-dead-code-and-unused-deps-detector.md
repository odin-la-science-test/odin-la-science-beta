---
id: AgDR-0032
timestamp: 2026-05-09T19:00:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: ISC
license_osi: true
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/monorepo-base/package.json
    sha256: a47bdc52ef74f63f1939a81cc7f21b9adbdff382c1af50446e767c40f6714988
  - subject: code
    mechanism: script
    invocation: automated
    script: scripts/fitness/run-knip-as-dead-code-and-unused-deps-detector.sh
---

# `knip` (webpro-nl, ISC) as the canonical dead-code + unused-deps + unused-exports detector; ts-prune / depcheck / ts-unused-exports rejected

> In the context of a TypeScript paved-road needing automated dead-code and unused-deps detection beyond what ESLint provides, where knip is dead-code + unused-deps + unused-exports detector, I decided knip as detector, to achieve mechanical dead-code pruning during refactors, accepting knip's false positives on dynamic imports.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **`knip`** (webpro-nl, ISC) | One tool detects everything (files / exports / deps / devDeps / types / class members / enum members / duplicate / unlisted / unresolved); ~140k+ wk DL; first-class monorepo; plugins for Vite/NestJS/React/Prisma/Vitest; 0 tokens | Steeper config than depcheck for deps-only need |
| `ts-prune` (nadeesha) | Was once popular | **In maintenance mode**; README recommends migrating to knip |
| `depcheck` | MIT; mature; narrow focus | Deps-only — no exports, no files, no class members |
| `ts-unused-exports` | Lightweight | Niche; superseded |
| `unimported` | Once relevant | Orders of magnitude fewer downloads; superseded |
| TypeScript `noUnusedLocals` / `noUnusedParameters` (kept complementary) | Already on per AgDR-0008 | Intra-file only — doesn't see cross-file dead code |
| Do nothing | Zero overhead | Clash AgDR-0154 DRY/clean-code; fails AgDR-0156 verifier coverage |

## Decision

Adopt **`knip`** (ISC, webpro-nl) as the canonical dead-code + unused-deps + unused-exports detector, **because**:

1. It is the boring industry-default in 2026 — npm-trends shows it dwarfing every alternative.
2. It subsumes ts-prune + depcheck + ts-unused-exports + unimported in a single tool, reducing the boundary count.
3. It ships first-party plugins for Vite + NestJS + React + Prisma + Vitest — every framework already on this paved road has explicit knip support.
4. First-class monorepo / workspace mode aligns with AgDR-0020 + AgDR-0021 without additional glue.
5. Stays inside the already-committed lint + CI pipelines — zero new boundary token, zero new infra.

Operational configuration (plugin selection, ignore patterns for migrations/stories/scaffolding, monorepo workspace globs, severity thresholds) belongs in `knip.json` / `knip.ts` and is **out of scope for this AgDR**.

## Consequences

### Three-layer dead-code detection stack

| Layer | Scope | Tool | AgDR |
|---|---|---|---|
| **Intra-file** | unused locals / parameters inside a single file | TypeScript `noUnusedLocals` / `noUnusedParameters` | AgDR-0008 |
| **Cross-file fine-grained** | unused files / exports / deps / class+enum members / unresolved imports | **`knip`** | **AgDR-0032 (this)** |
| **Package-graph coarse-grained** | orphan modules / cyclic dependencies at the dep-graph level | `dependency-cruiser` | AgDR-0023 |

Complementary, not redundant — each layer has a scope the others cannot see.

### Tier-2 fitness function (per AgDR-0156)

`knip` runs in the Forgejo Actions lint workflow alongside ESLint, jscpd (AgDR-0029), dependency-cruiser (AgDR-0023), the config-linting trio (AgDR-0028), and size-limit (AgDR-0030). A finding fails the lint job; PR is blocked until the dead code is removed or explicitly justified via `knip.json` ignore-block with code-review-approved exemption (per AgDR-0155).

### Trip wires documented

- **Reopen depcheck as deps-only fallback** if knip plugins break for our exact stack and a quick swap is needed.
- **Reopen tool choice** if knip maintenance lapses (>6 months no commits) — successor would need to cover the same multi-axis scope.

### Token budget

McKinley innovation tokens spent: **0**. Single ISC devDep + single CI step inside already-committed AgDR-0107 / AgDR-0022 pipelines.

## Baseline & Deviations

**Baseline:** [knip documentation (knip.dev)](https://knip.dev/) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260429150830/https://knip.dev/
**SourceTier:** vendor-docs
**Alignment:** Full

**Verified aspects:**
- **One-tool subsumption:** knip docs explicitly position the tool as covering unused files / exports / deps / devDeps / types / class members / enum members / duplicate / unlisted / unresolved imports — adopted as the multi-axis verifier exactly as documented.
- **First-party plugins for our stack:** knip docs ship plugins for Vite, NestJS, React, Prisma, Vitest — all matching paved-road framework AgDRs and enabled as documented.
- **Workspace mode for pnpm monorepo:** knip docs prescribe workspace mode for monorepos — aligned with AgDR-0020 + AgDR-0021.
- **CI invocation pattern:** knip docs recommend running `pnpm exec knip` in CI as a lint-class fitness function — adopted in the lint workflow.
- **Config file location:** docs accept `knip.json` or `knip.ts` at repo root — used as documented.
- **Complementary positioning:** docs Comparison & Migration page explicitly explains knip subsumes ts-prune / depcheck / ts-unused-exports / unimported — used as the migration argument verbatim.

## Artifacts

- Config: `knip.json` (or `knip.ts`) at repo root
- CI workflow: `.forgejo/workflows/lint.yml` (extends with `pnpm exec knip` step)
- Three-layer verifier coverage maintained in AgDR-0156 fitness-functions umbrella table

External sources:

- [knip homepage (knip.dev)](https://knip.dev/)
- [knip GitHub (webpro-nl/knip)](https://github.com/webpro-nl/knip)
- [knip on npm](https://www.npmjs.com/package/knip)
- [knip — Comparison & Migration page](https://knip.dev/explanations/comparison-and-migration)
- [ts-prune GitHub (rejected — maintenance mode)](https://github.com/nadeesha/ts-prune)
- [depcheck (rejected as primary — deps-only)](https://github.com/depcheck/depcheck)
- [npm-trends — knip vs ts-prune vs unimported](https://npmtrends.com/knip-vs-ts-prune-vs-unimported)
