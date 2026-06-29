---
id: AgDR-0233
timestamp: 2026-06-11T00:00:00Z
agent: claude-code
model: claude-fable-5
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: not-applicable
boring_choice: boring
synthesis_kind: meta-policy
user_validated_date: 2026-06-11
user_validated_by: Gabriel Mille
operational_surface: false
verifications:
  - subject: process
    mechanism: checklist
    invocation: manual
    checklist: templates/.opencode/skills/decide/SKILL.md
---

# Reversibility reflex in the decision process — classify one-way vs two-way doors to calibrate deliberation speed, and tiebreak toward the most reversible option when evidence is inconclusive, installed advisory (skill prompt + template line), no new frontmatter field

> In the context of the `/decide` process, facing over-deliberation on reversible calls and inconclusive option ranking, I decided to add an advisory reversibility reflex — classify one-way/two-way doors to calibrate speed, and tiebreak toward the most reversible option when evidence is inconclusive — installed as a skill prompt plus one template line, accepting honour-system-only enforcement.

## Context

- The `/decide` skill ([AgDR-0001](AgDR-0001-adopt-extended-agdr.md)) already forces structured comparison, a Y-statement, and `## Baseline & Deviations`, but it gives no signal on **how fast** to decide. The observed failure mode is over-deliberation: a fully-reversible choice (a `boring_choice` between two interchangeable libraries, a layout default) gets the same heavyweight treatment as an irreversible one (a database engine, a public API contract). Bezos names this exact pathology — applying the Type 1 process to Type 2 decisions yields "slowness, unthoughtful risk aversion, failure to experiment".
- When reliable sources/refs genuinely do **not** cleanly rank the options (the AgDR corpus already privileges sourced reasoning over taste, AgDR-0176), the process has no principled tiebreak and stalls. "Preserve optionality / decide at the last responsible moment" (Poppendieck) supplies one: when evidence is inconclusive, the most easily reversible option is the lowest-regret pick.
- The corpus is deliberately anti-bloat: [AgDR-0159](AgDR-0159-agents-md-authoring-discipline.md) (authoring budget — non-inferable detail only) and [AgDR-0221](AgDR-0221-skill-command-authoring-discipline.md) (the same discipline extended to skills — principle over enumeration) push back on every new required field or step. A reversibility *value* is a judgment already implicit in the Y-statement tradeoff clause and `## Consequences`; promoting it to an enforced frontmatter field would add schema weight for a signal the body can already carry.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| A — Mandatory `reversibility:` frontmatter field, enforced by the conformance hook | Machine-checkable; never silently skipped; queryable across the corpus | Frontmatter bloat (against AgDR-0159 / AgDR-0221); a hook change + a one-shot migration of the existing corpus; over-engineers an advisory reflex into a gate; itself a near-one-way door (fields are sticky once authors depend on them) |
| **B — Advisory: a reversibility prompt step in the `/decide` skill + a one-line reminder in the AgDR body template; verdict expressed in the existing Y-statement tradeoff clause / `## Consequences` (chosen)** | Lightest install (two text edits, no schema, no migration); respects the anti-bloat floor; reuses the existing Y-statement/Consequences slot; is itself a two-way door — trivially promotable to A if skipping is observed | Honour-system only (no mechanical gate); relies on the author reading the prompt |
| C — Do nothing | Zero change | The over-deliberation persists; the inconclusive-ranking stall has no principled exit; a widely-referenced, boring mental model stays unused |

## Decision

Chosen: **Option B**, because it is the lightest install that delivers both usages and **because** it respects the AgDR-0159 / AgDR-0221 anti-bloat authoring discipline — the reversibility verdict is a judgment the existing Y-statement tradeoff clause and `## Consequences` already carry, so a new enforced frontmatter field (Option A) would add schema weight for a signal the body expresses for free. The reflex has two usages: **(1) calibrate deliberation speed** — classify the decision as reversible (two-way door, decide fast at ~70% of the information) vs irreversible (one-way door, decide slowly and methodically), per Bezos; **(2) tiebreak among options** — *when* reliable sources/refs do **not** cleanly rank the candidates, choose the most easily reversible option (preserve optionality / last responsible moment), per Poppendieck. Option A is rejected as premature enforcement; Option C leaves a known pathology unaddressed. This record is **self-consistent**: choosing B over A is itself a two-way door — B can be promoted to A later at low cost, so the lightest reversible install is correct under its own rule. 0 innovation tokens: the one-way/two-way-door model and last-responsible-moment are established, widely-referenced incumbents.

### 1. `/decide` skill gains a reversibility step

The skill prompt gains a step: *classify the decision one-way (irreversible) vs two-way (reversible); calibrate speed accordingly (two-way → decide fast at ~70% info; one-way → deliberate); and when the sourced evidence does not cleanly rank the options, break the tie toward the most easily reversible option.* Advisory — it shapes the deliberation, it does not gate the commit.

### 2. AgDR body template gains a one-line reminder

The template ([docs/agdr/agdr-template.md](agdr-template.md)) gains a one-line reminder near the Y-statement / `## Consequences` guidance: *state the reversibility verdict (one-way / two-way door) in the tradeoff clause or Consequences; if options tied on evidence, prefer the reversible one.* No new section, no new field.

### 3. The verdict lives in existing slots — no new frontmatter field

The reversibility verdict is expressed in the **existing** Y-statement `accepting {tradeoff}` clause and/or `## Consequences` (several executed AgDRs already write a `**Reversible:**` consequence line, e.g. [AgDR-0231](AgDR-0231-polymorphic-entity-identifiers-canonical-slug.md)). No `reversibility:` frontmatter key is added; the conformance hook is unchanged.

## Consequences

- The `/decide` skill carries a reversibility step (classify → calibrate speed → tiebreak-when-inconclusive); authors get an explicit cue to decide reversible calls fast and to break evidence-ties toward optionality.
- The AgDR body template carries a one-line reminder; the verdict surfaces in the Y-statement tradeoff clause / `## Consequences`, reusing slots that already exist.
- **No** new mandatory frontmatter field; the conformance hook is untouched and the [AgDR-0159](AgDR-0159-agents-md-authoring-discipline.md) / [AgDR-0221](AgDR-0221-skill-command-authoring-discipline.md) authoring budget is respected — anti-bloat preserved.
- Precedent reinforced: each process-extension is its own record ([AgDR-0003](AgDR-0003-license-cost-sources-conformance-extension.md) license/cost, [AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md) boring-choice, [AgDR-0005](AgDR-0005-baseline-alignment-and-deviations-extension.md) baseline) — this is the reversibility extension in the same lineage.
- **Reversible (two-way door):** the install is two advisory text edits with no schema or migration; reverting is deleting them. **Trip-wire → promote to Option A** (an enforced `reversibility:` frontmatter field) **iff** authors are observed skipping the reflex — at which point the advisory honour-system has empirically failed and a mechanical gate is justified.

## Baseline & Deviations

**Baseline:** [None applicable](N/A) — **Accessed:** 2026-06-10
**Alignment:** N/A

**Justification:** Meta-policy AgDR extending the paved-road's own decision *process* — there is no vendor or canonical-spec baseline to configure against. The two external mental models it adopts (Bezos's Type 1/Type 2 one-way/two-way doors; Poppendieck's last-responsible-moment / preserve-optionality) are reasoning frameworks cited as sources, not tools whose documented defaults we deviate from. Alignment is *partial in spirit* — the classification and decision-velocity ideas are adopted and applied to AgDR tooling rather than org-wide governance, the install is kept advisory rather than mandatory, and usage (2) (reversibility as an inconclusive-evidence tiebreaker) *extends* Bezos's original speed-calibration framing — but with no software baseline to align a configuration against, the record is its own baseline.

## Artifacts

- This AgDR
- [Jeff Bezos — 2015 Letter to Shareholders (PDF)](https://s2.q4cdn.com/299287126/files/doc_financials/annual/2015-Letter-to-Shareholders.PDF) — primary — "Some decisions are consequential and irreversible or nearly irreversible — one-way doors — and these decisions must be made methodically, carefully, slowly… most decisions aren't like that — they are changeable, reversible — they're two-way doors"; misapplying the Type 1 process to Type 2 decisions yields "slowness, unthoughtful risk aversion, failure to experiment sufficiently, and consequently diminished invention" (the ~70%-information rule of thumb is from the **2016** letter, cited as such, not 2015)
- [CNBC — Jeff Bezos: one-way vs two-way door decisions framework (2018)](https://www.cnbc.com/2018/11/19/jeff-bezos-simple-strategy-for-answering-amazons-hardest-questions--.html) — independent-press — secondary restatement of the Type 1/Type 2 door framework and "decide quickly on reversible decisions"
- [Wikipedia — Lean software development: "decide as late as possible" / last responsible moment](https://en.wikipedia.org/wiki/Lean_software_development) — community-repo — Poppendieck's deferral principle: keep options open and decide at the last responsible moment, "the moment at which failing to make a decision eliminates an important alternative"
- [Jeff Atwood — The Last Responsible Moment](https://blog.codinghorror.com/the-last-responsible-moment/) — personal-blog — restatement of the last-responsible-moment / preserve-optionality reasoning that grounds usage (2), the inconclusive-evidence tiebreak
- The `/decide` skill ([templates/.opencode/skills/decide/SKILL.md](../../templates/.opencode/skills/decide/SKILL.md)) — the advisory reversibility step lands here
- The AgDR body template ([docs/agdr/agdr-template.md](agdr-template.md)) — the one-line reminder lands here
- Sibling process-extension AgDRs: [AgDR-0003](AgDR-0003-license-cost-sources-conformance-extension.md), [AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md), [AgDR-0005](AgDR-0005-baseline-alignment-and-deviations-extension.md); anti-bloat authoring discipline: [AgDR-0159](AgDR-0159-agents-md-authoring-discipline.md), [AgDR-0221](AgDR-0221-skill-command-authoring-discipline.md)
