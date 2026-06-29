---
id: AgDR-0226
timestamp: 2026-06-06T16:00:00Z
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
    checklist: fragments/checklists/ux-maturity-rubric.md
---

# ux-sweep: a UX-maturity verification skill — craft-sweep's two-tier oracle on browser-test's live surface

> In the context of paved-road verification skills, facing that browser-test's "is it broken?" oracle leaves UX-maturity gaps — missing loading/empty/error states, weak feedback, slow perceived latency, hostile error copy, hidden pricing — undetected, I decided a new live skill (`ux-sweep`) pairing browser-test's session with craft-sweep's two-tier oracle (mechanical→gate, judgment→advise-only), accepting that it only fires where browser-test passes.

## Context

- `browser-test` verifies the live UI with a **correctness** oracle — does the route render, does the overlay layer correctly, does the critical flow complete. It answers *"is it broken?"*. It does not, and structurally cannot, answer *"is it pro-grade?"*.
- A SaaS can pass `browser-test` 100% green and still read as unprofessional. The maturity signals are about what is **missing** (loading/empty/error states, action feedback, perceived latency, actionable error copy, destructive-action safeguards, pricing transparency), not about what is **broken**. They are grounded in NN/g usability heuristics + Stanford web-credibility research, and they are **runtime-emergent** — observed when the app runs, not statically grep-able.
- The **static** side already has this split: `full-audit` (AgDR-corpus conformance, gate) vs `craft-sweep` (craft quality, two-tier mechanical/judgment). The **live** side has only `browser-test` (gate). The advisory/maturity half of the live surface has no home.
- **Scope boundary.** "UX" is three layers: (1) *functional* — does the flow work end-to-end (→ `browser-test`); (2) *quality-of-experience* — is the flow pro-grade (→ this skill); (3) *strategic/research* — is it the **right** flow, IA, user-need fit (→ human user research, inautomatisable; AgDR-0199 forbids an LLM adjudicating it). This decision covers **layer 2 only**.

## Options Considered

| Option | Pros | Cons |
| ------ | ---- | ---- |
| **A. New live skill `ux-sweep` — craft-sweep's two-tier oracle on browser-test's surface (chosen)** | clean single-responsibility (AgDR-0221); reuses browser-test's session + route discovery; the judgment tier matches the craft-sweep precedent; non-overlapping boundary with browser-test | one more skill to maintain; added run time |
| B. Extend `browser-test` with a third "maturity" axis | one skill, one run | breaks single-responsibility (AgDR-0221); mixes a deterministic bug-oracle with a two-tier maturity-oracle; bloats past the 200-line budget; conflates `bug` vs `enhancement` findings |
| C. Add the maturity criteria to `craft-sweep` | reuses the existing two-tier skill | **wrong surface** — craft-sweep reads static code; maturity signals are runtime-emergent, not grep-able; would force craft-sweep to drive a browser, breaking its static nature |
| D. Pure static skill (grep for missing states) | no browser; fast | **unreliable** — emergent behaviours aren't statically inferable; high false ±; the sourced research shows these are *observed*, not *read* |

## Decision

Chosen: **A**, because the static side already proved the shape — `craft-sweep` is the two-tier (mechanical→gate / judgment→advise-only) sister of the gate skill `full-audit` on the same surface; `ux-sweep` is that exact relationship transposed to the **live** surface owned by `browser-test`. The design:

1. **Surface — live UI via Playwright MCP**, reusing `browser-test`'s route-discovery invariant (router + module registry) and its single-session setup; the dev URL is resolved at runtime (never hardcoded — AgDR-0221 §4).
2. **Two-tier oracle** (conform to AgDR-0222; the **LLM is never the oracle** — AgDR-0199):
   - **Mechanical → gate** (a deterministic Playwright probe decides): perceived latency over the Nielsen 1 s budget with no progress indicator; no feedback on a mutating action; input loss on error; a raw stack/500/status surfaced to the user; broken links; total absence of a loading affordance on a data-backed route.
   - **Judgment → advise-only** (an LLM grounder cites the NN/g principle; **never auto-fixed**): actionable quality of an error message; helpfulness of an empty state; adequacy of a destructive-action safeguard; consistency/convention conformance; trust/credibility cues; B2B pricing transparency; copy/typo quality.
3. **Sourced rubric** — the criteria live in `fragments/checklists/ux-maturity-rubric.md` (read at runtime, evergreen; the craft-sweep/AgDR-0154 precedent), grounded in **NN/g usability heuristics + Stanford web-credibility**. They are not hardcoded in the skill.
4. **Hard boundary with `browser-test`** — `ux-sweep` fires **only where `browser-test` would pass**. It never re-tests render, overlay/z-index, clipping, or un-interpolated i18n — those are defects owned by `browser-test`. This keeps the two skills non-overlapping (AgDR-0221 single-responsibility).
5. **Standalone, out of `/autofix`** — exactly like `craft-sweep`: the judgment tier is advisory, so it can never bring an autofix loop to zero findings; the skill runs on-demand and files issues, it is not part of the `/autofix` composition.
6. **One skill + one command** — both tiers live inside the single skill (the craft-sweep precedent: a two-tier skill is *one* skill). Splitting mechanical/judgment into two skills would duplicate the expensive live-session + discovery machinery for no benefit. The finding→issue plumbing is the shared `paved-road-issue-from-finding`.

**Naming:** `ux-sweep`. The `-sweep` suffix tracks the **oracle nature** (a quality/advisory sweep, like `craft-sweep`), as opposed to `-test` (a pass/fail correctness oracle, like `browser-test`/`api-test`); `ux` names the surface concern.

## Consequences

- New `managed` files distributed by `spr sync` (AgDR-0223): the skill `templates/.opencode/skills/ux-sweep/SKILL.md`, the command `templates/.opencode/commands/ux-sweep.md`, and the rubric `fragments/checklists/ux-maturity-rubric.md`.
- Findings emit through `paved-road-issue-from-finding` with the additive source tag `[UX-FINDING]` + label `ux-sweep`: mechanical findings file as gate/`bug` (+`ux`); judgment findings file as `enhancement`/`advisory` (+`ux`), non-blocking, never auto-fixed.
- The boundary contract with `browser-test` must be maintained on both sides: `ux-sweep` defers all render/overlay/i18n/clipping defects to `browser-test`; `browser-test` keeps owning them.
- Effectiveness is measured as **coverage** (criteria × routes, 0 skips) for the mechanical tier; the judgment tier has no ground-truth oracle by design (AgDR-0222 permits a documented "none applies").
- Cross-references: [AgDR-0221](AgDR-0221-skill-command-authoring-discipline.md) (authoring discipline), [AgDR-0222](AgDR-0222-fault-discovery-methodology-for-verification-skills.md) (fault-discovery / oracle), [AgDR-0223](AgDR-0223-paved-road-file-delivery-model.md) (managed delivery), AgDR-0199 (LLM-never-the-oracle), [AgDR-0154](AgDR-0154-clean-code-principles-and-refactoring-discipline.md) (the two-tier rubric precedent), [AgDR-0182](AgDR-0182-ai-agent-grounding-tool-choice-and-grep.md) (AgDR cross-check suppression).

## Baseline & Deviations

**Baseline:** [None applicable](N/A) — **Accessed:** 2026-06-06
**Alignment:** N/A

**Justification:** This adopts NN/g's usability heuristics + Stanford's web-credibility guidelines as the rubric's grounding standard, and the established `craft-sweep` two-tier verification-skill pattern as the structural standard — rather than a single normative spec with one Wayback-stable landing page. The grounding sources are cited under Artifacts, per the AgDR-0222 / AgDR-0223 precedent.

## Artifacts

- <https://www.nngroup.com/articles/top-10-application-design-mistakes/> — NN/g: invisible system status is the #1 application-design mistake (the feedback/visibility criterion).
- <https://www.nngroup.com/articles/response-times-3-important-limits/> — NN/g (Nielsen): the 0.1 s / 1 s / 10 s response-time limits (the perceived-latency mechanical oracle).
- <https://www.nngroup.com/articles/error-message-guidelines/> — NN/g: plain language, state the problem, offer a fix, don't blame, defer premature validation (the error-message judgment criterion).
- <https://www.nngroup.com/articles/ten-usability-heuristics/> — NN/g: visibility of system status + consistency & standards (the feedback + consistency criteria).
- <https://www.nngroup.com/articles/b2b-usability/> — NN/g: "the most user-hostile element of most B2B sites is a complete lack of pricing information" (the pricing-transparency criterion).
- <https://credibility.stanford.edu/guidelines/index.html> — Stanford Web Credibility: typos and broken links degrade credibility (the polish/credibility criteria).
