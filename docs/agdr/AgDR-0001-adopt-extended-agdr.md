---
id: AgDR-0001
timestamp: 2026-05-05T11:30:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: MIT
license_osi: true
cost_model: free-self-host
boring_choice: modern
synthesis_kind: forced-synthesis
user_validated_date: 2026-05-15
user_validated_by: Gabriel
operational_surface: false
verifications:
  - subject: code
    mechanism: hash-pin
    config: scripts/git-hooks/agdr-conformance.ts
boring_exception_reason: "Boring incumbent for decision tracking is Nygard's classic ADR (2011) or MADR — widely-referenced, well-understood standards documented at adr.github.io. me2resh/agent-decision-record is a 2025-era extension specifically targeting AI-assisted development with language tagging, model attribution, trigger context. Justified by paved-road meta-tooling alignment with AI agents."
---

# Adopt AgDR with local extensions

> In the context of a paved-road requiring machine-checkable AI-agent decision traceability, I decided to vendor `me2resh/agent-decision-record` and add a stack of local extensions enforced by a blocking conformance hook, to achieve enforceable consistency on AI-authored decisions, accepting upstream re-vendor cost on each refresh.

## Context

- The paved road is meant to be reused across multiple future SaaS projects, so decision traceability must be machine-checkable, not just convention.
- Upstream AgDR (`me2resh/agent-decision-record`, commit `3186bc9`) ships a full template, a short template, a `/decide` command, a `decide` skill, and a pre-commit hook — but the hook only warns when dependency files change without an AgDR; it does not validate the AgDR template itself.
- Decisions on this paved road will be debated in French between user and agent but written in English for portability and future open-sourcing.

## Standard search evidence

(Required by R43 because this AgDR is `synthesis_kind: forced-synthesis`.)

Standards examined and rejected as "doesn't fit at this granularity" before deciding to synthesise the local-extension stack on top of upstream me2resh:

- **Nygard's Architecture Decision Record (ADR)** (<https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions>) — original 2011 pattern; lightweight, well-known, no machine-checkable format / no AI-agent attribution fields.
- **MADR (Markdown Architectural Decision Records)** (<https://adr.github.io/madr/>) — markdown-based ADR template; widely adopted; no `agent:` / `model:` / `trigger:` AI-specific fields and no `language:` constraint.
- **Y-statement format (Olaf Zimmermann)** (<https://medium.com/olzzio/y-statements-10eb07b5a177>) — one-line narrative format; borrowed verbatim into upstream me2resh; not a complete record format on its own.
- **me2resh/agent-decision-record** (<https://github.com/me2resh/agent-decision-record>) — 2025-era ADR extension specifically targeting AI-assisted development (`agent:` / `model:` / `trigger:` / `session:` fields). Adopted as upstream baseline; the eight local extensions documented in this AgDR layer on top.

Verdict: upstream me2resh is the closest off-the-shelf format for AI-agent decision records. Local extensions (1–8) add paved-road-specific discipline (language constraint, license/cost/sources, boring-choice budget, baseline-alignment, tier framework, citation quality, synthesis classification, /decide thin-wrapper) that no transverse standard provides.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| Adopt upstream AgDR as-is (no extensions) | Zero divergence, zero maintenance | No template enforcement, no language constraint — drift inevitable |
| Vendor full upstream package + local extensions | Same vocabulary, full upstream surface (templates + cmd + deps hook) available, mechanical guarantees, source attributed | Manual re-vendor when upstream evolves |
| Fork upstream AgDR | Full control over evolution | Splits from the standard, loses upstream improvements |
| Build a custom decision-record format | Tailored exactly to our needs | Reinvents a solved problem; no shared vocabulary with the ecosystem |

## Decision

Chosen: **Vendor full upstream package + local extensions**, because we want the AgDR vocabulary, command, skill, and tooling unchanged, but we need guarantees upstream does not provide: (1) a `language` field set to `en` so any non-English AgDR is rejected at commit time, (2) a blocking pre-commit gate that validates frontmatter, Y-statement, options table, and a `because` clause, and (3) additional extensions for license/cost/sources, tier framework, baseline alignment, citation quality, and synthesis classification (full list in inventory table below). Vendoring (not forking) keeps the source of truth clearly attributed to upstream and signals that local diffs are intentional, not divergent maintenance. Files mirror upstream verbatim (`agdr-template.md`, `agdr-template-short.md`, `commands/decide.md`, `skills/decide/SKILL.md`, `pre-commit-agdr-check.sh`) — the only diffs are the local extensions, identified by the local-extension banner at the top of each modified file.

## Consequences

- Every paved-road decision lands as a conformant AgDR or the commit is rejected — no silent drift.
- Newcomers (human or agent) read [agdr-template.md](agdr-template.md) (which carries upstream field reference, Y-statement guide, naming convention, and tips) once and produce structurally valid records on the first try.
- Both `/decide` (slash command, explicit) and `decide` (skill, auto-routing) surfaces are available in OpenCode to spawn AgDRs (per [AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md)).
- The upstream `pre-commit-agdr-check.sh` runs alongside our conformance hook (warning-only as per upstream), so deps changes without AgDRs are flagged but not blocked.
- Maintenance cost: when upstream AgDR evolves, re-vendor the five files (templates × 2, command, skill, deps-check hook) and re-apply the local extensions (full list in the inventory table below).
- Slight friction at commit time when authoring AgDRs — accepted as the price of mechanical enforcement.
- A repo-level [.gitattributes](../../.gitattributes) forces `eol=lf` on all text files; without it, Windows checkouts drift vendored files to CRLF and break byte-equality with upstream (and break the bash hooks).

### Local extension — `verifications:` list (subject × mechanism × invocation)

Per [AgDR-0156](AgDR-0156-architectural-fitness-functions-neal-ford.md), each AgDR declares a mandatory `verifications:` frontmatter **list** — one or more fitness functions, each classified by Ford's axes. This replaces the former single linear `tier:` + typed `verification_*` fields, which allowed only **one** verification per AgDR and had no deployed-state subject (the gap that let deployed divergences — redis-vs-Valkey, MinIO-vs-SeaweedFS — pass undetected).

Each list entry is one fitness function: a `subject` (what is asserted) × `mechanism` (how) × `invocation` (automated/manual), plus the mechanism's artefact fields.

```yaml
---
id: AgDR-NNNN
#... existing fields...
verifications:
  - subject: template # the paved-road artefact must not drift
    mechanism: hash-pin
    config: templates/monorepo-base/eslint.config.ts
    sha256: <64-hex> # required when config under templates/**
  - subject: code
    mechanism: linter
    invocation: automated
    script: scripts/fitness/run-eslint.sh
  - subject: deployment # what is deployed must equal what is declared
    mechanism: script
    invocation: automated
    script: scripts/fitness/check-deployed-image.ts
    expect: { service: cache, image: 'valkey/valkey:8' }
---
```

A decision with nothing mechanically or humanly verifiable declares `verifications: []` **explicitly** (an empty list is a deliberate statement; an absent key is a hook failure).

**Closed vocabularies** (bespoke values mechanically rejected):

| Field | Allowed values |
|---|---|
| `subject` | `template`, `code`, `deployment`, `runtime`, `process` |
| `mechanism` | `hash-pin`, `script`, `linter`, `test`, `metric`, `monitor`, `checklist`, `runbook` |
| `invocation` | `automated`, `manual` (default: automated for mechanical mechanisms, manual for `checklist`/`runbook`) |

**Per-mechanism required entry fields:**

| `mechanism` | Required fields |
|---|---|
| `hash-pin` | `config:` (+ `sha256:` when `config:` under `templates/**`) |
| `script` / `linter` / `test` / `metric` / `monitor` | `script:` (or `tool:`); plus `expect:` for `subject: deployment`/`runtime` |
| `checklist` | `checklist:` |
| `runbook` | `runbook:` |

**Conformance hook R20** — **BLOCKING**:

- FAIL if the `verifications:` key is absent (use `verifications: []` to opt out explicitly).
- FAIL if any entry's `subject` / `mechanism` / `invocation` is outside its enum (bespoke vocabulary).
- FAIL if an entry omits a field required by its `mechanism` (table above).
- FAIL if a non-typed single `verification:` field is present. During the migration window the legacy `tier:` + `verification_*` shape is also accepted; once the corpus codemod completes, legacy acceptance is removed (see Migration below).

**Conformance hook R29** — **BLOCKING**:

- FAIL if any entry path (`config` / `script` / `checklist` / `runbook`) points to a non-existent file under a paved-road-owned artefact directory in strict scope.
- **Strict scope**: `templates/**`, `fragments/checklists/**`, `fragments/runbooks/**`.
- **Out-of-scope**: `scripts/fitness/**` (check scripts) — many entries point at not-yet-authored `run-*.ts` placeholders; non-blocking until authored.

**Conformance hook R30** — **BLOCKING** (drift detection, per AgDR-0156 §2a):

- For every entry with `mechanism: hash-pin` and `config:` under `templates/**`, a sibling `sha256:` (64 hex chars) is REQUIRED and must match the file's SHA-256.
- The hook is **read-only**: it never rewrites the frontmatter. Authors update the SHA manually when they intentionally modify the template — surfacing drift rather than normalising it.
- Error message prints the expected SHA so the author copy-pastes it back into the frontmatter.

**Migration (transition window)**: the hook accepts BOTH the legacy `tier:` + `verification_*` shape AND the new `verifications:` list until the corpus codemod completes (per [AgDR-0156](AgDR-0156-architectural-fitness-functions-neal-ford.md) §6). This AgDR's own frontmatter migrates in that codemod commit.

The hook validates field presence/format only; it does NOT execute verifiers. CI executes the `automated` entries via `pnpm fitness:check` (per AgDR-0156 §4) — including `subject: deployment` declared-vs-deployed checks — and exposes results to the Grafana fitness coverage dashboard (per AgDR-0124).

`checklist` / `runbook` fragments live under `fragments/checklists/` and `fragments/runbooks/`; their follow-through is enforced per [AgDR-0178](AgDR-0178-tier-3-4-fitness-function-follow-through-audit-log-prometheus.md).

Cross-references: AgDR-0156 (Architectural Fitness Functions umbrella), AgDR-0124 (Grafana fitness coverage dashboard), AgDR-0155 (PR review process — checklist generation), AgDR-0178 (manual-entry follow-through).

### Conformance hook rules R46 / R50 / R51 — Y-strict + id-filename + supersedes target

Three hook rules enforcing upstream-canonical conventions and hygiene. These are NOT new local extensions (they enforce existing upstream rules and structural integrity); they are formalised here because [scripts/git-hooks/agdr-conformance.ts](../../scripts/git-hooks/agdr-conformance.ts) is the canonical hook surface.

**R46 (Y-statement strict upstream Tip 5 enforcement)** — the upstream me2resh template describes the Y-statement as "a one-line summary that captures the essence of the decision" and Tip 5 says *"Keep it brief — if it's too long, the decision might be too big"*. Mechanical enforcement:
- **WARN** if Y-statement > 40 words (upstream example is ~40 words)
- **BLOCK** if Y-statement > 60 words (twice the upstream example — past this point the Tip 5 "decision might be too big" rule applies)
- Word count = whitespace-split tokens in the single-paragraph blockquote immediately following the title heading
- Multi-paragraph Y-statements (paragraph breaks inside the `>` blockquote) BLOCK regardless of word count — upstream format is single-paragraph

The hook error message includes the actual word count and a pointer to upstream Tip 5.

**R50 (id-frontmatter matches filename basename)** — every AgDR file's `id:` frontmatter value MUST match the filename's basename prefix (`AgDR-NNNN` where `NNNN` is 4 digits). BLOCK on mismatch. Rationale: catches broken renames, copy-paste errors, and ensures grep-by-id is reliable.

**R51 (supersedes target validity, conditional)** — when the `supersedes:` frontmatter field is set (upstream-shipped field), the value MUST match the pattern `AgDR-\d{4}` AND the referenced AgDR file MUST exist in `docs/agdr/`. BLOCK on absent file or malformed reference.

All three rules apply repo-wide to `docs/agdr/AgDR-*.md`. None require new frontmatter fields — they enforce canonical conventions.

## Local extensions inventory

The paved-road local extensions to upstream `me2resh/agent-decision-record`, mirrored verbatim in the template banner of [agdr-template.md](agdr-template.md):

| # | Extension | Defined in | Hook rules |
|---|-----------|------------|-----------|
| 1 | `language: en` frontmatter field | This AgDR | R3 (language field check) |
| 2 | License + cost transparency (`license`, `license_osi`, `cost_model`, `cost_exception_reason`) | [AgDR-0003](AgDR-0003-license-cost-sources-conformance-extension.md) | R6, R7, R8 |
| 3 | Web-sources discipline (≥3 distinct URLs in `## Artifacts`) | [AgDR-0003](AgDR-0003-license-cost-sources-conformance-extension.md) | R13 |
| 4 | `boring_choice` field + `boring_exception_reason` | [AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md) | R14, R15 |
| 5 | `## Baseline & Deviations` section | [AgDR-0005](AgDR-0005-baseline-alignment-and-deviations-extension.md) | R16–R19 |
| 6 | `verifications:` list (subject × mechanism × invocation) + manual-entry follow-through | This AgDR + [AgDR-0156](AgDR-0156-architectural-fitness-functions-neal-ford.md) + [AgDR-0178](AgDR-0178-tier-3-4-fitness-function-follow-through-audit-log-prometheus.md) | R20, R29, R30, R45 |
| 7 | Citation source quality (`Archived:`, `SourceTier:`, AI-farm denylist) | [AgDR-0176](AgDR-0176-citation-source-quality-extension.md) | R33–R40 |
| 8 | `synthesis_kind` + `user_validated_date`/`by` | [AgDR-0177](AgDR-0177-synthesis-kind-extension.md) | R41–R44, R47 |

Plus the conformance hook rules R46 / R50 / R51 (Y-statement strict, id-filename, supersedes target) documented in §"Conformance hook rules" above, enforcing upstream-canonical conventions without adding new fields.

Tooling decision (NOT counted as a format extension): `/decide` cmd is rewritten as a thin entry point delegating to the `decide` skill — see §"Tooling: `/decide` cmd as thin wrapper" below.

### Tooling: `/decide` cmd as thin wrapper of the `decide` skill

Upstream me2resh ships the `/decide` slash command and the `decide` skill as **two files with nearly identical ~130-line bodies** (frontmatter aside) — one auto-routed (skill), one explicitly invoked (cmd). The duplication is a maintenance liability: every fix or rule tweak has to land in both files.

The Phase I.F.6 work authoring five paved-road commands (`/api-test`, `/browser-test`, `/full-audit`, `/sweep`, `/autofix`) settled on the inverse convention — the **skill is the canonical procedure** (fat, ~150-200 lines), the **command is a thin entry point** (~10-15 lines) that says *"follow the X skill in full"* and lists invocation-time parameters. Aligning `/decide` with the same convention removes the duplicate body, keeps the upstream skill verbatim, and lets the `/decide` cmd carry only what is genuinely command-layer (description, `agent: build`, vendor pin, link to the skill).

This tooling decision is the only one that **rewrites a vendored file end-to-end** rather than adding a field/section. The skill stays a near-verbatim vendor; the cmd becomes a paved-road artefact pointing at the skill.

## Baseline & Deviations

**Baseline:** [None applicable](N/A) — **Accessed:** 2026-05-12
**Alignment:** N/A

**Justification:** Meta/policy AgDR creating its own local baseline standard, see AgDR-0005 for the cross-cutting reasoning. This AgDR establishes the local AgDR-format extensions (`language: en` field + blocking pre-commit conformance hook) on top of the vendored upstream `me2resh/agent-decision-record` package — no external authoritative baseline applies to the local extension layer itself; the upstream package is treated as a vendored convention, not a normative baseline against which deviations are measured.

## Artifacts

- [docs/agdr/README.md](README.md) — AgDR index (per upstream's recommended directory layout)
- [docs/agdr/agdr-template.md](agdr-template.md) — vendored full template (verbatim + `language` extension)
- [docs/agdr/agdr-template-short.md](agdr-template-short.md) — vendored short template (verbatim + `language` extension)
- [templates/.opencode/commands/decide.md](../../templates/.opencode/commands/decide.md) — `/decide` slash command, rewritten as a thin entry point delegating to the `decide` skill (see §"Tooling: `/decide` cmd as thin wrapper"). Scaffolded to consumer projects by the sensa paved-road CLI; the paved-road repo itself does not use it locally — its own AgDRs are authored manually.
- [templates/.opencode/skills/decide/SKILL.md](../../templates/.opencode/skills/decide/SKILL.md) — vendored `decide` skill (OpenCode native v1.0.190+) + `language` rule. Scaffolded to consumer projects via the same path.
- [scripts/git-hooks/pre-commit-agdr-check.sh](../../scripts/git-hooks/pre-commit-agdr-check.sh) — vendored upstream deps→AgDR check (warning)
- [scripts/git-hooks/agdr-conformance.ts](../../scripts/git-hooks/agdr-conformance.ts) — local blocking conformance hook
- `.git/hooks/pre-commit` — orchestrator chaining both hooks
- [.gitattributes](../../.gitattributes) — enforce LF line endings (Windows fidelity safeguard)
- Upstream source: [me2resh/agent-decision-record @ 3186bc9](https://github.com/me2resh/agent-decision-record/tree/3186bc9016c321c7c1dd190797ef3c15f8e6d347)
- Y-statement format reference (Olaf Zimmermann): <https://medium.com/olzzio/y-statements-10eb07b5a177>
- Architectural Decision Records (ADR) lineage / Markdown ADR repo: <https://github.com/joelparkerhenderson/architecture-decision-record>
- Open Source Initiative (license_osi reference): <https://opensource.org/licenses/>
