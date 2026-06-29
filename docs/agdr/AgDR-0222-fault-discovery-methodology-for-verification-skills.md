---
id: AgDR-0222
timestamp: 2026-06-03T11:00:00Z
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
revised_date: 2026-06-22
revised_reason: "Extended from a pure fault-DISCOVERY methodology to also decide finding-RESOLUTION routing. Once the pre-sink adversarial triage confirms a judgment-finding, it is dispositioned by *resolvability*: deterministic oracle -> auto-fix; settled by a fetchable authoritative source -> the AI applies it (reversible+low-blast-radius -> auto; hardens into a one-way door OR high-blast-radius -> propose -> PO validates); no source but low-stakes+well-specified+reversible -> the AI acts as proxy and the PO flips if wrong; no source + consequential/contested/expertise-gap -> escalate to a human whose tacit judgment is a legitimate basis, AI prepares, a NAMED owner decides; no source + pure goal/strategy/taste -> the PO decides; PO already parked -> deferred. This RETIRES the flat 'advise-only pile' (the `advisory` label) — `needs-po-review` absorbs escalate+decide, source/low-stakes go to the AI. Grounded by adversarial web research: Bezos 2015 reversibility (a spectrum + cost/blast-radius + a guard against mis-classifying a one-way door, NOT a binary); Metz wrong-abstraction asymmetry SCOPED to coincidental duplication (true shared-knowledge still unified); Barr oracle-problem (the spine); EU AI Act Art.14 human-oversight BOUNDED by MT-Bench LLM-as-judge for low-stakes well-specified calls (and a rubber-stamp human is not oversight); Polanyi tacit knowledge as a THIRD basis beyond the false source-XOR-subjective binary. Revised 2026-06-22: added a 4th routing guard 'Capability is not routing' after an autonomous drain over-escalated Docker-dependent backend fixes to the PO. _Can't-verify-here_ is a CAPABILITY fact on an axis orthogonal to authority/resolvability (authority != capability — the explicit-allocation-of-functions/authority/responsibility literature on automation design), so a source-settled finding the agent cannot verify in its current environment is NEVER `needs-po-review`: provisionable capability -> provision it, verify, then apply; genuinely-unavailable capability -> HALT and surface the capability need (do NOT blind-ship the unverified fix — verify-before-merge AgDR-0018 stands — and a halt-for-capability is NOT a PO judgment-decision). Escalating the automatable residual to a human is Bainbridge's documented irony. PO-validated 2026-06-22 (Gabriel)."
operational_surface: false
verifications:
  - subject: code
    mechanism: checklist
    invocation: manual
    checklist: fragments/checklists/verification-skill-fault-discovery.md
---

# Fault-discovery methodology for verification skills: breadth × depth × effectiveness — and finding-resolution routing

> In the context of verification skills, facing that enumeration under-finds faults and that a confirmed judgment-finding has no obvious resolver, I decided a breadth/depth/effectiveness discovery methodology plus routing each confirmed finding by resolvability (source → AI, expertise-gap → human, goal → PO), accepting a spectrum, not binaries.

## Context

- The testing family covers strategy (AgDR-0111), exhaustive _breadth_ via fitness functions (AgDR-0156), tools/surfaces (AgDR-0115/0117/0120/0199), and skill authoring (AgDR-0221). **None decides which fault-finding techniques a verifier applies per item, nor what happens to a finding once confirmed.**
- Today `pentest` has depth (Schemathesis property/contract-fuzz, Nuclei, generation + deterministic oracle); `browser-test`/`api-test` are largely breadth-only — they "touch" each discovered item once.
- Enumerating the surface guarantees we don't _skip_ an item; it does not guarantee we _exercise_ it hard enough to reveal faults. The two are orthogonal axes.
- **Disposition gap (2026-06-20):** the judgment-tier findings (the LLM-judgment surfaces) were filed under a flat `advisory` "advise-only, never auto-fixed" pile. That pile is an _opinion-of-better_ the LLM cannot legitimately assert, and a pile-to-ignore both hides real work and de-skills its owner (Bainbridge, _Ironies of Automation_). It needs replacing with an explicit routing keyed on **how the finding would actually be resolved**.

## Options Considered

| Option                                             | Pros                                                                                                                             | Cons                                                                                              |
| -------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| **A. breadth × depth × effectiveness methodology** | finds interaction/deep faults breadth misses; oracle problem handled (metamorphic); fault-finding power is _measured_ (mutation) | added per-item cost; some surfaces admit only part of it                                          |
| B. breadth-only enumeration (status quo)           | cheap, simple                                                                                                                    | misses interaction faults (NIST: most bugs from 1–2 params); no proof the verifier finds anything |
| C. ad-hoc per skill                                | flexible                                                                                                                         | inconsistent, unmeasured; cannot answer "are our verifiers actually good?"                        |

For the **disposition** of a confirmed finding (added 2026-06-20):

| Option                                                              | Pros                                                                                              | Cons                                                                              |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| **D. Resolvability routing (chosen)** — route by what resolves it   | no "AI judges better" pile; AI owns the sourced + reversible work; PO only validates/escalates/decides | a spectrum to maintain; the AI must self-classify resolvability                    |
| E. Keep the flat `advisory` advise-only pile                        | one label, simple                                                                                 | opinion-of-better the LLM can't assert; hides work; de-skills owner (Bainbridge)  |
| F. Auto-fix everything an LLM judges                                 | maximally autonomous                                                                              | LLM-as-final-oracle on contested/consequential calls (EU AI Act Art.14 violation) |

## Decision

Chosen: **A**, because enumeration is necessary but not sufficient — NIST data shows most defects arise from 1–2 parameter interactions that a single "touch" never exercises, and without an effectiveness measure a green verifier proves nothing. A verifier maximizes fault discovery as:

1. **Breadth** — enumerate the whole surface from a source-of-truth (the AgDR-0156 / AgDR-0221 discovery invariant); never skip an item. [AgDR-0228](AgDR-0228-capability-coverage-manifest-and-ledger.md) **persists this axis** as a capability-coverage manifest + diffable ledger (the should-exist denominator `T`), so breadth is provable run-over-run and a coded-but-unwired surface is surfaced rather than silently un-enumerated.
2. **Depth** — per item, _generate adversity_ where inputs vary: **coverage-guided fuzzing**, **property-based** generation, or **combinatorial/pairwise** (NIST: 1–2-way interaction coverage ≈ exhaustive at 20×–700× fewer tests). The **oracle** is **deterministic** where ground-truth exists; otherwise a **metamorphic relation** (equivalent inputs → equivalent outputs), which resolves the test-oracle problem. An **LLM is never the oracle** (consistent with AgDR-0199) — it may only generate inputs or triage findings.
3. **Effectiveness** — prove fault-finding power with a **mutation score** or **coverage criterion**, or document why none applies on that surface.

A corollary of decision-point 2's _LLM-never-the-oracle_: where the surface affords **no deterministic or metamorphic oracle** — i.e. the per-item finding **is** an LLM judgment against a rule/rubric (`full-audit`; the **judgment tier** of `craft-sweep` / `ux-sweep` / `needs-sweep`) — the LLM's _triage_ role becomes **mandatory, not optional**. Each candidate finding MUST pass an **independent, fresh-context, refute-stance adversarial triage before the sink**. Verdicts: **CONFIRMED** (refutation failed → route per §"Finding-resolution routing"), **FALSE_POSITIVE** (drop with a logged reason), **UNCERTAIN** (file flagged, or hold). **Exempt**: findings already adjudicated by a deterministic detector (jscpd / knip / ESLint, a runtime test pass/fail) or a metamorphic relation.

Applied per surface: `pentest` instantiates depth + the axis-D triage gate; `api-test` gains property/contract fuzz + combinatorial inputs; `browser-test` gains metamorphic relations over fuzzed viewports/states; `full-audit` uses rule-coverage as effectiveness + the mandatory triage gate; `craft-sweep` / `ux-sweep` / `needs-sweep` gate **only their judgment tier**.

### Finding-resolution routing (2026-06-20 extension)

A finding that survives the triage above (**CONFIRMED**, or flagged **UNCERTAIN**) is dispositioned by the discriminator **"what would it take to resolve it?"** — a spectrum, not a binary, because the evidence (below) shows every clean either/or leaks:

| Finding resolves via…                                                            | Disposition                                                                                                 | Label             |
| -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ----------------- |
| a **deterministic oracle / mechanical detector**                                 | **auto-fix** (the gate tier)                                                                                | gate/`bug`        |
| a **fetchable authoritative source** (official docs / standard / an AgDR)        | **the AI applies it** — reversible + low blast-radius → auto; hardens to a one-way door OR high blast-radius → **propose → PO validates** | none / `needs-po-review` if it crosses into a one-way door |
| **no source, but low-stakes + well-specified + reversible**                      | **the AI acts as proxy** (an LLM judge is within human inter-rater agreement here); **the PO flips** if wrong | none              |
| **no source, consequential / contested / expertise-gap**                         | **escalate to a human** whose **tacit judgment is a legitimate basis** (not a citation, not mere preference); the AI _prepares_ (drafts, designs the probe); a **named owner** decides | `needs-po-review` |
| **no source, pure goal / strategy / taste**                                      | **the PO decides** (a value choice the owner holds)                                                         | `needs-po-review` |
| the **PO has already parked it**                                                 | skip                                                                                                        | `deferred`        |

Four guards make the routing honest, each forced by the Baseline evidence:

- **Reversibility is a spectrum, weighed with cost-to-reverse and blast-radius** (Bezos two-way/one-way is a heuristic, not a sort), with an **explicit guard against mis-classifying a one-way door as a two-way door** — when in doubt, treat it as the less-reversible one and escalate.
- **"Don't auto-fix" is scoped to _coincidental_ duplication / contested craft** — genuine duplication-of-knowledge (schemas, a single source of truth, generated clients) is still unified (true DRY); the gate is only against unifying things that merely _look_ alike.
- **"Escalate to a human" is load-bearing, not decorative** — it requires a _named_ decision-owner (a rubber-stamp human is not oversight — automation bias) and is paired with competence-preservation (do not hand the owner only the unexplained residual).
- **Capability is not routing.** _Authority_ (who may decide an action) and _capability_ (whether the agent can execute it) are distinct axes ([explicit allocation of functions, authority and responsibility in automation design](https://link.springer.com/chapter/10.1007/978-3-030-05297-3_3)); routing is an authority/resolvability decision, "can't-verify-here" is a capability fact, and conflating them re-introduces the over-escalation this routing exists to prevent (escalating to a human the residual the system could handle is Bainbridge's documented irony — see Baseline). So for a **source-settled** finding the agent cannot VERIFY in its current environment (e.g. a backend fix needing Docker/testcontainers): **(a) capability provisionable** → provision it, verify, then apply the fix — do **not** file `needs-po-review`; **(b) capability genuinely unavailable** → **HALT and surface the missing capability** (a capability request), and do **not** blind-ship the unverified fix — shipping unverified work because the loop pressures throughput is itself a documented agentic failure mode, and the verify-before-merge gate ([AgDR-0018](AgDR-0018-codeowners-and-branch-protection-as-iac-on-forgejo.md)) stands. A halt-for-capability is **not** a PO routing-decision: `needs-po-review` means _the resolution needs human judgment_, never _the agent lacks a tool_. A finding overlapping uncommitted local WIP is a **temporary skip** (re-attempt once committed), not a gate.

## Consequences

- Adds `fragments/checklists/verification-skill-fault-discovery.md` (the tier-3 manual verification) — reviewers confirm each verifier declares its depth strategy, oracle type, effectiveness measure, **and the resolution route of each finding class**.
- **Judgment-oracle verifiers gate their sink** (unchanged): the LLM-judgment surfaces run the independent fresh-context refute-stance triage over every candidate finding **before** `paved-road-issue-from-finding`, filing only CONFIRMED / flagged-UNCERTAIN. The triage belongs in the **producing skill**, never the shared sink.
- **The flat `advisory` "advise-only pile" is retired.** `paved-road-issue-from-finding`'s taxonomy keeps two PO-owned labels — `deferred` (PO parked) and `needs-po-review` (escalate-to-expert OR PO-decides, carrying a named owner) — and removes `advisory`; source-settled and low-stakes-reversible findings route to the AI with **no** PO-owned label. The autonomous-loop done-oracle (AgDR-0168) excludes the two remaining PO-owned labels.
- Effectiveness is operational per skill (mutation tooling chosen per surface), not a single hard CI gate.
- Does not replace AgDR-0156 (breadth/coverage) or AgDR-0111 (suite shape); the **breadth** axis is made persistent by [AgDR-0228](AgDR-0228-capability-coverage-manifest-and-ledger.md). This AgDR remains the orthogonal _depth × effectiveness_ decision, now plus the _resolution_ axis.

### Trip wires

- **Re-tighten the LLM-as-proxy allowance** if low-stakes auto-applied judgments measurably regress (position/verbosity/self-enhancement bias in the LLM judge) — fall back to propose→PO-validate for that finding class.
- **Re-confirm the reversibility guard** if a class of auto-applied "reversible" fixes turns out to harden quickly (hidden one-way doors) — move it to propose→validate.

## Baseline & Deviations

**Baseline:** [None applicable](N/A) — **Accessed:** 2026-06-20
**Alignment:** N/A

**Justification:** The discovery half synthesizes established practices (combinatorial, metamorphic, fuzzing, mutation, property-based) — no single Wayback-stable landing page, so Baseline is N/A per the AgDR-0159/0221 precedent. The resolution-routing half is likewise a synthesis, each pillar primary-sourced under Artifacts and adversarially checked for contradiction: reversibility-as-spectrum (Bezos/AWS, qualified by Farnam Street's continuum), wrong-abstraction asymmetry _scoped to coincidental duplication_ (Metz/Industrial Logic, qualified by the DRY counter-position), oracle/no-oracle automation split (Barr — the spine; Google SRE toil), human-oversight-for-the-consequential _bounded by_ LLM-as-judge-for-the-trivial (EU AI Act Art.14 + automation-bias review vs. MT-Bench/G-Eval), and tacit expert judgment as a third basis beyond source-XOR-subjective (Polanyi/EBM vs. a naive fact/value binary — Putnam). The model is adopted as a **default posture with spectrum-plus-guard**, not as clean binaries.

## Artifacts

- <https://csrc.nist.gov/projects/automated-combinatorial-testing-for-software> — NIST ACTS / combinatorial testing (most faults from 1–2 parameter interactions; 20×–700× test-set reduction).
- <https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=920197> — NIST, Metamorphic Testing for Cybersecurity (metamorphic relations as oracle).
- <https://en.wikipedia.org/wiki/Metamorphic_testing> — metamorphic testing + the test-oracle problem.
- <https://eecs481.org/readings/testoracles.pdf> — Barr et al., _The Oracle Problem in Software Testing: A Survey_ (IEEE TSE 2015) — the oracle/no-oracle spine.
- <https://sandimetz.com/blog/2016/1/20/the-wrong-abstraction> — Sandi Metz, _The Wrong Abstraction_ (duplication cheaper than the wrong abstraction).
- <https://www.industriallogic.com/blog/spot-and-coincidental-duplication/> — Industrial Logic, SPOT & coincidental vs. knowledge duplication (the "don't auto-dedup coincidental" basis).
- <https://artificialintelligenceact.eu/article/14/> — EU AI Act Art. 14, human oversight (names automation bias as the failure mode).
- <https://arxiv.org/abs/2306.05685> — Zheng et al., _Judging LLM-as-a-Judge_ (MT-Bench: GPT-4 ~85% vs ~81% human–human agreement) — the bounded LLM-as-proxy basis.
- <https://en.wikipedia.org/wiki/Ironies_of_Automation> — Bainbridge, _Ironies of Automation_ (residual-to-human de-skilling; load-bearing escalation).
- <https://pmc.ncbi.nlm.nih.gov/articles/PMC1475611/> — tacit knowledge unifying evidence-based practice and clinical judgement (expert tacit judgment as a legitimate, in-principle-ineliminable basis).
- <https://fs.blog/reversible-irreversible-decisions/> — reversibility as a continuum (the spectrum-plus-guard qualifier on Bezos).
