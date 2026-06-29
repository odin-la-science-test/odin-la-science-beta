---
id: AgDR-0228
timestamp: 2026-06-06T12:00:00Z
agent: claude-code
model: claude-opus-4-8
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: not-applicable
boring_choice: not-applicable
synthesis_kind: meta-policy
user_validated_date: 2026-06-06
user_validated_by: Gabriel Mille
operational_surface: false
tier: 3
verification_checklist: fragments/checklists/capability-coverage-manifest.md
---

# Capability-coverage manifest + diffable ledger as the persistent breadth substrate for verification skills

> In the context of the verification-skill family enumerating its surface from runtime sources-of-truth once per run, facing breadth that is ephemeral, blind to coded-but-unwired features, and unprovable across runs, I decided a codegen-derived capability-coverage manifest plus a diffable ledger with a double-enumeration reachability cross-check, to make breadth persistent and provable, accepting a generator and per-skill ledger-write cost.

## Context

- The verifier-class skills (`api-test`, `browser-test`, `full-audit`, `pentest`, `craft-sweep`, `ux-sweep`) share the discovery invariant ([AgDR-0221](AgDR-0221-skill-command-authoring-discipline.md) §3): *enumerate items from a source-of-truth, never a hardcoded list*. [AgDR-0222](AgDR-0222-fault-discovery-methodology-for-verification-skills.md) adds depth × effectiveness but treats **breadth** as already solved by that per-run enumeration.
- Three residual gaps in the breadth axis: (1) the enumeration is **ephemeral** — re-derived each run, never persisted, so there is no run-over-run proof of what was covered; (2) it enumerates from the **runtime/contract authority** (router, OpenAPI, registry), so a feature **coded but not wired** is silently invisible (ReqToCode arXiv 2603.13999; RIPR reachability, Li & Offutt); (3) the real target is a **cross-product** `{capability × contribution-surface × form-factor × role/tier × UI-state}`, but a run touches only one axis (e.g. every route, one viewport).
- The paved road has already solved "never silently miss X" twice with one pattern — a mandatory frontmatter field inverted by codegen into a derived index: `governs:` → `GOVERNANCE-INDEX.md` ([AgDR-0182](AgDR-0182-ai-agent-grounding-tool-choice-and-grep.md)) and `operational_surface:` → `operational-surfaces.md` ([AgDR-0215](AgDR-0215-operational-surface-frontmatter-and-sre-inventory.md)), kept consistent via codegen-with-markers ([AgDR-0200](AgDR-0200-lychee-and-codegen-with-markers-cross-file-markdown-consistency.md)).
- Distinct from code-coverage % ratchets ([AgDR-0111](AgDR-0111-testing-strategy-pyramid-trophy-with-pyramid-defaults.md), `feat/coverage-ratchet`): that measures lines/branches executed; this measures **product capabilities × surfaces** exercised. Orthogonal, complementary.

## Options Considered

| Option | Pros | Cons |
| ------ | ---- | ---- |
| **A. Codegen-derived capability-coverage manifest + diffable ledger (this AgDR)** | Persists the breadth denominator `T`; reuses the blessed `governs:`/`operational_surface:` derived-index pattern (zero innovation token); ledger `T−N` is diffable run-over-run (ISO/IEC/IEEE 29119-4 §6.1 `Coverage=(N/T)×100%`); a reachability cross-check surfaces coded-but-unwired features | One generator + reachability fitness function to build; each verifier gains a ledger-write step |
| B. Status quo — per-run ephemeral discovery invariant (AgDR-0221/0222 only) | Cheapest; already implemented | No persisted `T`; no proof across runs; blind to coded-but-unwired; only one axis exercised |
| C. Hand-maintained RTM / capability checklist | Simple to start | Drifts the moment code changes; re-introduces the silent-miss risk a derived index removes (the curated-doc anti-pattern of AgDR-0215) |
| D. Autonomous agent-exploration as the breadth substrate (Temac/Delm class) | Finds flows no model predicts | Emergent/experimental (2024-2025 research); its oracle is runtime code-coverage, so it **reproduces** the coded-but-unwired gap rather than closing it — unfit as the socle |

## Decision

Chosen: **A**, because it is the only option that gives a **persisted, diffable `should-exist` denominator** while staying inside a pattern the paved road has already proven twice. Load-bearing constraints, each sourced:

1. **Derived from authority, never hand-maintained.** The manifest is generated from the module-registry + OpenAPI contract + router (the runtime authority). The "codegen makes it non-driftable" mechanism does **not** come from codegen magic (that claim was adversarially refuted) but from *deriving from the authority source* — a hand-maintained manifest re-opens the same gap.
2. **Reachability via double enumeration.** Because Option A alone only catches *declared-but-not-implemented*, it is paired with a second enumeration from the **filesystem authority** (feature dirs, controller files); the **diff** between runtime-authority and filesystem-authority is the coded-but-unwired feature, surfaced as a `T` row with no source-of-truth entry (the out-of-band reachability injection of Delm, TOSEM 2024). This is the mechanical fitness function.
3. **Oracles stay separate.** Combinatorial input-coverage and oracles are distinct problems (NIST SP 800-142 §2.2, §8–§9); a single registry across heterogeneous oracles (correctness / security / craft / UX-maturity) is **not** an established pattern. The manifest unifies the **enumeration index** (the *what*), never the oracles (the *how to judge*) — preserving the existing separate-surface architecture.
4. **Pairwise only where the axis is large.** The cross-product `{form-factor × role/tier × UI-state}` is generated with pairwise/combinatorial design (ISO/IEC/IEEE 29119-4; NIST ACTS — 1–2-way interactions ≈ pseudo-exhaustive) **only** on genuinely large axes; small (2–3-value) axes are enumerated directly. Combinatorial savings are "not that impressive" on small spaces (NIST SP 800-142 §3.1) — applying it everywhere would be over-engineering for a build-phase consumer.

## Consequences

- **Manifest path convention** `docs/qa/capability-coverage-manifest.json` (the `T`). The **generator is consumer-supplied**, not vendored: it is coupled to the consumer's own registry shape (for OLS, the AgDR-LOCAL-0004 module-registry + AgDR-LOCAL-0007 tier catalogue + the OpenAPI contract), so it lives in the consumer's `scripts/fitness/` and is declared in the consumer's local AgDR. The paved road owns the *convention and the contract*, not the parser.
- **Reachability fitness function** (consumer-supplied, the consumer's tier-2 gate): double-enumerates the runtime authority (registry index / OpenAPI paths) vs the filesystem authority (feature dirs / controller files) and **blocks** on divergence — a coded-but-unwired surface becomes a hard finding, not a silent absence. This AgDR's own tier-3 checklist confirms the consumer wired both the generator and this gate.
- **Ledger write step** added to each verifier skill: it marks the manifest cells it covered (the `N`); `T−N` is emitted and is the diffable run-over-run artifact. No verifier merges its oracle — only its coverage marks.
- **Light in-place edits (rewrite-over)** to [AgDR-0221](AgDR-0221-skill-command-authoring-discipline.md) (the discovery invariant gains a persisted form) and [AgDR-0222](AgDR-0222-fault-discovery-methodology-for-verification-skills.md) (the breadth axis is persisted as this ledger, not ephemeral). No supersede chain — git is the history.
- **Consumer specialization**: each consumer declares *which* authority sources its manifest derives from in a `docs/agdr/local/` AgDR (the AgDR-0215 "instance specialized by the consumer" precedent). For OLS: module-registry + `module-catalogue.ts` tiers + `features/*` dirs + `*.controller.ts`.
- **Not in scope**: code-coverage % thresholds (AgDR-0111 ratchet); autonomous agent-exploration (Option D) remains an opportunistic Playwright-MCP net, never the socle.
- **Re-evaluation triggers**: a verifier framework ships an equivalent capability index → drop the local generator; the cross-product axes grow past direct enumeration on a small axis → promote it to pairwise; an upstream standard normatively specifies a product-capability coverage measure → re-baseline against it.

## Baseline & Deviations

**Baseline:** [None applicable](N/A) — **Accessed:** 2026-06-06
**Alignment:** N/A

**Justification:** Meta-policy AgDR that *creates* a local baseline (the capability-coverage manifest + ledger + reachability cross-check) by synthesizing several established practices rather than adopting one spec: the ISO/IEC/IEEE 29119-4 coverage formula (`N/T`, normative — but its `T` derives from the test basis, not a product registry, so the registry→`T` mapping is a deliberate adaptation), NIST combinatorial testing, the Li & Offutt RIPR/oracle model, and the in-repo `governs:`/`operational_surface:` derived-index pattern. No single source has a Wayback-stable landing page that this decision *adopts*; per the AgDR-0215 / AgDR-0222 meta-extension precedent, an AgDR establishing its own local baseline is classified `Alignment: N/A`. The product-capability coverage measure is explicitly **not** normatively specified by 29119-4 (it appears only as an "EXAMPLE other measure"), so this is a synthesis requiring PO validation, not a turnkey adoption.

## Artifacts

- ISO/IEC/IEEE 29119-4 (coverage measurement, `Coverage=(N/T)×100%`): <https://standards.ieee.org/ieee/29119-4/7500/>
- NIST SP 800-142 — Practical Combinatorial Testing (interaction rule; small-space savings caveat): <https://nvlpubs.nist.gov/nistpubs/legacy/sp/nistspecialpublication800-142.pdf>
- NIST ACTS / Automated Combinatorial Testing for Software: <https://csrc.nist.gov/projects/automated-combinatorial-testing-for-software>
- Li & Offutt — test-oracle precision + RIPR reachability model (IEEE TSE): <https://www.albany.edu/faculty/offutt/research/papers/testOracle.pdf>
- Delm — discovering activities with concealed entrances via out-of-band reachability injection (ACM TOSEM 2024): <https://dl.acm.org/doi/10.1145/3664810>
- Google Testing Blog — Code Coverage Best Practices (coverage as a signal, not a target): <https://testing.googleblog.com/2020/08/code-coverage-best-practices.html>
