---
id: AgDR-0007
timestamp: 2026-05-12T17:30:00Z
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
    config: src/lockfile.ts
---

# `.paved-road.lock.json` v1 as the canonical lockfile format binding consumer project to paved-road emit history

> In the context of a paved-road CLI emitting templates into consumer projects with a `sync` reconciliation, I decided `.paved-road.lock.json` v1 at consumer root recording per-file emit metadata + a `mode` (managed / scaffold-once / merge), to drive sync by declared ownership rather than SHA-drift guesswork, accepting one more committed file per init/sync.

## Context

- The CLI's `sync` subcommand ([AgDR-0081](AgDR-0081-commander-as-cli-framework.md) deferred surface) needs to answer "for this file: did the user edit it locally? did the upstream template evolve?" — both signals are needed for the 4-quadrant logic (in-sync / safe-update / skip-local / conflict).
- A 3-way merge (used in the conflict quadrant) needs a BASE — the substituted content as it was at emit time. Without a lockfile recording the variables + paved-road commit, BASE cannot be reconstructed.
- The format must be **human-inspectable** (consumer devs will see it in PR diffs every time they sync) and **git-friendly** (stable ordering, no embedded binary blobs).
- The lockfile lives **only in the consumer project**, never in the paved-road repo itself. The paved-road repo owns the **schema** (TypeScript types in `src/lockfile.ts`).
- Reconstructing BASE for 3-way merge requires both the variables used at emit and the source template at the emit-time SHA — so the lockfile must store both `variables` and `templateSha256AtEmit` per file, plus a `pavedRoadCommit` anchor so `git show <commit>:<templatePath>` retrieves the historical source.
- Forward compatibility: future paved-road versions may add fields (e.g. `verification_script_sha256` per AgDR-0156 §2a out-of-scope item). The format must support additive evolution without breaking old consumers.

## Options Considered

| Option | Pros | Cons |
|---|---|---|
| **Single JSON file `.paved-road.lock.json` v1** (chosen) | Human-inspectable; git-friendly diffs; stdlib `JSON.parse` (zero dep); single discoverable artefact; explicit version field gates migration | One more file in the consumer's repo root |
| Inline header comment in each emitted file (`// spr: <sha>`) | No new file | Comment syntax varies per language (TS / YAML / JSON / Caddyfile / SQL — JSON has no comment syntax); ugly in production code; hard to query programmatically; doesn't fit non-text artefacts |
| Separate metadata file per emitted file (`<file>.paved-road.json` sidecar) | Granular, file-scoped | Doubles file count in the consumer's repo (~80 emitted files → ~160 files); noisy in directory listings |
| Embed in consumer `package.json` (`"pavedRoad": {... }`) | One less file | Pollutes `package.json` (already crowded); doesn't fit non-Node consumers if scope widens; pavedRoad data has no semantic relation to npm metadata |
| Hidden `.paved-road/` directory with multiple files (commits.json, files/ subtree, etc.) | More flexible / extensible | Over-engineered for ~80 files; harder to inspect in PR diffs; YAGNI |
| TOML / YAML format | Subjectively prettier (no quotes around keys) | Adds a parser dependency (`yaml`, `@iarna/toml`); JSON is stdlib + universal; not the boring incumbent for tool lockfiles (pnpm-lock.yaml exists but `package-lock.json` and `bun.lockb` and `Cargo.lock` use JSON or binary, not YAML) |

## Decision

Chosen: **single JSON file `.paved-road.lock.json` v1 at consumer project root**, because (1) **stdlib zero-dep parsing**: Node's `JSON.parse` handles it without adding a parser dependency to the CLI (and to consumers if they want to validate locally); (2) **lockfile-format-as-paved-road-pattern**: the entire JS toolchain stores lockfiles at project root (`package-lock.json`, `pnpm-lock.yaml`, `bun.lockb`, `yarn.lock`, `.nvmrc`) — single-file at root is the universal boring pattern; (3) **inspectable in PR diffs**: a single JSON with sorted keys produces minimal noise, devs see what sync changed at a glance; (4) **explicit version field**: `version: 1` gates any future format migration — the CLI refuses to operate on unknown versions and surfaces the version mismatch with a clear error rather than silently reading garbage; (5) **single artefact = single source of truth**: separate per-file metadata or comment-in-file approaches scatter the state, making the 3-way merge logic harder to reason about; (6) **extensibility without breakage**: additive field changes (new optional keys per file, new top-level keys) are backward-compatible JSON; structural changes (renames, reshapes) force a version bump + migration code in the CLI, with the policy documented here. 0 McKinley innovation tokens spent — JSON at project root is the boring incumbent for tool lockfiles since at least npm's `package-lock.json` in 2017.

## Consequences

### Schema (version 1)

```ts
interface Lockfile {
 version: 1; // gate for migration policy
 emittedAt: string; // ISO-8601, UTC
 pavedRoadCommit: string | undefined; // git HEAD of paved-road at emit time, when resolvable
 variables: Record<string, string>; // {{KEY}} substitution values used at emit
 clusters: string[]; // accumulated across init/sync runs
 files: Record<string, LockedFile>; // target-relative POSIX path → metadata
}

type FileMode = 'managed' | 'scaffold-once' | 'merge';

interface LockedFile {
 templatePath: string; // paved-road-relative, e.g. "templates/monorepo-base/package.json"
 agdrId: string | undefined; // owning AgDR if any (R30 anchor)
 templateSha256AtEmit: string; // SHA-256 of source template bytes at emit
 emittedSha256: string; // SHA-256 of substituted output written to target
 mode?: FileMode; // ownership (see §"Ownership model"); absent ⇒ classified by path
}
```

Canonical TypeScript definition lives in [src/lockfile.ts](../../src/lockfile.ts) — that file is the AgDR's `verification_config:` artefact under R30.

### Ownership model (file modes)

`sync` reconciles each file by its **declared `mode`**, not by guessing intent from SHA drift — which otherwise conflates a *pure template artifact that drifted* (a bug) with a *consumer file legitimately customised* (expected). Grounded in [projen's file model](https://projen.io/docs/custom/custom-projects/): managed files are read-only artifacts regenerated on synth; `SampleFile` content is generated once then developer-owned.

**Per [AgDR-0223](AgDR-0223-paved-road-file-delivery-model.md) the default is `managed`** (generic content overwritten on sync → forced to live in spr, drift structurally impossible). `merge` is **no longer the default**: it is an explicit, **PO-gated per-file opt-in** ([copier](https://copier.readthedocs.io/)-style 3-way) reserved for shared files with **no native override mechanism**. Customisation otherwise goes through a native override layer (`compose.override`, `extends`, `*.local`, AgDR-0006/0159) or generation — never by hand-editing a `managed` file.

| Mode | Meaning | Sync behaviour | Classifier policy (examples) |
|---|---|---|---|
| `managed` **(default)** | pure paved-road artifact, read-only for the consumer | reconcile to current template; **local drift discarded** (never skip-local/conflict) | **everything not `scaffold-once`** — agent surface (`.opencode/**`, `.claude/**`), `scripts/fitness/**`, `docs/agdr/**`, and all generic config (root dotfiles, manifests, CI, deploy compose…) |
| `scaffold-once` | starter content emitted once, then consumer-owned | **never** push template updates after init | `apps/*/src/**`, `**/prisma/{schema.prisma,seed,migrations/}` |
| `merge` | shared file with **no native override** — last-resort exception | 4-quadrant 3-way (`git merge-file`) | **none — never auto-classified**; set explicitly per-file in the lockfile, PO-gated ([AgDR-0223](AgDR-0223-paved-road-file-delivery-model.md)) |

The classification is **policy** (which paths are pure artifacts vs consumer-owned), centralised in [src/file-modes.ts](../../src/file-modes.ts) and applied at emit. Consumer customisation of `managed`/`scaffold-once` surfaces belongs in dedicated `*.local`/override files (AgDR-0006/0159) — keeping template-owned files pure so drift detection stays precise. Backward-compatible: lockfiles emitted before `mode` existed are classified on the fly by path at sync time, so existing consumers get the model without re-emitting.

### Version migration policy

- **Additive changes** (new optional fields, new keys in `LockedFile`): NOT a version bump. Old CLI ignores the new fields; new CLI reads them when present. Backward + forward compatible.
- **Structural changes** (rename a field, change the meaning of an existing field, restructure `files` shape): MUST bump the `version` integer. The CLI ships a migrator that reads the prior version and rewrites to the new shape. The migrator preserves the AgDR-history relationship.
- **Reading an unknown future version**: the CLI refuses (`Refusing to operate on.paved-road.lock.json version N — this CLI only supports up to version M`) with a clear upgrade hint.
- **No silent downgrade**: a newer-CLI-written lockfile is never downgraded to satisfy an older CLI. The user upgrades the CLI.

### Lockfile sorting

The `files` map is serialised with **keys sorted lexicographically** before write — produces stable PR diffs across runs. `clusters` is sorted + deduped.

### Privacy / secrets

- `variables` may contain values like `{{PROD_VPS_IP}}` or `{{ADMIN_EMAIL}}` that consumers might consider sensitive.
- The lockfile lives in the consumer's repo and inherits the repo's secrecy posture.
- **CLI policy**: do not log `variables` values during normal operation; do not transmit the lockfile to any external endpoint. The CLI is local-only (per AgDR-0081 "single npm package, no separate binary build" + no network calls outside `pnpm dlx` itself).
- **Secret-flagged variables**: future enhancement — mark certain variables (`SMTP_PASSWORD`, `GLITCHTIP_SECRET_KEY`, etc.) as secret in the CLI prompt definition (per AgDR-0082 forthcoming) and either redact in the lockfile (store empty + read from env at sync) or refuse to bootstrap with concrete secret values. Not implemented in v1 — secrets currently flow through the lockfile, consumers must `.gitignore` the lockfile if their threat model demands it (NOT recommended — defeats sync). Real fix tracked as a follow-up.

### Cost

`.paved-road.lock.json` v1 = **€0/mo** (file in consumer's repo). No registry, no service.

### Drift protection (anti-tamper CI gate)

The lockfile + `mode` only **describe** ownership — until this section, nothing **enforced** that a `managed` file on disk still equals what the template produces, nor that the committed lockfile reflects reality. Without enforcement the lockfile rots silently: a consumer that delivers paved-road updates out-of-band (e.g. mirrored commits) never runs `sync`, so the recorded `emittedSha256` drifts from both the live file and the current template, and `managed`'s "read-only, drift structurally impossible" guarantee becomes **theoretical** — true by intent, not in practice.

Closing this is the **same mechanism [projen](https://projen.io/docs/publishing/build/) uses**: generated files are an implementation detail, so an **"anti-tamper" CI check regenerates them and fails the build if anything changed** — `git diff --staged --patch --exit-code`, erroring "Files were changed during build" (see [the projen workflow](https://projen.io/docs/introduction/the-projen-workflow/) and its [build.yml](https://github.com/projen/projen/blob/main/.github/workflows/build.yml)).

Our equivalent is **`spr sync --check`** (a dry-run that exits non-zero):

- For every `managed` file: recompute the substituted + transformed template output and compare to the file on disk. **Any** divergence — the template evolved and was not re-synced, **or** the file was hand-edited — **fails**, listing the offending paths plus the fix: *run `spr sync` and commit, or lift the change up into the paved-road template; never hand-edit a `managed` file.*
- `scaffold-once` files are **exempt** — consumer-owned by design.
- `merge` files are **exempt** — the divergence is the whole point; reconciled interactively, never in the gate.
- The lockfile itself must be **fresh**: if `sync` would rewrite any `emittedSha256`, the check fails (the committed lockfile is stale).

Consumers wire `spr sync --check` into CI as a **required check** — a fitness function per [AgDR-0156](AgDR-0156-architectural-fitness-functions-neal-ford.md). This is what makes `managed`'s "drift structurally impossible" hold **in practice**: a consumer that stops running `sync` (delivering by mirrors instead) is caught the moment its managed surface or lockfile drifts, rather than discovering ~100 stale files months later.

### Anti-patterns explicitly forbidden

- Embedding paved-road metadata in `package.json` (pollutes npm metadata; doesn't fit non-Node consumers).
- Storing emitted-file content (substituted output) in the lockfile (heavy, redundant — the actual file on disk IS the content).
- Reading a future `version` (forward incompatibility — the CLI never guesses).
- Committing the lockfile only on the first init then forgetting to update it (the CLI's `sync` writes a new version of the lockfile every time it touches files — and the §"Drift protection" gate fails CI when the committed lockfile is stale).
- Hand-editing a `managed` file instead of lifting the change into the template or using a native override (the anti-tamper gate fails CI on the divergence).

## Baseline & Deviations

**Baseline:** [JSON RFC 8259](https://www.rfc-editor.org/rfc/rfc8259) (the canonical syntax + parser interop standard) + [npm `package-lock.json` v3 docs](https://docs.npmjs.com/cli/v11/configuring-npm/package-lock-json) (industry reference for "tool lockfile at project root" pattern) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260513121524/https://www.rfc-editor.org/rfc/rfc8259
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|---|---|---|---|
| Format choice | RFC 8259 prescribes JSON syntax; doesn't prescribe schema for tool lockfiles | Custom schema with `version`, `files`, `variables`, `clusters` | The baseline is the syntax envelope, not the per-tool schema; the per-tool schema is by definition this AgDR's contribution |
| Version field semantics | npm uses `"lockfileVersion": 1\|2\|3` integer; documents migration in npm CLI changelogs | We use `"version": 1` integer + migration policy documented in this AgDR §"Version migration policy" | Same pattern, more explicit policy doc; mechanically equivalent |
| Hidden vs root visibility | npm lockfile is NOT hidden (`package-lock.json`); pnpm + yarn similar | Ours IS dot-prefixed (`.paved-road.lock.json`) | Convention divergence acknowledged — dot-prefix matches "tool-state file" pattern (`.nvmrc`, `.npmrc`, `.gitignore`) more than "lockfile" pattern; tool-state framing fits better since this is per-paved-road-emit not per-dependency-graph; trip wire to drop the dot if/when devs report discoverability friction |

## Artifacts

- [src/lockfile.ts](../../src/lockfile.ts) — canonical TypeScript schema + read/write/merge functions (R30 artefact)
- [src/sync-engine.ts](../../src/sync-engine.ts) — consumer of the schema for 4-quadrant sync logic
- [src/file-modes.ts](../../src/file-modes.ts) — file ownership classifier (managed / scaffold-once / merge)
- projen file model (managed vs SampleFile): <https://projen.io/docs/custom/custom-projects/>
- projen anti-tamper / self-mutation build (the CI-gate pattern this AgDR's §"Drift protection" adopts): <https://projen.io/docs/publishing/build/>, <https://projen.io/docs/introduction/the-projen-workflow/>, <https://github.com/projen/projen/blob/main/.github/workflows/build.yml>
- copier (permissive update / 3-way): <https://copier.readthedocs.io/>
- JSON specification (RFC 8259): <https://www.rfc-editor.org/rfc/rfc8259>
- npm `package-lock.json` reference: <https://docs.npmjs.com/cli/v11/configuring-npm/package-lock-json>
- pnpm `pnpm-lock.yaml` reference: <https://pnpm.io/git#lockfiles>
- Cross-references: [AgDR-0081](AgDR-0081-commander-as-cli-framework.md) (CLI framework), [AgDR-0001](AgDR-0001-adopt-extended-agdr.md) §53 (R29/R30), [AgDR-0156](AgDR-0156-architectural-fitness-functions-neal-ford.md) §2a (drift detection).
