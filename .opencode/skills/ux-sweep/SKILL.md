---
name: ux-sweep
description: Live UX-maturity sweep of the frontend via Playwright MCP, against the sourced AgDR-0226 rubric. Detects the signals that make a SaaS read "not pro" even when it isn't broken — missing loading/empty/error states, no action feedback, perceived latency over Nielsen's 1s budget, input loss on error, raw errors surfaced, broken links (mechanical → gate) plus hostile error copy, unhelpful empty states, weak destructive-action safeguards, inconsistency, weak trust cues, hidden B2B pricing (judgment → advise-only). Sister of /browser-test on the same live surface, but a maturity oracle instead of a correctness oracle. Criteria are read from the rubric, never hardcoded.
---

# ux-sweep — live UX-maturity against a sourced rubric

Detect what makes a SaaS read **"not pro"** while staying **un-broken** — missing loading/empty/error states, no feedback on actions, perceived latency over budget, input loss on error, raw errors surfaced, broken links, hostile error copy, unhelpful empty states, weak safeguards, inconsistency, weak trust cues, hidden pricing — graded against a **sourced** rubric, never invented criteria. Live browser only; "is it broken?" belongs to `/browser-test`.

> **Verification-skill** (AgDR-0221 · AgDR-0222): surface=live frontend via Playwright MCP (routes discovered as in `/browser-test`), discovery=the AgDR-0226 UX-maturity rubric (`fragments/checklists/ux-maturity-rubric.md`), oracle=a deterministic Playwright probe where the criterion has one (mechanical) / an LLM grounder citing the NN/g or Stanford principle where it does not (judgment — the LLM advises, it is **never** the oracle, AgDR-0199; judgment-tier findings are **triage-gated before the sink** per AgDR-0222 Step 4b — mechanical tier exempt), sink → ledger (N, AgDR-0228) + paved-road-issue-from-finding.

## Why this exists, and its two hard boundaries

`/browser-test` answers **"is it broken?"** (does the route render, does the overlay layer, does the flow complete) — a correctness oracle. `ux-sweep` answers **"is it pro-grade?"** — the maturity signals are about what is **missing**, not what is **broken**, so an all-green `/browser-test` run can still ship an amateur-feeling product. The criteria are **not** hardcoded here — they are read from the 0226 rubric so they stay sourced and evergreen (AgDR-0221 §3–4; NN/g + Stanford grounding). Two boundaries are grounded, not stylistic:

- **Mechanical criteria** (a deterministic Playwright probe decides — timing, DOM/`aria-live` diff, text regex, link status) gate and file as defects. They are observable at runtime, not grep-able, which is why this lives on the live surface and not in `/craft-sweep`.
- **Judgment criteria** (no probe can decide — "is the error message actionable?", "does the empty state guide?", "is pricing adequately disclosed?") are **detect + advise only** and stay **out** of any autofix fix-loop: the LLM grounder cites the NN/g/Stanford principle and a recommendation, it never adjudicates ground-truth (AgDR-0199) and never edits code.

**Frontier with `/browser-test` (single-responsibility, AgDR-0221):** `ux-sweep` fires **only where `/browser-test` would pass**. It **never** re-tests render, overlay/z-index, clipping, or un-interpolated i18n — those are defects owned by `/browser-test`. If `/browser-test` already flags it, `ux-sweep` stays silent.

**Graduation ([AgDR-0238](../../../docs/agdr/AgDR-0238-playwright-agent-division-and-test-agents.md)):** when a fixed **mechanical** finding warrants a permanent guard, emit a committed `@playwright/test` spec rather than relying on the next sweep to re-catch it — sweeps discover, specs guard. (Judgment findings never graduate: advise-only, AgDR-0199.)

## Step 1 — Discover the rubric (source-of-truth, not a list in this file)

Read the criteria from the 0226 rubric fragment `../../../fragments/checklists/ux-maturity-rubric.md`. Each row carries: the criterion, its source (NN/g heuristic / Stanford), and either a **deterministic probe** (mechanical) or the _why-no-probe_ + the **principle to cite** (judgment). If the fragment is absent in the consumer, stop and report — the criteria live there, not here (the rule that keeps this skill evergreen).

## Step 2 — Enumerate the surface (reuse the browser-test invariant)

Discover routes exactly as [`/browser-test`](../browser-test/SKILL.md) step 1 does — from the router source + module registry (never a hardcoded list), with access-right variants. Resolve the dev URL from framework config at runtime (e.g. Vite `server.port`), never hardcoded (AgDR-0221 §4). Open **one** Playwright session and keep it for the whole run (Playwright MCP shares no state across sessions; parallel route-batches each need their own session). Surface to sweep = every discovered route × every applicable rubric criterion. Completeness is provable and reported: 0 skips (any skip documented with a reason).

## Step 3 — Drive the live UI and apply the oracle per (route, criterion)

Settle before asserting (wait for loaders to clear, ~1.5 s budget) — the same reliable-signal rules as `/browser-test`.

- **Mechanical** → run the deterministic probe from the rubric and consume its output (the probe is the oracle, a fail is a confirmed defect): measure action→response timing against the Nielsen 1 s budget + look for a progress affordance in the interval; diff DOM + `aria-live` around a mutating action; capture-error-recapture form fields for input loss; regex the rendered text for surfaced internals (stack/`Exception`/bare `HTTP \d{3}`); request each in-app link for a ≥400 status; poll for a loading affordance on a data-backed route.
- **Judgment** → an LLM grounder reads the rendered surface (and the cited NN/g/Stanford principle) and decides whether the maturity gap warrants action _here_: error-message actionability, empty-state helpfulness, destructive-action safeguard adequacy, consistency/convention conformance, trust cues, B2B pricing transparency, copy/typos. It cites the principle + a recommendation; severity defaults to advisory. The LLM generates/triages, it does **not** adjudicate ground-truth (AgDR-0199).

## Step 4 — Frontier gate + AgDR cross-check (the anti-noise gates)

- **Frontier gate.** Drop any candidate that is a `/browser-test`-owned defect (white-crash, overlay-behind, clipping, un-interpolated i18n) — `ux-sweep` only surfaces findings on surfaces that _render correctly_. A maturity finding on a broken surface is noise; the break is `/browser-test`'s issue.
- **AgDR cross-check.** Before surfacing ANY finding, resolve the route/feature through `docs/agdr/GOVERNANCE-INDEX.md` (+ a grep of `docs/agdr/`, `docs/agdr/local/`, `agdr.overrides.yaml`). **Suppress** the finding when a governing AgDR has explicitly traded the criterion away (e.g. a freemium-gating decision that hides pricing behind sign-up by design). A settled decision wins over a generic UX heuristic — never re-litigate it ([AgDR-0182](../../../docs/agdr/AgDR-0182-ai-agent-grounding-tool-choice-and-grep.md)).

## Step 4b — Adversarial triage of judgment-tier findings (false-positive gate, [AgDR-0222](../../../docs/agdr/AgDR-0222-fault-discovery-methodology-for-verification-skills.md))

The **mechanical tier** is self-verifying (the deterministic Playwright probe is the oracle) → **exempt**, file as-is. The **judgment tier** has no oracle — the finding _is_ the LLM grounder's read of the surface — so per **AgDR-0222** each surviving judgment finding MUST pass an independent fresh-context **refute-stance** triage before the sink (generalising `pentest` axis-D). A fresh grounder re-examines the captured evidence (screenshot + rendered text/state) against the cited NN/g/Stanford principle and asks whether the maturity gap genuinely warrants action _here_ — re-confirming it is neither a `/browser-test`-owned break (Step 4 frontier) nor an AgDR-traded tradeoff (Step 4 cross-check). Verdict → **CONFIRMED** (file as advisory) · **FALSE_POSITIVE** (drop + log the reason) · **UNCERTAIN** (file flagged). Only CONFIRMED (and flagged UNCERTAIN) judgment findings reach Step 5; carry the triage tally into the final report.

## Step 5 — Sink

Per surviving finding, build a finding object and invoke [paved-road-issue-from-finding](../paved-road-issue-from-finding/SKILL.md) with the source tag `[UX-FINDING]`. **Mechanical** findings file as gate/`bug` with labels `[ux-sweep, bug, <severity>, ux]`; **CONFIRMED judgment** findings (Step 4b) file as `enhancement` labelled `[ux-sweep, enhancement, advisory, ux]` — non-blocking, never auto-fixed. Each finding carries a screenshot + the deterministic evidence (timing, DOM/`aria-live` diff, regex match, link status) for mechanical, or the cited principle + recommendation for judgment. Dedup by `route` + criterion.

## Effectiveness

The fault-finding measure here is **coverage** — (criteria applied × routes swept) with 0 skips — not a mutation score: the mechanical tier is self-verifying (deterministic probes), and the judgment tier has no ground-truth oracle by design (AgDR-0222 permits a documented "none applies" per surface). Report the coverage grid in the final summary.

## Final report

```
FRONTEND URL      : <resolved at runtime>
RUBRIC            : AgDR-0226 (N mechanical + M judgment criteria, read from the fragment)
ROUTES SWEPT      : K  (0 skipped)
DEFERRED          : N candidates handed to /browser-test (broken surface, not maturity)
SUPPRESSED        : N findings inside an accepted AgDR tradeoff (cited)
FINDINGS          : N mechanical (gate) + M judgment (advisory)
TRIAGE (judgment) : M confirmed, M false-positive (dropped), M uncertain (flagged)
ISSUES CREATED    : N mechanical + M confirmed-judgment (via paved-road-issue-from-finding)
GLOBAL STATUS     : OK | KO
```

## References

- Rubric / criteria source: [AgDR-0226](../../../docs/agdr/AgDR-0226-ux-maturity-verification-skill.md) + its checklist fragment `fragments/checklists/ux-maturity-rubric.md` (grounded in NN/g usability heuristics + Stanford web-credibility)
- Method: [AgDR-0221](../../../docs/agdr/AgDR-0221-skill-command-authoring-discipline.md) (authoring), [AgDR-0222](../../../docs/agdr/AgDR-0222-fault-discovery-methodology-for-verification-skills.md) (fault-discovery), AgDR-0199 (LLM-never-the-oracle), [AgDR-0182](../../../docs/agdr/AgDR-0182-ai-agent-grounding-tool-choice-and-grep.md) (cross-check)
- Relationship: the live-surface sister of [`/browser-test`](../browser-test/SKILL.md) (maturity oracle vs correctness oracle) — the same relationship `/craft-sweep` has to `/full-audit` on the static surface. Standalone; unlike the gate skills it never enters the `/autofix` fix-loop (its judgment tier is advisory).
