---
id: AgDR-LOCAL-0016
timestamp: 2026-05-29T00:00:06Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: not-applicable
boring_choice: boring
synthesis_kind: meta-policy
user_validated_date: 2026-05-29
user_validated_by: Gabriel Mille
operational_surface: false
verifications:
  - subject: code
    mechanism: hash-pin
    invocation: automated
    config: apps/web/src/stores/progress-store.ts
---

# Academic-progress gamification badge taxonomy — 4 axes (exploration / creation / science / consistency) × 11 badges as the OLS apprentissage-LIMS engagement differentiator

> In the context of OLS apprentissage-LIMS positioning, facing the need for an academic engagement signal, I decided a 4-axis academic-progress badge taxonomy (exploration/creation/science/consistency) with 11 initial badges, accepting catalogue maintenance.

## Context

- This AgDR's **scope is narrow**: ONLY the OLS-academic badge taxonomy + the apprentissage-LIMS gamification positioning. **Generic SaaS engagement engineering** (driver.js tour library choice, contextual tips pattern, streak/badge architecture pattern, Zustand persistence, debounce sync) lives in the paved-road or future paved-road sweep — see "Generic SaaS bits (paved-road TODOs)" in Consequences.
- OLS positioning ([`docs/explanation/avantages-concurrentiels.md`](../../explanation/avantages-concurrentiels.md) §1, §4) sells the **apprentissage + LIMS hybrid** — gamification is the marketing differentiator vs traditional LIMS (Benchling, STARLIMS) which never gamify. Without an explicit academic-progress taxonomy, the apprentissage half of the pitch is unsupported by the actual product.
- Current OLS implementation ([`apps/web/src/stores/progress-store.ts:23-90`](../../../apps/web/src/stores/progress-store.ts)):

  ```typescript
  export const BADGE_DEFINITIONS: BadgeDefinition[] = [
    // Exploration axis — drives catalog + module discovery
    { id: 'first-visit',    condition: (s) => s.modulesVisited.size >= 1 },
    { id: 'explorer',       condition: (s) => s.modulesVisited.size >= 5 },
    { id: 'completionist',  condition: (s) => s.modulesVisited.size >= 15 },
    // Creation axis — drives LIMS-substrate value capture
    { id: 'first-creation', condition: (s) => s.entitiesCreated >= 1 },
    { id: 'creator-10',     condition: (s) => s.entitiesCreated >= 10 },
    { id: 'creator-100',    condition: (s) => s.entitiesCreated >= 100 },
    // Science axis — drives identification framework usage (LOCAL-0009)
    { id: 'first-id',       condition: (s) => s.identificationsRun >= 1 },
    { id: 'scientist',      condition: (s) => s.identificationsRun >= 10 },
    // Consistency axis — Duolingo-style daily return
    { id: 'streak-3',       condition: (s) => s.streak >= 3 },
    { id: 'streak-7',       condition: (s) => s.streak >= 7 },
    { id: 'streak-30',      condition: (s) => s.streak >= 30 },
  ];
  ```

  Persisted server-side in [`UserProgress` Prisma model](../../../apps/api/prisma/schema.prisma) + [`apps/api/src/modules/progress/`](../../../apps/api/src/modules/progress) service. Frontend [`useProgressStore`](../../../apps/web/src/stores/progress-store.ts) with debounced sync (5s).

- The paved road has no AgDR on academic-domain gamification taxonomy (generic B2B SaaS doesn't gamify academic-progress). Confirmed gap via `grep -i "badge|gamif|progress|streak|apprentissage" docs/agdr/` in spr.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **A — 4-axis academic-progress taxonomy (`modulesVisited / entitiesCreated / identificationsRun / streak`) with 11 initial badges per `BADGE_DEFINITIONS` (chosen — current implementation, formalised)** | Axes mirror the OLS academic workflow (discover catalog → fill LIMS → identify species → return daily); 11 badges ladder thresholds at 1 / 5 / 15 (exploration), 1 / 10 / 100 (creation), 1 / 10 (science), 3 / 7 / 30 (streak — Duolingo-canonical milestones); persisted via `UserProgress` so badges survive sessions; supports the marketing-differentiator positioning vs Benchling/STARLIMS | Catalogue maintenance overhead (badge thresholds need review as user behaviour patterns emerge); streak axis pressures daily-use (trip-wire b for opt-out / sabbatical); requires translation per [LOCAL-0015](AgDR-LOCAL-0015-i18n-scope-fr-en.md) |
| B — No gamification (drop progress / badge layer) | Simplest | Loses the apprentissage marketing differentiator; OLS becomes "another LIMS" — pitch §1 + §4 collapses |
| C — Generic gamification (no academic-specific axes — just generic "actions taken" counter + tiered badges) | Reusable across non-academic SaaS | Loses the OLS-academic positioning — generic badges don't tell the apprentissage story |
| D — User-customisable goals (let the lab define its own milestones) | Maximum personalisation | Catalogue chaos; UX confusion (badge meaning becomes per-org); v3+ at best |
| E — Adopt an established academic-gamification framework (Khan Academy energy points, AMBOSS knowledge tree, Brilliant.org streaks-only) | Industry-precedent | Each is licensed / proprietary; not adoptable wholesale. The 4-axis OLS taxonomy is the closest equivalent for the OLS workflow shape |

## Decision

Chosen: **Option A — 4-axis academic-progress taxonomy (`modulesVisited / entitiesCreated / identificationsRun / streak`) + 11-badge catalogue**, because:

1. **Apprentissage-LIMS positioning load-bearing**: gamification differentiates OLS from pure LIMS (Benchling / STARLIMS never gamify). Marketing pitch ([`avantages-concurrentiels.md`](../../explanation/avantages-concurrentiels.md) §1 + §4) commits to apprentissage; this AgDR encodes the apprentissage signal in the product.

2. **Axes match the OLS academic workflow**:
   - **Exploration** (`modulesVisited`) — incentivises discovering the 40+ catalog + Lab modules. Loop: "the more modules I explore, the more I learn what's available".
   - **Creation** (`entitiesCreated`) — incentivises actually filling the LIMS substrate (inventory rows, notebook entries, contacts). Loop: "the more entities I create, the more useful OLS becomes for my lab".
   - **Science** (`identificationsRun`) — incentivises using the [LOCAL-0009](AgDR-LOCAL-0009-scientific-identification-framework.md) identification framework — the apprentissage core mechanic. Loop: "the more identifications I run, the better I learn the species".
   - **Consistency** (`streak`) — Duolingo-canonical daily-return loop. Loop: "I return today to preserve my streak".

3. **11 badge ladder feels right at v1 scale** (catalogue maintenance trip-wire a re-evaluates): 3 thresholds per axis except science (2 — `first-id` + `scientist`), giving an initial unlock-rate that signals progress without saturating in week 1.

4. **Override mechanism**: paved-road has no decision on academic-progress gamification (generic B2B SaaS doesn't gamify). This AgDR-LOCAL is **net-new** per [AgDR-0006](../AgDR-0006-paved-road-override-mechanism.md). Non-generalisable: a Slack-clone, Notion, or generic LIMS would not adopt the `identificationsRun` axis.

5. **`meta-policy` synthesis kind**: this AgDR is an internal product-positioning policy (which badges to ship). No transverse standard prescribes a SaaS's badge catalogue. R44 user-validation gate fires accordingly.

## Consequences

### Canonical config

[`apps/web/src/stores/progress-store.ts:23-90`](../../../apps/web/src/stores/progress-store.ts) — `BADGE_DEFINITIONS` is the source of truth (verification_config). Backend mirror: [`UserProgress` Prisma model](../../../apps/api/prisma/schema.prisma) + [`apps/api/src/modules/progress/progress.service.ts`](../../../apps/api/src/modules/progress/progress.service.ts).

### Tour + tips system — NOT scope of this AgDR

The OLS `tour` + `tips` mechanisms (per-module fields on `ModuleDefinition` from [LOCAL-0004](AgDR-LOCAL-0004-module-registry-extension-architecture.md); [driver.js](https://driverjs.com/) tour library; condition-driven contextual tips; system-wide tours in [`apps/web/src/lib/tour/`](../../../apps/web/src/lib/tour)) are **generic SaaS onboarding engineering patterns** — they belong in the paved-road, not in this LOCAL AgDR. Tours teach how-to-use (one-shot, instructional); gamification motivates keep-using (lifetime, motivational). The two share a marketing pitch but are independent technical decisions.

The OLS per-module tour content (i.e. *which* steps for *which* module) is owned by each module's `definition.ts` — content per module, not architecture.

### Generic SaaS bits (paved-road TODOs)

The following are **NOT in scope** — they are generic engagement-engineering patterns:

- driver.js vs Shepherd.js vs Intro.js tour library selection.
- Streak/badge engineering pattern (Zustand store shape, debounce mechanism, badge-condition functional pattern).
- Frontend `useProgressStore` Zustand persistence (already paved-road via [AgDR-0050](../AgDR-0050-zustand-as-client-state-library.md)).
- Backend `UserProgress` model shape (generic per-user-metrics persistence).
- Contextual tips one-per-session pattern (generic SaaS onboarding mechanic).
- ProgressWidget dashboard rendering pattern.

If any warrant a dedicated paved-road AgDR, draft against spr.

### Trip-wires (OLS-specific only)

- **(a) Badge catalogue maintenance**: monitor unlocked-badge rates. If exploration saturates (all 3 explorer badges unlocked by week 1), add higher thresholds (`explorer-25 / explorer-50`). If a new axis emerges (collaboration: `first-share / sharing-10`), extend the catalogue. Annual review at minimum.
- **(b) Streak opt-out (sabbatical mode)**: streak pressure is counterproductive for some users (Duolingo studied this — sabbatical mode is the answer). Add a "Pause streak" feature when users complain.
- **(c) Social SDT relatedness layer**: today gamification is solo. If engagement plateaus, add per-org leaderboards / peer activity feed (per [LOCAL-0006](AgDR-LOCAL-0006-academic-organization-model-type-roles-supervision.md) per-org-membership) — the Self-Determination Theory relatedness axis.
- **(d) Badge i18n**: badge `labelKey` per [LOCAL-0015](AgDR-LOCAL-0015-i18n-scope-fr-en.md) i18n scope. Translation discipline applies.
- **(e) Axis drift if OLS pivots**: if OLS deemphasises identification (`identificationsRun`) or LIMS-substrate (`entitiesCreated`), the badge axes go stale. Re-anchor against the new positioning.

## Baseline & Deviations

**Baseline:** [None applicable](N/A) — **Accessed:** 2026-05-28
**Alignment:** N/A

**Justification:** This AgDR-LOCAL is a pure OLS product-positioning decision (which badges to ship + which axes to gamify in an academic-lab context). No transverse standard prescribes a SaaS's badge taxonomy or academic-progress metrics. Self-Determination Theory (Deci & Ryan) grounds the *axes* of intrinsic motivation (competence / autonomy / relatedness) but doesn't prescribe a specific catalogue. The OLS taxonomy is the apprentissage-LIMS instantiation of the SDT competence axis.

## Artifacts

- This AgDR
- [Self-Determination Theory (Deci & Ryan)](https://selfdeterminationtheory.org/) — independent-press SourceTier — intrinsic motivation framework grounding the apprentissage gamification axes
- [Duolingo Engineering Blog — streak pattern](https://blog.duolingo.com/) — vendor-blog SourceTier — streak milestones (3 / 7 / 30 — Duolingo-canonical thresholds adopted)
- [AMBOSS — medical-apprentissage pricing/positioning](https://www.amboss.com/us/pricing) — vendor-docs SourceTier — academic-platform peer reference (apprentissage tier model OLS positions against)
- [Brilliant.org — gamified STEM learning](https://brilliant.org/) — vendor-docs SourceTier — gamified-learning peer reference
- Code surface this AgDR governs:
  - [`apps/web/src/stores/progress-store.ts`](../../../apps/web/src/stores/progress-store.ts) — canonical config (verification_config); `BADGE_DEFINITIONS` + 4-axis state
  - [`apps/api/src/modules/progress/`](../../../apps/api/src/modules/progress) — backend persistence
  - [`apps/web/src/components/common/widgets/progress-widget.tsx`](../../../apps/web/src/components/common/widgets/progress-widget.tsx) — dashboard widget
- Related AgDRs:
  - [AgDR-0006](../AgDR-0006-paved-road-override-mechanism.md) — LOCAL override mechanism
  - [AgDR-0050](../AgDR-0050-zustand-as-client-state-library.md) — Zustand (generic stack)
  - [AgDR-LOCAL-0004](AgDR-LOCAL-0004-module-registry-extension-architecture.md) — `ModuleDefinition.tour / tips` extension points (generic; not this AgDR's scope)
  - [AgDR-LOCAL-0006](AgDR-LOCAL-0006-academic-organization-model-type-roles-supervision.md) — per-org-membership for trip-wire (c) social relatedness
  - [AgDR-LOCAL-0009](AgDR-LOCAL-0009-scientific-identification-framework.md) — `identificationsRun` axis source
  - [AgDR-LOCAL-0015](AgDR-LOCAL-0015-i18n-scope-fr-en.md) — badge i18n