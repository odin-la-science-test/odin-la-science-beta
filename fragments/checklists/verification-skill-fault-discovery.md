# Verification-skill fault-discovery checklist (AgDR-0222)

Reviewer checklist for any verification skill (`browser-test`, `api-test`, `pentest`, `full-audit`, and future verifiers). A verifier maximizes fault discovery as **breadth × depth × effectiveness** — confirm all three.

## Shape — every verification skill is the same object

> discover the whole surface from a source-of-truth → apply a fault-finding strategy + oracle per item → emit findings → `paved-road-issue-from-finding`, and mark coverage in the AgDR-0228 ledger

They differ only by **(surface, discovery-source, oracle)**. Declare it in a one-line header at the top of the SKILL.md:

> **Verification-skill** (AgDR-0221 · AgDR-0222): surface=…, discovery=…, oracle=…, sink → ledger (N, AgDR-0228) + paved-road-issue-from-finding.

Authoring _style_ is governed by AgDR-0221; the _fault-discovery_ dimensions below by AgDR-0222.

## Breadth — don't skip an item

- [ ] The surface is **enumerated from a source-of-truth at runtime** (router/registry, OpenAPI, AgDR corpus…), never a hardcoded list (AgDR-0221 §3).
- [ ] Completeness is provable: `discovered == tested` (skips documented with a reason).

## Depth — make faults surface per item

- [ ] Per item the verifier **generates adversity** where inputs vary — coverage-guided **fuzzing**, **property-based** generation, or **combinatorial/pairwise** (NIST: most faults come from 1–2 parameter interactions) — rather than only "touching" the item once.
- [ ] **Oracle** is **deterministic** where ground-truth exists; where it doesn't, a **metamorphic relation** (equivalent inputs → equivalent outputs) is used as the oracle. An **LLM is never the oracle** (AgDR-0199) — it may only generate inputs or triage.

## Effectiveness — prove the verifier actually finds faults

- [ ] There is an explicit measure of fault-finding power — a **mutation score** (inject faults, confirm they're caught) or a **coverage criterion** — or a documented reason none applies on this surface.

## Triage gate — judgment-oracle verifiers only (AgDR-0222)

- [ ] If the per-item finding **is an LLM judgment** (no deterministic detector and no metamorphic oracle on the surface — `full-audit`; the judgment tier of `craft-sweep` / `ux-sweep` / `needs-sweep`), every candidate finding passes an **independent, fresh-context, refute-stance adversarial triage before the sink**: the triage opens the cited code/surface, checks the cited source actually supports the claim, and returns CONFIRMED / FALSE_POSITIVE / UNCERTAIN. Only CONFIRMED (and flagged UNCERTAIN) are filed; FALSE_POSITIVE is dropped with a logged reason. The triage tally is reported. (`pentest` already does this as axis-D.)
- [ ] The gate lives in the **producing skill**, never in `paved-road-issue-from-finding` (the sink sees neither code nor surface). Findings adjudicated by a deterministic detector or a metamorphic relation are **exempt** — re-voting them adds noise.

## Sink

- [ ] Findings are emitted through `paved-road-issue-from-finding` (dedup + labels + critical-path).

## Ledger — persist breadth (AgDR-0228)

- [ ] The verifier reads the consumer's capability-coverage manifest (`docs/qa/capability-coverage-manifest.json`) when present and **marks the cells it covered** (the `N`), so breadth is persisted and `T−N` (the uncovered remainder) is diffable run-over-run — not merely re-enumerated ephemerally each run.
- [ ] It writes only coverage marks; it **never merges its oracle** with another verifier's — the manifest unifies the enumeration _index_, not the oracles (NIST SP 800-142 §8–§9).

> Depth/effectiveness techniques are applied **where the surface admits them** — a static conformance verifier (`full-audit`) uses rule-coverage, not fuzzing; a UI verifier may use metamorphic relations (e.g. re-render invariance) rather than a ground-truth oracle. The checklist asks for a _conscious choice per surface_, not every technique everywhere.
