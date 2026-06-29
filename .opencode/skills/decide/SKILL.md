---
name: decide
description: Enforces structured decision-making by creating Agent Decision Records (AgDR). Use when comparing libraries, choosing patterns, making architecture choices, or any "should I use X or Y" moment.
---

# /decide - Technical Decision Gate

> **Vendored** from [me2resh/agent-decision-record](https://github.com/me2resh/agent-decision-record) `skills/decide/SKILL.md` at commit `3186bc9` (2026-02-08), ported to OpenCode native skill format (v1.0.190+).
> **Local extensions** (per [AgDR-0001](../../../docs/agdr/AgDR-0001-adopt-extended-agdr.md) inventory): the generated AgDR frontmatter includes `language: en` (rule 8 below — body MUST be English), plus required fields `license`, `license_osi`, `cost_model`, `boring_choice`, `synthesis_kind`, the `verifications:` list (AgDR-0156 — subject × mechanism × invocation), conditional `user_validated_date` + `user_validated_by` (when synthesis_kind ∈ {forced-synthesis, meta-policy} OR boring_choice=modern OR cost_model ∈ {paid-only, freemium-gated}), and required `operational_surface` (AgDR-0215 — `false` or a list of `{ tool, locator, inspect }`; the `/sweep` triage surface, not a verification). Body must include `## Baseline & Deviations` (with `Archived:` + `SourceTier:` when Baseline ≠ N/A) and `## Standard search evidence` when synthesis_kind=forced-synthesis. Y-statement must be one paragraph ≤60 words.

Forces structured decision-making and creates an auditable Agent Decision Record (AgDR).

## Trigger

```
/decide "what you're deciding"
/decide which state management library to use
/decide how to implement caching
```

## Process

> **Local extensions — two mandatory gates (per [AgDR-0001](../../../docs/agdr/AgDR-0001-adopt-extended-agdr.md)).** These wire existing governance rules into the procedure; they are **not** upstream me2resh steps. They exist because the upstream skill has neither an existing-records review nor a paved-vs-local scope distinction — the documented gap that lets a generalizable decision be mis-filed as project-local.
>
> - **Gate A — Existing-AgDR review** (run _with_ step 2, before listing options): look the topic up in [`docs/agdr/GOVERNANCE-INDEX.md`](../../../docs/agdr/GOVERNANCE-INDEX.md) + [`docs/agdr/local/AGDR-INDEX.md`](../../../docs/agdr/local/AGDR-INDEX.md) for any overlapping / parent / sibling decision; cite the slug(s); never contradict an executed AgDR without reading it first (forced-retrieval grounding, **AgDR-0182**). If a parent axis already exists, your decision is most likely a **mapping** of it, not a net-new record.
> - **Gate B — Scope gate, paved-road vs AgDR-LOCAL** (run _after_ step 5 Make Decision, before step 6 Generate AgDR): apply the **AgDR-0006** test — _is this generalizable to any SaaS in the same problem class?_ The gate keys on **generalizability, never on consumer count**.
>   - **Yes → paved** `docs/agdr/AgDR-NNNN` (or rewrite-over an existing paved AgDR). Engineering / UX / platform patterns are paved-road material.
>   - **No** (non-generalizable business-domain) **→ local** `docs/agdr/local/AgDR-LOCAL-NNNN`.
>   - If a **generic kernel + a project-specific mapping** coexist, **split them**: kernel paved, mapping local, the mapping's H1 citing `(applies AgDR-NNNN)`. Worked pattern: AgDR-0224↔LOCAL-0030 (module-KIND), AgDR-0229↔LOCAL-0035 (surface-selection), AgDR-0230↔LOCAL-0034 (page-shape).

### 1. Parse Decision Topic

Extract the decision topic from input. If unclear, ask:

```
What technical decision do you need to make?
```

### 2. Gather Context

Identify decision-relevant context only:

- What problem are we solving?
- What constraints exist?
- What's already in the codebase?

### 3. List Options

Present 2-4 options in a table:

```markdown
| Option   | Pros | Cons |
| -------- | ---- | ---- |
| Option A | ...  | ...  |
| Option B | ...  | ...  |
```

### 4. Classify Reversibility

Classify the decision as a **one-way** or **two-way door** (AgDR-0233). A reversible (two-way) choice is cheap to undo — decide fast on ~70% of the information you wish you had (Bezos). An irreversible (one-way) choice warrants deliberation. AND when reliable sources do not cleanly rank the options, choose the most easily reversible one to preserve optionality.

### 5. Make Decision

State the chosen option with justification.

### 6. Generate AgDR

Create file at the path **Gate B** selected — `{project-root}/docs/agdr/AgDR-{NNNN}-{slug}.md` (paved) **or** `{project-root}/docs/agdr/local/AgDR-LOCAL-{NNNN}-{slug}.md` (local). A local mapping of a paved parent uses `id: AgDR-LOCAL-{NNNN}` and an H1 that cites `(applies AgDR-{paved})`:

```markdown
---
id: AgDR-{NNNN}
timestamp: { ISO-8601: YYYY-MM-DDTHH:MM:SSZ }
agent: opencode
model: { model-id from environment }
session: { session-id if available }
trigger: user-prompt
status: executed
language: en
license: { SPDX-id or "Proprietary" or "not-applicable" }
license_osi: { true | false | not-applicable }
cost_model: { free-self-host | free-saas-tier | freemium-gated | paid-only | not-applicable }
cost_exception_reason: { required-iff cost_model is freemium-gated or paid-only }
boring_choice: { boring | modern | forced-move | not-applicable }
boring_exception_reason: { required-iff boring_choice=modern, McKinley "3 paragraphs of pain" }
synthesis_kind: { standard-adoption | forced-synthesis | meta-policy }
user_validated_date: { YYYY-MM-DD } # required-iff R44 trigger fires — STOP and ask user before populating
user_validated_by: { user name } # required-iff R44 trigger fires
operational_surface: false # AgDR-0215 — REQUIRED. `false`, or a list of { tool, locator, inspect } (the /sweep triage surface, NOT a verification)
verifications: # AgDR-0156 — REQUIRED. one or more entries; each is subject × mechanism × invocation + a mechanism-specific path field
  - subject: { code | docs | config | schema | … }
    mechanism: { linter | script | checklist | runbook | config }
    invocation: { automated | manual }
    # exactly one mechanism-specific field, matching `mechanism` above:
    tool: { id } # iff mechanism=linter
    script: { path } # iff mechanism=script
    checklist: { path } # iff mechanism=checklist
    runbook: { path } # iff mechanism=runbook (also needs fragments/runbooks/audit-log/<basename>.log)
    config: { path } # iff mechanism=config
---

# {short title}

> In the context of {context}, facing {concern}, I decided {decision} to achieve {goal}, accepting {tradeoff}.
> (one paragraph, ≤60 words — upstream me2resh Tip 5; state the decision's reversibility — one-way / two-way door — in the {tradeoff} clause, per AgDR-0233)

## Context

{Decision-relevant context only - 2-4 bullets}

## Options Considered

| Option | Pros | Cons |
| ------ | ---- | ---- |
| ...    | ...  | ...  |

## Decision

Chosen: **{option}**, because {justification}.

## Consequences

- {consequence 1}
- {consequence 2}

## Standard search evidence

{Required iff synthesis_kind=forced-synthesis. ≥3 named standards examined and rejected with rationale for each.}

## Baseline & Deviations

**Baseline:** [authoritative source](URL) — **Accessed:** YYYY-MM-DD
**Archived:** https://web.archive.org/web/TIMESTAMP/URL # required iff Baseline ≠ N/A
**SourceTier:** {vendor-docs | vendor-blog | peer-reviewed | standards-body | community-repo | independent-press | personal-blog} # required iff Baseline ≠ N/A
**Alignment:** {Full | Partial | N/A}
{Verified aspects ≥3 / Deviations table / Justification ≥20 chars per Alignment value}

## Artifacts

- {≥3 distinct external URLs — domains MUST NOT be in fragments/citation-quality/ai-farm-denylist.txt}
```

**IMPORTANT (R44 user-validation)**: BEFORE populating `user_validated_date` and `user_validated_by`, you MUST stop and ask the user "Valides-tu cette décision ?" (or equivalent). Wait for explicit yes. Do NOT self-validate — the AGENTS.md instruction forbids it and the hook will BLOCK on missing fields with a stop-message.

### 7. Get Next ID

```bash
# Find highest existing AgDR number — in the series Gate B selected:
#   paved → docs/agdr/AgDR-*.md ; local → docs/agdr/local/AgDR-LOCAL-*.md
ls docs/agdr/AgDR-*.md 2>/dev/null | sort -V | tail -1 | grep -oP 'AgDR-\K\d+'
# Increment by 1, or start at 0001
```

### 8. Return Decision

Output the decision so work can continue:

```
Decision: {chosen option}

AgDR-{NNNN} created at docs/agdr/AgDR-{NNNN}-{slug}.md

Proceeding with: {brief action}
```

## Rules

1. **Always create AgDR** - No decision without a record
2. **Context is minimal** - Only what influenced the decision
3. **Y-statement required** - One-line summary at top
4. **Options table required** - At least 2 options compared
5. **Justification required** - "because" clause mandatory
6. **Timestamp precise** - Full ISO-8601 with time
7. **Slug from title** - Lowercase, hyphens, max 50 chars
8. **Language is `en`** - Frontmatter `language: en` is required and the body MUST be written in English (local extension; enforced by `scripts/git-hooks/agdr-conformance.ts`).
