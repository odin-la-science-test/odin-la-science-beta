# Customer-needs / market-fit conformance rubric

> The sourced criteria `/needs-sweep` reads (AgDR-LOCAL-0041). **ADVISE-ONLY** — every
> row is judgment by construction; an LLM may surface a _candidate_ gap and cite the
> principle, but product-market fit has **no deterministic oracle** (AgDR-0199): the
> verdict is always the human PO's, confirmed with real users / telemetry. There is
> **no mechanical tier, no gate, no pass/fail**. Each finding files as advisory
> `enhancement` via `paved-road-issue-from-finding`, never auto-fixed, never in /autofix.
>
> Each row: **criterion** · **what to look for on the surface** · **source/principle to cite**.

| #   | Criterion                                                   | What to look for (candidate gap)                                                                                                                                      | Source — principle to cite                                                                                                                       |
| --- | ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | **Job-to-be-done coverage**                                 | A job the target segment actually has that **no flow/capability serves** — or a flow that serves a job the segment doesn't have.                                      | Christensen, _Jobs to be Done_ — "people hire a product to make progress on a job"; build for the job, not the demographic.                      |
| 2   | **Target-segment fit (beachhead)**                          | The product spreads thin across "everyone" instead of being undeniable for one winnable segment; the chosen beachhead's must-haves are missing.                       | Moore, _Crossing the Chasm_ — win one beachhead segment completely before expanding.                                                             |
| 3   | **Must-have vs nice-to-have**                               | A table-stakes "must-have" the segment buys for is absent; effort spent on nice-to-haves while a must-have is missing.                                                | Sean Ellis PMF test ("how disappointed if this went away" ≥40% _very_); Kano _must-be_ quality.                                                  |
| 4   | **Value-metric alignment**                                  | The thing gated/charged is **not** the dimension the user perceives value in (gating meters X, the user pays for Y).                                                  | OpenView PLG / Elena Verna — pick the value metric that scales with value received; mis-metering kills conversion.                               |
| 5   | **"Scary-moment" / acute-pain leverage** _(regulated lens)_ | The product solves a "nice" but not the acute pain that makes the buyer say _"I need this"_ (e.g. surviving an inspection, records that outlive a departure).         | ALCOA+ / 21 CFR Part 11 / ISO 17025 — the must-have is _passing the ordeal_, not the feature; lead with the pain that disqualifies alternatives. |
| 6   | **Differentiation vs the current alternative**              | No clear reason to switch from what the segment uses today; the real moat (the un-copyable combination) isn't surfaced where the buyer sees it.                       | Porter / category design — differentiate against the _status-quo alternative_, not an abstract competitor.                                       |
| 7   | **Adoption friction / time-to-value**                       | First value is gated behind friction (mandatory account, setup, empty states) so the user never reaches the "aha"; cold-entry door missing.                           | Nielsen response-time + PLG activation — minimise time-to-first-value; friction at the top of funnel is the enemy.                               |
| 8   | **Willingness-to-pay signal**                               | The free/paid line ignores who actually decides/pays (individual vs team/org), or gates something viral that should stay free.                                        | Freemium PLG (OpenView / Verna) — gate higher-complexity/team-scale use; never gate virality or habit.                                           |
| 9   | **Sovereignty / eligibility constraint** _(OLS-specific)_   | For the EU-sovereign segment, the eligibility lever (EU-hosted / self-hostable / AI-stays-in-EU) isn't made legible to the buyer/DPO — a _requirement_ left implicit. | GDPR controllership + Schrems II / EU AI Act — for constrained buyers, eligibility is a procurement gate, not a "plus".                          |

## Notes for the auditor (AgDR-LOCAL-0041)

- **Frame first (Step 2 of /needs-sweep):** state the assumed _segment + JTBD_ before grading; a gap only means something against a customer frame.
- **Surface both directions:** a _missing_ must-have (gap) **and** a real strength that's _under-leveraged_ (not surfaced where the buyer looks).
- **Cite, don't adjudicate:** name the row's principle and recommend "human-confirm-with-users/telemetry" — never assert "this is/ isn't a fit" (AgDR-0199).
- **Criteria live here, not in the skill** (AgDR-0221 §3–4): extend this rubric to evolve the audit; the skill stays evergreen.
