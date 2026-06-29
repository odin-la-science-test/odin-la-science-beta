---
id: AgDR-0006
timestamp: 2026-05-12T19:30:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: not-applicable
boring_choice: boring
synthesis_kind: forced-synthesis
user_validated_date: 2026-06-11
user_validated_by: Gabriel
operational_surface: false
verifications:
  - subject: code
    mechanism: hash-pin
    config: scripts/git-hooks/agdr-conformance.ts
---

# Paved-road override mechanism — hybrid YAML disables + AgDR-LOCAL extensions

> In the context of a paved-road template consumed by downstream B2B SaaS projects needing to deviate from defaults, I decided a hybrid two-track mechanism — single `agdr.overrides.yaml` for trivial disables + `AgDR-LOCAL-NNNN-*.md` files in `docs/agdr/local/` for substantive overrides — to achieve right cost-to-value per override kind, accepting two mechanisms to maintain.

## Context

- The paved road is a **vendored template**: `docs/agdr/AgDR-NNNN-*.md` are immutable to the consumer (any consumer-side edit drifts from the upstream paved-road repo and breaks the sync model in [Phase I.G](../../objectif.md)).
- A consumer project will routinely need three kinds of deviation:
 1. **Disable**: this AgDR doesn't apply to this project (e.g. academic project doesn't need Stripe billing AgDR-0097)
 2. **Replace / amend**: this AgDR partially applies but the project picks a different tool, OR extends the canonical config (e.g. swap OpenCode for Claude Code, OR add custom ESLint rules on top of AgDR-0025)
 3. **Net-new**: a decision the paved road hasn't tranched yet but the project must take (e.g. Storybook addon strategy)
- Two extremes are bad: (a) **single YAML for everything** loses rationale, fails for non-trivial overrides; (b) **AgDR-LOCAL for every deviation** is over-formalized for trivial disables (writing 80 lines of markdown to say "we don't use SMS").
- The mechanism must be **machine-readable by the future sensa paved-road CLI** (Phase I.F `init` / Phase I.G `sync`) to determine which paved-road artefacts to pose, skip, or replace.
- Industry precedent: **Backstage Software Templates** ship as scaffolds + consumer-local additions; **Nx workspace presets** + per-workspace `nx.json` overrides; **Yeoman generators** + `.yo-rc.json` consumer config. Same pattern: vendored canonical + thin local declarative + rich local extension.

## Standard search evidence

(Required by R43 because this AgDR is `synthesis_kind: forced-synthesis`.)

Standards examined and rejected as "doesn't fit at this granularity" before synthesising the two-track hybrid override mechanism (thin YAML disables + rich AgDR-LOCAL extensions). Each precedent supplies vocabulary or a structural pattern, but none provides an off-the-shelf format for overriding *decision records* (with rationale capture) on a vendored paved road:

- **Backstage Software Templates** (<https://backstage.io/docs/features/software-templates/>) — vendored scaffold + consumer-local additions via a single `template.yaml` with parameters + skeleton. Parametrises *scaffolds*, not *decisions* — has no rationale-capture surface (no Y-statement / options / baseline) and no "disable a scaffolded item" mechanism. Closest structural precedent; the hybrid borrows its vendored-canonical + local-extension shape but adds the decision-rationale layer it lacks.
- **Nx workspace presets + per-workspace `nx.json` / `project.json` overrides** (<https://nx.dev/concepts/decisions/project-size>) — shared config + per-workspace override. Config-merge model only; no concept of recording *why* an upstream decision was disabled or replaced. Vocabulary borrowed (preset + override), format insufficient.
- **Yeoman generators + `.yo-rc.json` consumer config** (<https://yeoman.io/authoring/storage.html>) — older scaffold + local override storage precedent. Key-value consumer state, not a decision-override format; no audit trail of considered-and-rejected.
- **Nygard ADR conventions** (<https://github.com/joelparkerhenderson/architecture-decision-record>) — all ADRs are global with no formal "local" namespace; `status: superseded` is the only override-adjacent concept and is orthogonal to "this decision does not apply to *this consumer*".
- **me2resh/agent-decision-record upstream** (<https://github.com/me2resh/agent-decision-record>) — the vendored AgDR upstream; carries no consumer-override or disable mechanism at all.

Verdict: no transverse standard exists for overriding *vendored decision records* with right-sized cost-to-value (trivial disable vs substantive rationale-bearing override). Synthesis is therefore forced; vocabulary is borrowed (vendored-canonical + local-extension from Backstage/Nx/Yeoman, `LOCAL-NNNN` namespacing from ADR conventions), the two-track hybrid format is paved-road-coined.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **A — Hybrid: `agdr.overrides.yaml` for disables + `AgDR-LOCAL-*.md` for substantive (chosen)** | Right cost-to-value per override kind: 1-line YAML for trivial disable vs full AgDR for substantive deviation; preserves audit trail where rationale matters; CLI logic is simple (read both, union the effective decision set); aligns with feedback_no_overformalization memory | Two mechanisms to maintain; CLI must read both formats; hook needs R31 (validate YAML referents) + R32 (detect conflict between YAML disable and LOCAL supersede) |
| B — Single YAML for everything (disable + replace + amend) | One file, one format, simple grep | Loses rationale on substantive overrides (no Y-statement, no options considered, no baseline); "amend" actions become unwieldy YAML; conflicts with paved-road philosophy "every decision = AgDR with rationale" |
| C — AgDR-LOCAL for everything (no YAML) | Single mechanism; full audit trail everywhere | Over-formalized for trivial disables — 80 lines of markdown to say "we don't use Stripe"; raises the cost of opting out enough that consumers may just silently ignore upstream AgDRs instead, defeating the audit trail goal |
| D — Override via direct edits to vendored paved-road AgDRs | No new mechanism | Breaks the vendored-immutable invariant; consumer-side edits drift from upstream and break sync (Phase I.G); not a real option |

## Decision

Chosen: **Hybrid Option A — `agdr.overrides.yaml` for disables + `AgDR-LOCAL-NNNN-*.md` files in `docs/agdr/local/` for substantive overrides**, because (1) **cost matches value**: a one-line YAML entry adequately captures "we don't use Stripe on this academic project" without forcing 80 lines of markdown ceremony, while a full AgDR-LOCAL is justified when the override involves a real decision with alternatives and rationale; (2) **CLI interpretation is straightforward** — at sync time, the effective decision set = (paved-road AgDRs ∖ disabled YAML entries) ∪ (AgDR-LOCAL files), with `supersedes:` field replacing the paved-road counterpart's artefact; (3) **audit trail preserved where it matters** — substantive overrides (replacements, amendments, net-new) carry the same template machinery as paved-road decisions (Y-statement, options considered, baseline alignment, R1-R28 conformance); (4) **the YAML disable mechanism is honest** — it explicitly records that an AgDR was *considered and rejected for this project*, vs the alternative anti-pattern of silently ignoring upstream guidance; (5) **industry precedent**: Backstage Software Templates, Nx workspace presets, and Yeoman generators all use the same vendored-canonical + thin-local-declarative + rich-local-extension pattern; (6) **aligns with the `feedback_no_overformalization` memory** — don't formalize transient/trivial elements that don't deserve a full AgDR. 0 McKinley innovation tokens spent (mechanism is mechanical bookkeeping + hook validation extensions, no new tooling, no new boundary).

### Mechanism specification

#### 1. Disable mechanism — `agdr.overrides.yaml`

Location: **repo root** of the consumer project. Format:

```yaml
# agdr.overrides.yaml — disabled paved-road AgDRs for this project.
# Use this for "we don't need this decision on this project" cases only.
# For substantive replacements / amendments / new decisions: write an AgDR-LOCAL instead.
disabled:
 - AgDR-0097 # Stripe — academic project, no monetization
 - AgDR-0175 # PR-Agent — solo project, no PR review automation
 - AgDR-0098 # No-SMS policy — N/A on this project (no user-facing comms)
```

Each entry: `AgDR-NNNN` referent + inline `# comment` documenting why disabled. No other fields. No `enabled:` / `replace:` / `amend:` keys — those use AgDR-LOCAL.

#### 2. Substantive override mechanism — `AgDR-LOCAL-NNNN`

Location: `docs/agdr/local/` (parallel to `docs/agdr/` which holds vendored paved-road AgDRs). Naming: `AgDR-LOCAL-NNNN-<slug>.md`. Numbering: starts at `LOCAL-0001` per project.

Frontmatter follows the same template as paved-road AgDRs (full template per AgDR-0001 §5) with one optional extra field:

```yaml
---
id: AgDR-LOCAL-0001
#... full template fields...
supersedes: AgDR-0157 # optional — paved-road AgDR this overrides
#... tier + verification_* fields (T1/T2/T3/T4 conformance)...
---
```

Use cases:
- **Replace** a paved-road AgDR: `supersedes: AgDR-NNNN`, body documents the alternative decision (e.g. Claude Code over OpenCode)
- **Amend** a paved-road AgDR: `supersedes: AgDR-NNNN`, body documents the extension (the verification_config can extend the paved-road's, e.g. local `eslint.config.ts` that `extends:` the paved-road one)
- **Net-new** decision: no `supersedes:` field, body documents a new decision the paved road doesn't cover (e.g. Storybook addon strategy for this project)

The `local/` AgDRs are validated by the same conformance hook (R1-R28) — same template, same rules, same quality bar. No special carve-outs.

#### 3. CLI interpretation rules (Phase I.F / I.G implementation contract)

The effective decision set at `ols init` / `ols sync` time:

```
effective_decisions =
 (paved_road_AgDRs filtered to remove items in agdr.overrides.yaml `disabled:` list)
 minus AgDRs superseded by an AgDR-LOCAL with matching `supersedes:` field
 union AgDR-LOCAL files (all of them — superseding ones replace, net-new ones add)
```

For each effective decision, the CLI follows the same tier→artefact pipeline as for paved-road AgDRs (per AgDR-0001 §5): T1 → pose `verification_config:`, T2 → wire `verification_script:`, T3 → aggregate `verification_checklist:` into PR template, T4 → aggregate `verification_runbook:` into runbook calendar.

#### 4. Hook conformance extensions (R31 + R32, implementation deferred to Phase I.F; renumbered from R29/R30 on 2026-05-12 to disambiguate from AgDR-0001 §53 R29/R30 which were independently authored for paved-road artefact existence + SHA-256 drift detection)

Two new hook rules to add when the CLI lands (this AgDR specs them; the hook code change is a separate commit):

- **R31 (BLOCKING) — agdr.overrides.yaml disabled referent integrity**: every `AgDR-NNNN` listed under `disabled:` MUST exist in `docs/agdr/` of the consumer project (no typos, no references to non-existent AgDRs).
- **R32 (BLOCKING) — disable/supersede conflict detection**: an AgDR-NNNN MUST NOT be simultaneously listed in `agdr.overrides.yaml` `disabled:` AND superseded by an AgDR-LOCAL `supersedes:` field. Choose one mechanism per override target — if you wrote a LOCAL supersede, remove the YAML disable.

Both rules apply to the **consumer project** repo (where the YAML and `local/` files live), not to this paved-road template repo.

### CLI surface — slash commands + just recipes

To make the two override surfaces ergonomic from inside an opencode session, the paved road ships three slash commands + three matching `just` recipes for **System 1** (this AgDR ; sister AgDR-0159 covers **System 2** which is agent behavior overrides via `AGENTS.local.md` — distinct surface, distinct family `/agent-override*`).

| Surface | Path | Purpose |
|---|---|---|
| Slash `/agdr-override-disable <AgDR-NNNN> <rationale>` | `templates/.opencode/commands/agdr-override-disable.md` | Append a trivial disable entry to `agdr.overrides.yaml`. Includes a methodological gate reminding the agent to refuse engineering-pattern disables (engineering patterns belong in the paved-road via options 1/2/3, not as local disables). |
| Slash `/agdr-override-local-new <slug>` | `templates/.opencode/commands/agdr-override-local-new.md` | Scaffold a new `docs/agdr/local/AgDR-LOCAL-NNNN-<slug>.md` with the full AgDR template + TODO placeholders. Auto-numbers from the highest existing local. Same gate as above (only for non-generalizable business-domain decisions). |
| Slash `/agdr-override-list` | `templates/.opencode/commands/agdr-override-list.md` | Cat `agdr.overrides.yaml` + list AgDR-LOCAL files with their ids, titles, and `supersedes:` field. Read-only inspection. |
| `just agdr-override-disable agdr rationale` | `templates/monorepo-base/justfile` | Shell-side of the disable slash. Validates the `AgDR-NNNN` format pattern + refuses duplicate disables. |
| `just agdr-override-local-new slug` | `templates/monorepo-base/justfile` | Shell-side of the scaffold slash. Validates the slug is kebab-case + auto-numbers. |
| `just agdr-override-list` | `templates/monorepo-base/justfile` | Shell-side of the list slash. |

**No `/agdr-override-clear` slash exists by design.** Deleting AgDR-LOCAL files is genuinely destructive (substantive committed audit trail), and removing disables from `agdr.overrides.yaml` is a precise per-entry action — both are safer as manual edits than as a single-shot recipe. R31/R32 validation still applies via `spr verify` after manual edits.

**Disambiguation from System 2** : the `/agent-override*` slash family + `agent-override-*` recipes operate exclusively on `AGENTS.local.md` (transient agent behavior, gitignored, per-dev) per [AgDR-0159](AgDR-0159-agents-md-authoring-discipline.md). The two systems share no files, no commands, no recipes. The word "override" alone is ambiguous in this codebase — always qualify which system.

## Consequences

- Consumer projects ship two override surfaces: `agdr.overrides.yaml` (root, disables only) + `docs/agdr/local/AgDR-LOCAL-*.md` (substantive deviations).
- Consumer projects get three slash commands (`/agdr-override-disable`, `/agdr-override-local-new`, `/agdr-override-list`) + three `just` recipes for ergonomic operation. Each slash carries a methodological gate refusing engineering-pattern overrides (those route to options 1/2/3 of the alignment methodology, not local).
- The sensa paved-road CLI Phase I.F MUST implement the effective-decision-set computation per §3 above.
- The conformance hook Phase I.F MUST add R31 + R32 (currently specified, not yet implemented — these activate when the CLI is built and consumer projects start carrying `agdr.overrides.yaml` files).
- AgDR-LOCAL files are first-class citizens of the conformance hook — R1-R28 apply to them identically.
- Per-project `AgDR-LOCAL-NNNN` numbering MAY restart at 0001 (numbering is local to the project, not part of the paved-road global namespace).
- Trip wires to **re-evaluate**:
 - (a) if the YAML mechanism accretes more than `disabled:` (e.g. tempted to add `replace:` shortcuts), the design has drifted toward Option B — re-confirm the cost-to-value tradeoff
 - (b) if 80% of consumer projects end up with empty `agdr.overrides.yaml` and exclusively use AgDR-LOCAL, the YAML mechanism is unused overhead — collapse to Option C
 - (c) if AgDR-LOCAL numbering conflicts (e.g. monorepo with multiple sub-projects) become a real pain, introduce a per-package namespace like `AgDR-LOCAL-<package>-NNNN`

### Anti-patterns explicitly forbidden

- Editing vendored paved-road AgDR files directly (breaks the vendored-immutable invariant; consumer edits MUST go to `agdr.overrides.yaml` or `docs/agdr/local/`)
- Disabling an AgDR in YAML AND writing an AgDR-LOCAL that supersedes it (R32 — pick one)
- AgDR-LOCAL files outside `docs/agdr/local/` (breaks the convention that `docs/agdr/` is the upstream mirror)
- Numbering AgDR-LOCAL in the paved-road global namespace (e.g. `AgDR-9001`) — `LOCAL` prefix is project-namespaced
- Using `agdr.overrides.yaml` for anything beyond `disabled:` (no `replace:`, no `amend:`, no env vars; force substantive overrides to be real AgDR-LOCAL files)
- Silently ignoring a paved-road AgDR without recording it in either mechanism (defeats audit trail)

## Baseline & Deviations

**Baseline:** [Backstage Software Templates documentation (consumer-customization pattern) + Nygard ADR conventions (immutable upstream + local extension)](https://backstage.io/docs/features/software-templates/) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260412133722/https://backstage.io/docs/features/software-templates/
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Override declaration format | Backstage uses a single `template.yaml` with parameters + skeleton | Two-track hybrid: thin YAML disables + rich AgDR-LOCAL | Backstage parametrizes scaffolds, we parametrize *decisions* — substantive decisions need rationale capture that YAML parameters don't provide |
| Local extension namespace | Nygard ADR has no formal "local" namespace concept (all ADRs are global) | `AgDR-LOCAL-NNNN` namespace + `docs/agdr/local/` subdirectory | The paved road is vendored; consumer extensions need a non-colliding namespace and clear visual separation |
| Disable mechanism | Backstage doesn't have a "disable scaffolded item" mechanism | Explicit `disabled:` list in `agdr.overrides.yaml` | The paved road poses many artefacts by default; a consumer needs an explicit opt-out surface to record "this decision was considered and rejected for this project" |

## Artifacts

- [Backstage Software Templates documentation](https://backstage.io/docs/features/software-templates/) — industry precedent for vendored scaffold + consumer override
- [Nx workspace presets and project.json overrides](https://nx.dev/concepts/decisions/project-size) — similar pattern: shared config + per-workspace override
- [Yeoman generators and `.yo-rc.json` configuration](https://yeoman.io/authoring/storage.html) — older precedent for scaffold + local override storage
- [Nygard ADR upstream — joelparkerhenderson/architecture-decision-record](https://github.com/joelparkerhenderson/architecture-decision-record) — ADR canonical reference (no formal LOCAL namespace; we extend)
- [me2resh/agent-decision-record — upstream AgDR template](https://github.com/me2resh/agent-decision-record) — the AgDR upstream this paved road extends
- Sister AgDR: [AgDR-0001 — adopt AgDR with local extensions](AgDR-0001-adopt-extended-agdr.md) — defines the template + hook framework that R31/R32 will extend (AgDR-0001 §53 owns R29 paved-road artefact existence + R30 SHA-256 drift detection)
- Sister AgDR: [AgDR-0156 — Architectural Fitness Functions tier framework](AgDR-0156-architectural-fitness-functions-neal-ford.md) — defines the tier→artefact pipeline the CLI implements
- Sister AgDR: [AgDR-0005 — Baseline alignment and deviations extension](AgDR-0005-baseline-alignment-and-deviations-extension.md) — same kind of meta-policy AgDR extending the framework
- Memory reference: `feedback_no_overformalization` — don't formalize trivial/transient elements (motivates the YAML disable shortcut for trivial disables)
- Sister AgDR: [AgDR-0159](AgDR-0159-agents-md-authoring-discipline.md) §Extension — **System 2** of the override mechanism family (agent behavior overrides via `AGENTS.local.md`, distinct from this AgDR's System 1 paved-road decision overrides)
