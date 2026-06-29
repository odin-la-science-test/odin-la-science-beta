---
id: AgDR-0177
timestamp: 2026-05-15T10:00:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: not-applicable
boring_choice: not-applicable
synthesis_kind: forced-synthesis
user_validated_date: 2026-05-15
user_validated_by: Gabriel
operational_surface: false
verifications:
  - subject: code
    mechanism: hash-pin
    config: scripts/git-hooks/agdr-conformance.ts
---

# Eighth local AgDR extension: `synthesis_kind` field — make invention vs adoption mechanically scannable + force user validation on synthesis

> In the context of an AgDR corpus where `boring_choice: not-applicable` overloads "no tool chosen" with "synthesised own discipline", facing the impossibility to scan AgDRs that invent, I decided to add a `synthesis_kind` 3-value enum plus conditional `user_validated_*` fields on R44 triggers, to achieve mechanical scannability and structural user-validation reminder, accepting honor-system limits and ~180-AgDR backfill.

## Context

- **Paved-road existing local AgDR extensions** (per [AgDR-0001](AgDR-0001-adopt-extended-agdr.md), [AgDR-0003](AgDR-0003-license-cost-sources-conformance-extension.md), [AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md), [AgDR-0005](AgDR-0005-baseline-alignment-and-deviations-extension.md), [AgDR-0156](AgDR-0156-architectural-fitness-functions-neal-ford.md), [AgDR-0176](AgDR-0176-citation-source-quality-extension.md)):
 1. `language: en` + blocking hook
 2. License + cost transparency + ≥3 web-sources
 3. `boring_choice` enum + innovation token counter
 4. `## Baseline & Deviations` section with `Baseline:` URL + `Accessed:` date + `Alignment:` enum
 5. Tier framework + typed verification artefact
 6. `Archived:` Wayback URL + `SourceTier:` enum + repo-wide URL verification (R36-R40)
- **The empirical observation that triggered this extension**: across the ~180 AgDRs in the corpus, the `boring_choice: not-applicable` value is used for *two* very different classes of decision:
 - **Class A** — meta/policy AgDRs that synthesise their own discipline because no transverse standard exists at the right granularity (vocabulary borrowed, format invented — e.g. AgDR-0005 Baseline & Deviations, AgDR-0006 override mechanism, AgDR-0176 citation discipline, AgDR-0181 Ansible drift cron pattern)
 - **Class B** — meta/policy AgDRs that are pure internal conventions with no pretention to standards (e.g. naming conventions, internal workflow decisions)
 Both currently labelled `not-applicable`, indistinguishable mechanically. A `grep "boring_choice: not-applicable"` returns both with no way to filter on "which ones invented something the user should validate".
- **The user-validation gap**: an AI-authored AgDR proposing forced-synthesis can ship as `status: executed` without explicit human confirmation. The current hook validates format (R1-R40) but not "did a human acknowledge this invention is necessary". Recent in-paved-road experience (the AgDRs drafted in May 2026) demonstrated that AI agents readily produce forced-synthesis decisions; without a user-validation gate they can land silently.
- **The sourced research finding**: no transverse standard exists for "is this decision an invention or an adoption" classification at decision-record scale. Conceptual matches identified:
 - **NIST SP 800-53B tailoring** distinguishes baseline-adopted vs tailored-with-rationale, but is gov compliance vocabulary, heavy
 - **Academic primary research vs review article** distinction does not translate to dev tooling
 - **ADR / MADR / Y-statements** have no such field
 - **Cargo Cult vs First-Principles** is a blog-post pattern, not a formal classification
- **Vocabulary chosen**:
 - `standard-adoption` borrows from NIST "control adoption" + ISO "conformance"
 - `forced-synthesis` is paved-road-specific (no standard term exists; "synthesis" appears in academic literature as the research-act of combining existing knowledge into new framework)
 - `meta-policy` borrows from policy-as-code vocabulary (OPA, Conftest)
 - The fourth value `full-invention` is **deliberately omitted** — its existence would invite lazy classification. By forcing the author to choose one of the three legitimate values, we structurally pressure honest "I borrowed from standard X" or "I assume internal-only" framing.
- **Why mechanical enforcement (hook) instead of just convention**: the prior six extensions all demonstrated mechanical enforcement prevents drift better than convention.
- **What this extension does NOT guarantee** (honest scope statement):
 - It does **not** verify the substance of "Standard search evidence" — an author can list standards superficially without truly searching. The hook checks the section is present and has ≥3 named standards examined; it does not check if those are the *right* standards.
 - It does **not** prevent an author from labelling a `forced-synthesis` as `meta-policy` to avoid the user-validation gate. The hook cannot detect this dishonest re-labelling. Review remains the substantive quality gate.
 - The `user_validated_*` fields verify a *human declared they validated* — not that the human *understood*. Sycophantic self-validation is possible; the AGENTS.md instruction explicitly forbidding AI self-set is the structural counterweight, not crypto.
- **Why retroactive bulk backfill of all ~180 AgDRs**: per the precedents of [AgDR-0003](AgDR-0003-license-cost-sources-conformance-extension.md) (38 AgDRs), [AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md) (53 AgDRs), [AgDR-0005](AgDR-0005-baseline-alignment-and-deviations-extension.md) (155 AgDRs), [AgDR-0176](AgDR-0176-citation-source-quality-extension.md) (~175 AgDRs). The work is scripted: parse body for "borrowed from" / "no standard exists" / "internal convention" patterns, auto-suggest classification, human review on ambiguous.

## Standard search evidence

(Required by R43 because this AgDR is itself `synthesis_kind: forced-synthesis`.)

Standards examined and rejected as "doesn't fit at this granularity" before deciding to synthesise:

- **NIST SP 800-53B tailoring + compensating controls** (<https://csrc.nist.gov/pubs/sp/800/53/b/upd1/final>) — closest conceptual match (baseline-adopted vs tailored-with-rationale), but gov-oriented compliance vocabulary, heavyweight, presumes a control catalog. Wrong scope for AgDR-scale decisions. <!-- # agdr-skip-url-check -->
- **ISO 9001 conformance assessment vocabulary** — distinguishes "fully conformant", "partial", "non-conformant". Quality-management framing, not decision-record framing.
- **OPA / Conftest waiver mechanism** — runtime exception system, not declarative classification.
- **ADR / MADR / Nygard ADR / me2resh AgDR upstream** (<https://github.com/me2resh/agent-decision-record>, <https://adr.github.io/madr/>) — no such field; closest is `status: superseded` which is orthogonal.
- **Y-statement format** (<https://medium.com/olzzio/y-statements-10eb07b5a177>) — narrative format, no classification axes.
- **Cargo Cult vs First-Principles** — blog-post heuristic, not formal taxonomy.
- **Academic primary research vs review article** — bibliometric distinction, does not translate.

Verdict: no transverse standard exists at AgDR-scale for "invention vs adoption" classification. Synthesis is therefore forced; vocabulary is paved-road-specific (`standard-adoption` borrowed from NIST/ISO conformance language; `forced-synthesis` paved-road-coined; `meta-policy` borrowed from policy-as-code OPA/Conftest).

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Add `synthesis_kind` 3-value enum + R41-R44 hook + bulk backfill (chosen)** | Mechanically scannable; explicit user-validation gate on synthesis; structural pressure against silent invention; orthogonal to `boring_choice`; ~10-15h scripted backfill | One more required field; `forced-synthesis` adds commit friction; backfill substantial |
| Reuse `boring_choice` with two new values (`forced-synthesis`, `meta-policy`) instead of `not-applicable` | No new field | Conflates two orthogonal axes (tool-adoption posture vs synthesis-vs-adoption); breaks AgDR-0004 semantic; would touch ~180 backfill anyway |
| Sub-categorise `boring_choice: not-applicable` with a sub-field `na_kind: synthesis | meta-policy` | Backwards-compatible | Adds nesting complexity; same backfill cost; less scannable than top-level field |
| Two-value enum (`standard-adoption | invented`) | Simpler | Loses the meta-policy distinction (pure internal convention deserves its own bucket); back to the binary problem the user explicitly rejected |
| Four-value enum including `full-invention` | More expressive | Invites lazy classification; defeats the structural-pressure rationale; the user explicitly wanted "no full-invention allowed" |
| Free-form prose section "On invention" | Maximum expressiveness | Not scannable; convention-only drifts; defeats the mechanical-enforcement pattern of the six prior extensions |
| Use `boring_choice: forced-move` for synthesis | Reuses existing enum value | Misuse — `forced-move` is defined for "incumbent decaying → successor", not "no standard exists at this granularity"; the AgDR-0181 review explicitly identified this misuse and reclassified to `not-applicable` (the very gap this extension closes) |
| Defer until SOC2 makes it mandatory | Lower upfront cost | The user-validation gap is real now (AI agents can ship forced-synthesis silently); SOC2 is 12-18 months out; preemptive but proportional |
| Optional / WARN-only field | Lowest friction | Same lazy-claim drift mode all six prior extensions demonstrated mandatory + BLOCK is what works |

## Decision

Chosen: **add `synthesis_kind` 3-value frontmatter field + R41-R44 hook + retroactive bulk backfill**, because (1) **mechanical scannability is the only honest answer to "which AgDRs are inventions the user should challenge"** — `grep "synthesis_kind: forced-synthesis"` returns the list, currently impossible because `boring_choice: not-applicable` overloads two distinct classes; (2) **the explicit user-validation gate on `forced-synthesis`** closes the gap that AI agents can ship inventions silently — recent in-paved-road experience (the AgDRs drafted May 2026) demonstrated this risk concretely; (3) **the absence of a `full-invention` value is structural pressure** for honest classification — author must either find standards to borrow from (proving they searched) or assume meta-policy honestly; (4) **orthogonality with `boring_choice`** keeps the two axes clean: McKinley boring-vs-modern is about *tool-adoption posture*, synthesis-vs-adoption is about *AgDR-vs-existing-standards posture*; (5) **the alternatives are eliminated**: reusing `boring_choice` conflates orthogonal axes; sub-categorising `not-applicable` is less scannable; two-value reverts to the binary the user rejected; four-value invites lazy classification; prose-only drifts; misusing `forced-move` was explicitly rejected during AgDR-0181 review; deferring leaves the user-validation gap open; optional drifts; (6) **trade-offs accepted**: one more required field, write-time friction on `forced-synthesis` (must populate `user_validated_*` fields after explicit user yes), ~10-15h scripted backfill of ~180 AgDRs. This AgDR is itself `synthesis_kind: forced-synthesis` — recursive honesty: no standard exists for this classification scheme, vocabulary is paved-road-specific, the user validated this AgDR via the `user_validated_date` + `user_validated_by` frontmatter fields per R44.

## Consequences

- **New required frontmatter fields** in every AgDR:

 ```yaml
 synthesis_kind: standard-adoption | forced-synthesis | meta-policy   # always required
 user_validated_date: 2026-05-15                                       # conditional — see R44 triggers
 user_validated_by: <name>                                             # conditional — see R44 triggers
 ```

 The two `user_validated_*` fields are required iff any of: `synthesis_kind ∈ {forced-synthesis, meta-policy}`, `boring_choice: modern`, or `cost_model ∈ {paid-only, freemium-gated}` (R44 trigger conditions — full enumeration below).

- **Field semantics**:
 - **`standard-adoption`** — the AgDR adopts a named standard tel quel (e.g. ESLint, Prometheus, Conventional Commits, RFC 9110, OWASP ASVS). The Baseline & Deviations section typically has `Alignment: Full` or `Partial` with deviations from the named standard. No user-validation fields required (the standard carries the authority).
 - **`forced-synthesis`** — the AgDR synthesises its own format/rules because no transverse standard exists at the right granularity. Vocabulary borrowed from named standards (must be listed in a `## Standard search evidence` body section per R43). Examples: AgDR-0005 (Baseline & Deviations format), AgDR-0006 (override mechanism), AgDR-0176 (citation discipline), AgDR-0181 (Ansible drift cron pattern), this AgDR. **REQUIRES `user_validated_date:` + `user_validated_by:` frontmatter fields** (R44 — see below).
 - **`meta-policy`** — pure internal convention without pretention to a standard (e.g. naming conventions, repo layout choices, internal workflow). No `## Standard search evidence` section needed. **REQUIRES `user_validated_date:` + `user_validated_by:` frontmatter fields** (R44 — pure-internal policy still needs explicit user buy-in, AI agents cannot self-decide repo conventions).

- **Hook updates** in [scripts/git-hooks/agdr-conformance.ts](../../scripts/git-hooks/agdr-conformance.ts) — **shipped** alongside R33-R40 from AgDR-0176:
 - **R41 (BLOCKING) — `synthesis_kind` presence**: every AgDR file must have a `synthesis_kind:` frontmatter key. BLOCK on absence.
 - **R42 (BLOCKING) — `synthesis_kind` enum**: value MUST be one of `standard-adoption`, `forced-synthesis`, `meta-policy`. BLOCK on any other value (including `full-invention` — explicitly forbidden).
 - **R43 (BLOCKING) — `forced-synthesis` requires Standard search evidence**: when `synthesis_kind: forced-synthesis`, the body must contain a `## Standard search evidence` section listing **at least 3 named standards** examined and rejected as "doesn't fit at this granularity". BLOCK on absence or count < 3.
 - **R44 (BLOCKING) — user-validation fields required on high-stakes decisions**: when ANY of the following conditions is true, both `user_validated_date:` (ISO `YYYY-MM-DD`) and `user_validated_by:` (free-form name) frontmatter fields MUST be present:
   - `synthesis_kind: forced-synthesis` (inventing a discipline)
   - `synthesis_kind: meta-policy` (pure internal convention — needs explicit user buy-in)
   - `boring_choice: modern` (innovation token spent per McKinley — defined in [AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md))
   - `cost_model ∈ {paid-only, freemium-gated}` (real money committed — defined in [AgDR-0003](AgDR-0003-license-cost-sources-conformance-extension.md))

   Additionally: BLOCK `status: executed` on any AgDR meeting one of the above trigger conditions if `user_validated_*` fields are absent. The hook error message MUST be addressed to an AI agent in plain language: stop, ask the user "Valides-tu ?", wait for explicit yes, then fill the fields with today's date and the user's name. The fields are on the honor system — the structural counterweight is the hook's clear stop-message + the AGENTS.md instruction forbidding self-validation, not cryptographic enforcement.
 - **R47 (BLOCKING) — impossible cell**: reject `boring_choice: not-applicable` combined with `synthesis_kind: standard-adoption`. Rationale (per multi-agent review 2026-05-15): if an AgDR adopts a named standard, it IS choosing a tool/artefact (the standard itself has an adoption posture — Conventional Commits is `boring`, a 2024 RFC may be `modern`), so `boring_choice: not-applicable` is contradictory. BLOCK with explicit message pointing the author to set `boring_choice` to the actual posture of the adopted standard.

- **Templates updated**:
 - [docs/agdr/agdr-template.md](agdr-template.md) — local-extensions list goes from 6 to 7; new `synthesis_kind` row in frontmatter table; new `## Standard search evidence` section grammar shown for `forced-synthesis` cases.
 - [docs/agdr/agdr-template-short.md](agdr-template-short.md) — adds `synthesis_kind` to the short frontmatter.

- **Retroactive bulk backfill** of all ~180 pre-existing AgDRs in a single scripted pass:
 - For each AgDR file: parse the body for patterns ("borrowed from", "no transverse standard", "internal convention", "vendor-blessed adoption") to auto-suggest `synthesis_kind`. Default suggestion priority:
  - If body cites a single named standard adopted tel quel → `standard-adoption`
  - If body says "no standard exists" / "synthesises" / mentions vocabulary-borrowing → `forced-synthesis`
  - If body has no external references and is pure internal-policy → `meta-policy`
 - Human review on ambiguous (~30s per AgDR). For `forced-synthesis` candidates without a `## Standard search evidence` section, the backfill scripts adds a placeholder section quoting the existing rationale that's already in the body.
 - **Hook activation order**: backfill commits first, R41-R44 flip from advisory to BLOCK only after the full corpus is conformant. Same atomic-migration pattern as the prior six extensions.

- **Going forward**: every new AgDR carries `synthesis_kind`. AI-authored AgDRs meeting any R44 trigger condition cannot ship as `executed` without the `user_validated_*` fields populated after explicit user yes — the structural reminder gate.

- **Corpus-level signal — danger-zone detection**: per multi-agent review 2026-05-15, the cross-product of `boring_choice` and `synthesis_kind` carries information that fusing the two fields would destroy:
 - `boring` + `forced-synthesis` = healthy paved road (novel glue over proven parts) — the dominant pattern of the 7 local extensions
 - `modern` + `standard-adoption` = calculated bet on an emerging standard
 - **`modern` + `forced-synthesis` = danger zone** (shiny tool + invented discipline) → review priority
 A simple grep flags the danger-zone AgDRs for extra scrutiny:
 ```sh
 grep -lE '^boring_choice: modern' docs/agdr/*.md \
   | xargs grep -lE '^synthesis_kind: forced-synthesis'
 ```
 No new hook rule — the metric is opportunistic, the discipline is the grep being available.

- **Limits acknowledged**:
 - **Honest dis-classification**: an author can label `forced-synthesis` as `meta-policy` (both trigger R44 user-validation — but `meta-policy` skips the `## Standard search evidence` requirement of R43). The hook cannot detect this dishonest re-labelling. Review remains the substantive quality gate.
 - **Standard search evidence superficiality**: R43 checks ≥3 named standards listed; it does not check if those are the *right* standards. Sycophantic listing possible.
 - **`user_validated_*` are on the honor system**: an AI agent can technically self-set the fields without asking. The hook BLOCKs absence and emits a clear stop-message addressed to the agent ("Stop. Ask the user. Wait for yes. Then fill these fields."); the AGENTS.md instruction explicitly forbids self-validation. This is structural pressure, not crypto. A determined cheater bypasses; a well-aligned agent obeys.
 - **`synthesis_kind` is itself meta-classification**: this field classifies the AgDR's posture relative to standards; it does not classify the AgDR's *quality*. A `standard-adoption` AgDR can still be a bad decision; a `forced-synthesis` AgDR can be excellent. Use alongside, not instead of, review.
 - **Deferred 4th value `extend`**: a multi-agent review (2026-05-15) suggested adding `extend` as a 4th `synthesis_kind` value between `standard-adoption` and `forced-synthesis` — for cases where the AgDR adopts a standard verbatim and adds local extensions (which is arguably what the 7 local AgDR extensions over me2resh upstream actually do: they keep the upstream Y-statement / Options / Decision / Consequences structure and add fields/sections without breaking the format). Deferred: if after backfill of ~180 AgDRs many `forced-synthesis` candidates turn out to be `extend`, split the enum then. Premature now.

- **Re-evaluation triggers**:
 - Upstream `me2resh/agent-decision-record` adds an equivalent field → drop the local extension and re-vendor.
 - The 3-value enum proves insufficient (e.g. a new category like `partial-adoption-with-extension`) → add value with documented rationale.
 - R44 user-validation gate becomes too noisy (most commits BLOCK on signature/ack) → reconsider whether the gate is too tight.
 - SOC2 audit specifically requires a "decision-classification" artifact format → align the enum values to the audit-blessed vocabulary.

- **Migration path** if superseded: revert the hook diff (R41-R44) + remove the `synthesis_kind` line from all AgDR frontmatter (mechanical reverse of the backfill script).

## Baseline & Deviations

**Baseline:** [None applicable](N/A) — **Accessed:** 2026-05-15
**Archived:** N/A
**SourceTier:** N/A
**Alignment:** N/A

**Justification:** Meta/policy AgDR creating its own local synthesis-classification discipline. Same posture as the six prior local extensions: vocabulary borrowed from named standards (NIST tailoring, ISO conformance, OPA/Conftest policy-as-code), format invented at minimum because no transverse standard exists at AgDR-scale for "invention vs adoption" classification (see `## Standard search evidence` section above for the full search list). This AgDR is itself `synthesis_kind: forced-synthesis` — recursive honesty.

## Artifacts

- This AgDR
- [scripts/git-hooks/agdr-conformance.ts](../../scripts/git-hooks/agdr-conformance.ts) — conformance hook (to be extended with R41-R44)
- [docs/agdr/agdr-template.md](agdr-template.md) — full template (to be updated with the new field + `## Standard search evidence` section grammar)
- [docs/agdr/agdr-template-short.md](agdr-template-short.md) — short template (to be updated)
- Predecessor extensions: [AgDR-0001](AgDR-0001-adopt-extended-agdr.md), [AgDR-0003](AgDR-0003-license-cost-sources-conformance-extension.md), [AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md), [AgDR-0005](AgDR-0005-baseline-alignment-and-deviations-extension.md), [AgDR-0156](AgDR-0156-architectural-fitness-functions-neal-ford.md), [AgDR-0176](AgDR-0176-citation-source-quality-extension.md)
- NIST SP 800-53B (Tailoring + Compensating Controls — closest conceptual match for adoption-vs-invention classification, rejected as too gov-heavy): <https://csrc.nist.gov/pubs/sp/800/53/b/upd1/final> <!-- # agdr-skip-url-check -->
- ISO 9001 conformance assessment vocabulary (referenced for the `standard-adoption` value): <https://www.iso.org/iso-9001-quality-management.html>
- OPA / Conftest policy-as-code (referenced for the `meta-policy` value): <https://www.openpolicyagent.org/>
- ADR / MADR upstream (referenced as having no equivalent field): <https://adr.github.io/madr/>
- me2resh/agent-decision-record (vendored upstream): <https://github.com/me2resh/agent-decision-record>
- Y-statement format reference: <https://medium.com/olzzio/y-statements-10eb07b5a177>
- Memory references: [feedback_methodology_agdr_for_fast_changing_landscapes](C:/Users/Gabriel/.claude/projects/c--Users-Gabriel-temp/memory/feedback_methodology_agdr_for_fast_changing_landscapes.md), [feedback_agdr_workflow](C:/Users/Gabriel/.claude/projects/c--Users-Gabriel-temp/memory/feedback_agdr_workflow.md)
