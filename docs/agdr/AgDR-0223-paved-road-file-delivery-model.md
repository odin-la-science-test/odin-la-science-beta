---
id: AgDR-0223
timestamp: 2026-06-03T14:30:00Z
agent: claude-code
model: claude-opus-4-8
trigger: user-prompt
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
    mechanism: checklist
    invocation: manual
    checklist: fragments/checklists/paved-road-delivery-model.md
---

# Paved-road file-delivery model: managed by default, override-or-generate for the specific, no merge

> In the context of delivering shared files to a fleet of consumer repos, facing the drift a permissive 3-way merge lets accumulate, I decided a managed-by-default model — override natively, else generate (projen-style deep-merge), and refuse merge — in spr's own CLI rather than adopting projen, to keep generic and specific cleanly separated, accepting per-format generation effort.

## Context

- spr distributes shared files to a fleet of consumer repos. For each file we must decide how it is **delivered and kept up to date**, and cleanly separate what is **generic** (belongs to spr, the single source of truth) from what is **project-specific**.
- The inherited `merge` mode (a permissive 3-way reconcile) is the problem: because it *tolerates* local edits, generic content can **accumulate inside a consumer and never flow back** to spr — spr silently becomes incomplete and other projects never receive it. That is drift × N consumers.
- Evidence (verified on OLS): the shared `docker-compose.yml` differs from the template **only by substituted variables** (`{{PROJECT_NAME}}`, `{{DOMAIN}}`, `{{FORGE_ORG_SLUG}}`) — zero project-specific structure; and `.gitignore` differs by **7 lines that are themselves generic** (MCP / Playwright / browser-test artifacts) and should live in spr. So "specific" is far rarer than assumed: almost everything is generic + variables → `managed`.
- The reliable references do **not** re-sync-merge files: Netflix uses **versioned libraries + base images**; Google and Spotify use **scaffold-then-own** (forkable, no ongoing file sync — Backstage explicitly declined it); **projen** generates **read-only regenerated** files + `SampleFile` (scaffold-once) + escape-hatch overrides, and has **no merge**.
- Classification must be by **nature/intent** (is this content common to every paved-road project, or truly proper to this one?), **never by where the file currently sits** — current location may itself be a drift to correct.

## Options Considered

| Option | Pros | Cons |
| ------ | ---- | ---- |
| **B. spr's own CLI + managed/override/generate model, projen as design reference (chosen)** | fits spr's orchestrator role; zero new dependency; real generation surface is tiny (~`package.json`); reversible; kills the drift hole | we maintain the deep-merge ourselves (the hard 5%) |
| A. Adopt projen as the generation engine | mature, battle-tested deep-merge | projen is a **root orchestrator** (`FileBase` needs a `Project` or throws; `synth()` delete-regenerates an outdir + drops its own `.projen/files.json`) → not a sub-engine; would impose projen on **every** consumer or conflict with spr's lockfile manifest; config-as-code lifestyle |
| C. Keep `merge` as a normal mode (status quo) | already coded | lets generic content drift into consumers (the hole); no reliable reference does cross-repo file-merge |

## Decision

Chosen: **B**, because spr is already the orchestrator (scaffold + sync + AgDR governance + agent-config + skills) and the genuine generation surface — after this model — is roughly one case (`package.json`); adopting projen would invert spr's control, impose projen on the fleet, and clash with spr's lockfile, all to acquire a deep-merge routine we can borrow as a *technique*. The per-file model:

1. **`managed` (default)** — generic file, **overwritten on sync** (with `{{VAR}}` substitution). This *forces* generic content to live in spr (the SSOT) — it cannot silently accumulate in a consumer — so drift is structurally impossible.
2. **Override natively** — when the format has a native composition mechanism (`compose.override.yml`, tsconfig/eslint `extends`, Dockerfile `FROM`, Caddy `import`, `*.local`, AgDR `overrides.yaml`/`docs/agdr/local/`): keep the `managed` base + a separate consumer override layer. Never edit the base.
3. **Generate** — for the rare formats with **no** native override where the consumer must customise (e.g. `package.json`): regenerate the final file as **base ⊕ delta** via deep-merge — projen's `ObjectFile` technique (`deepMerge([base, overrides], { destructive: true })` + dot-notation `addOverride` + RFC 6902 patches). Built **per real case**, not as a pre-emptive generic engine.
4. **`merge` refused** — no subbed 3-way reconcile as a normal mode. It survives only as a **documented, PO-gated exceptional recourse** (a format with no override and no generation yet), **never the default or a lazy shortcut**.

Cross-cutting: classify **by nature** (generic → spr; specific → consumer), never by current location; generic content found in a consumer is a **drift to lift back up**. Project-specific variation collapses to **variable values** (name, domain), handled by substitution inside `managed`. The CLI stays homegrown (Option B); projen and copier are **design references**, not dependencies. Reference-distribution via published packages + a registry (an earlier draft of this AgDR) is **dropped**: not worth it for ~3 config files at this scale — `managed` + variables already covers the generic subset without a registry.

## Consequences

- **Backlog — align the code to the model** (not done here; this AgDR sets the model):
  1. `src/file-modes.ts`: change the default from `merge` → `managed`; demote `merge` to a non-default, explicitly-opted exception. (Reflected later in AgDR-0007's mode table.)
  2. Implement `package.json` deep-merge (projen `ObjectFile` technique) **when** a real case requires it — not pre-emptively.
  3. Lift generic-content-found-in-consumer back to the template (e.g. OLS's 7 generic `.gitignore` lines: MCP / Playwright / browser-test artifacts).
  4. Fix the sync bug: `substitute()` throws on a template variable absent from an older lockfile (`{{FORGE_ORG_SLUG}}` added after OLS's lockfile was written) — handle newly-added variables gracefully before any residue resync.
  5. Add a drift view (cruft-`diff`-style) for the generic/specific audit.
- **AgDR-0007** remains the lockfile-format + file-modes reference; its mode table is to be adjusted (merge non-default) under backlog item 1.
- Cross-references: [AgDR-0007](AgDR-0007-paved-road-lockfile-format-canonical-schema.md) (lockfile + file modes), [AgDR-0006](AgDR-0006-paved-road-override-mechanism.md) / [AgDR-0159](AgDR-0159-agents-md-authoring-discipline.md) (override layer), [AgDR-0081](AgDR-0081-commander-as-cli-framework.md) (CLI), [AgDR-0221](AgDR-0221-skill-command-authoring-discipline.md) / [AgDR-0222](AgDR-0222-fault-discovery-methodology-for-verification-skills.md) (skills spr also distributes).

## Baseline & Deviations

**Baseline:** [None applicable](N/A) — **Accessed:** 2026-06-03
**Alignment:** N/A

**Justification:** This synthesizes convergent practice (projen's managed/read-only + `SampleFile` + `ObjectFile` deep-merge; copier's update model, which we deliberately refuse; the Google/Spotify/Netflix scaffold-then-own + versioned-library delivery) into spr's model, rather than adopting a single normative standard with one Wayback-stable landing page. Sources cited under Artifacts, per the AgDR-0222 precedent.

## Artifacts

- <https://projen.io/docs/introduction/the-projen-workflow/> — projen: managed files are read-only, regenerated on synth, edited via the definition (the `managed` model + no merge).
- <https://github.com/projen/projen/blob/main/src/object-file.ts> — projen `ObjectFile`: base ⊕ overrides via `deepMerge([resolved, rawOverrides], { destructive: true })` + dot-notation `addOverride` + RFC 6902 patches (the generation technique we borrow).
- <https://copier.readthedocs.io/en/stable/updating/> — copier `update` (the permissive edit-and-merge model this AgDR deliberately refuses).
- <https://cloud.google.com/blog/products/application-development/golden-paths-for-engineering-execution-consistency> — Google golden path: forkable, team-owned, "be optional" — no ongoing file re-sync.
- <https://github.com/backstage/backstage/issues/14416> — Backstage (Spotify) declined ongoing template re-sync ("not planned") — scaffold-then-own.
- <https://docs.docker.com/compose/how-tos/multiple-compose-files/merge/> — `compose.override.yaml`: native override layer over a `managed` base (no merge needed).
