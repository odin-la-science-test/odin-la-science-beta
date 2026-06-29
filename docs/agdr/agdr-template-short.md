# AgDR Short Template

> **Vendored** from [me2resh/agent-decision-record](https://github.com/me2resh/agent-decision-record) `agdr-template-short.md` at commit `3186bc9` (2026-02-08).
> **Local extensions** (see [AgDR-0001](AgDR-0001-adopt-extended-agdr.md), [AgDR-0003](AgDR-0003-license-cost-sources-conformance-extension.md), [AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md), [AgDR-0005](AgDR-0005-baseline-alignment-and-deviations-extension.md), [AgDR-0156](AgDR-0156-architectural-fitness-functions-neal-ford.md), [AgDR-0176](AgDR-0176-citation-source-quality-extension.md), [AgDR-0177](AgDR-0177-synthesis-kind-extension.md)):
> 1. `language: en` required.
> 2. `license`, `license_osi`, `cost_model` required.
> 3. `## Artifacts` must cite ≥3 distinct external URLs.
> 4. `boring_choice` ∈ {`boring`, `modern`, `forced-move`, `not-applicable`} required. `modern` requires `boring_exception_reason`. Hook WARNs at >3 modern (Dan McKinley budget).
> 5. `## Baseline & Deviations` body section required: `Baseline:` URL + `Accessed:` date + `Alignment:` ∈ {`Full`, `Partial`, `N/A`} with appropriate sub-fields. Hook WARNs when accessed > 6 months ago.
> 6. `verifications:` list required (per [AgDR-0156](AgDR-0156-architectural-fitness-functions-neal-ford.md)) — ≥1 fitness function as `subject × mechanism × invocation` + the mechanism's artefact field, or `verifications: []` when nothing is verifiable (an absent key fails the hook). Enums: `subject` ∈ {template, code, deployment, runtime, process}, `mechanism` ∈ {hash-pin, script, linter, test, metric, monitor, checklist, runbook}, `invocation` ∈ {automated, manual}. Full spec in [AgDR-0156](AgDR-0156-architectural-fitness-functions-neal-ford.md) §1–§5. `mechanism ∈ {checklist, runbook}` follow-through (audit-log + staleness metric) per [AgDR-0178](AgDR-0178-tier-3-4-fitness-function-follow-through-audit-log-prometheus.md).
> 7. `## Baseline & Deviations` must additionally include `Archived:` (Wayback URL) + `SourceTier:` (enum: vendor-docs, vendor-blog, peer-reviewed, standards-body, community-repo, independent-press, personal-blog) when `Baseline:` is not N/A. Cited domains MUST NOT appear in `fragments/citation-quality/ai-farm-denylist.txt`.
> 8. `synthesis_kind` ∈ {`standard-adoption`, `forced-synthesis`, `meta-policy`} required. `forced-synthesis` requires `## Standard search evidence` body section with ≥3 named standards. `user_validated_date` (YYYY-MM-DD) + `user_validated_by` (name) required when ANY of: `synthesis_kind ∈ {forced-synthesis, meta-policy}`, `boring_choice: modern`, `cost_model ∈ {paid-only, freemium-gated}`. Hook BLOCKs `boring_choice: not-applicable` + `synthesis_kind: standard-adoption`. Y-statement BLOCK > 60 words, WARN > 40 words (per upstream Tip 5).
> 9. `operational_surface:` required (per [AgDR-0215](AgDR-0215-operational-surface-frontmatter-and-sre-inventory.md)) — `false`, OR a list of `{ tool, locator, inspect }` declaring the inspectable surface(s) this decision exposes (the `/sweep` triage inventory in `docs/sre/operational-surfaces.md`). NOT a verification. Absent key fails the hook (R52).

A minimal template for straightforward decisions.

```markdown
---
id: AgDR-{NNNN}
timestamp: {YYYY-MM-DDTHH:MM:SSZ}
agent: {agent-name}
model: {model-id}
trigger: {trigger}
status: executed
language: en
license: {SPDX-id-or-"not-applicable"}
license_osi: {true | false | not-applicable}
cost_model: {free-self-host | free-saas-tier | freemium-gated | paid-only | not-applicable}
boring_choice: {boring | modern | forced-move | not-applicable}
synthesis_kind: {standard-adoption | forced-synthesis | meta-policy}
user_validated_date: {YYYY-MM-DD} # required-iff R44 trigger (synthesis/meta/modern/paid)
user_validated_by: {name} # required-iff R44 trigger
operational_surface: false # AgDR-0215 — REQUIRED. `false` or a list of { tool, locator, inspect }; the /sweep triage surface, NOT a verification
verifications: # AgDR-0156 — ≥1 fitness function, or `[]` if nothing verifiable
  # subject ∈ {template|code|deployment|runtime|process} · mechanism ∈ {hash-pin|script|linter|test|metric|monitor|checklist|runbook} · invocation ∈ {automated|manual}
  # artefact: hash-pin→config:(+sha256: under templates/**) · script/linter/test/metric/monitor→script:|tool:(+expect: for deployment/runtime) · checklist→checklist: · runbook→runbook:
  - subject: { code }
    mechanism: { hash-pin }
    invocation: { automated }
    config: { path }
---

# {Title}

> In the context of {context}, facing {concern}, I decided {decision} to achieve {goal}, accepting {tradeoff}.

## Options Considered
| Option | Pros | Cons |
|--------|------|------|
| A |... |... |
| B |... |... |

## Decision
Chosen: **{Option}**, because {justification}.

## Baseline & Deviations
**Baseline:** [authoritative source](URL) — **Accessed:** YYYY-MM-DD
**Alignment:** {Full | Partial | N/A}
{Verified aspects list (≥3) if Full / Deviations table if Partial / Justification (≥20 chars) if N/A}

## Artifacts
- {>=3 distinct external URLs}
```

## When to Use

Use the short template when:
- Only 2-3 options were considered
- Context is already well understood
- Consequences are straightforward
- A handful of authoritative URLs is enough to back the decision

Use the [full template](agdr-template.md) for complex decisions with multiple stakeholders or significant consequences.
