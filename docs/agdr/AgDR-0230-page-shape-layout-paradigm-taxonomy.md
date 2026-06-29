---
id: AgDR-0230
timestamp: 2026-06-08T18:50:00Z
agent: claude-code
model: claude-opus-4-8
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: not-applicable
boring_choice: boring
synthesis_kind: meta-policy
user_validated_date: 2026-06-08
user_validated_by: Gabriel Mille
operational_surface: false
verifications:
  - subject: code
    mechanism: checklist
    invocation: manual
    checklist: fragments/checklists/page-shape-layout-paradigm-taxonomy.md
---

# Page-shape / layout-paradigm taxonomy — a closed axis of named page archetypes, each realised by a shell-blessed declarative factory (declare-once → shell-derives); orthogonal to module-KIND and view-renderer

> In the context of a module-registry shell where one page archetype dominates, facing audits that flag every other page shape as drift, I decided a closed page-shape axis — named archetypes each realised by a shell-blessed declarative factory so conformance is derived, not hand-judged — orthogonal to module-KIND and view-renderer, accepting per-archetype factory discipline.

## Context

- A module-registry shell (the IDE-extension-point pattern: registry + manifest + per-feature folder) tends to grow **one dominant page archetype** — usually a filterable record **collection** — because a single page factory is shipped first. Every other legitimate page shape (a master-detail communication view, a stateless calculator/settings surface, an aggregator feed, a bespoke spatial view) then looks like **divergence** to an audit comparing against the majority, even when the different shape is correct.
- The **page shape** (how a module's main page is composed) is a distinct axis, **orthogonal** to: module **KIND** (AgDR-0224 — what a surface *is* by the CQRS deletion test), the **view-renderer / view-mode** catalogue (AgDR-0207 — table/cards/feed/… *within one content area*), and **surface-selection** (AgDR-0229 — which shell region a single concern lives in). A `product` can be a collection *or* a master-detail; a `system-shell` can be a feed *or* a settings surface. Conflating page-shape with any of these muddies all of them.
- The archetypes are industry-incumbent, not bespoke: the **master-detail** three-pane (a persistent list driving a live detail) is a canonical pattern distinct from a record collection ([Apple HIG — Split Views](https://developer.apple.com/design/human-interface-guidelines/split-views); Gmail / Slack / Apple Mail); the **collection / index** (filterable list + row detail) is the data-table archetype ([Shopify Polaris — Index](https://polaris-react.shopify.com/components/selection-and-input/index-filters)); a **settings / sections** surface is a third ([Apple HIG — Settings](https://developer.apple.com/design/human-interface-guidelines/settings)). Naming page-shape as an axis simply makes that existing distinction first-class.

## Options Considered

| Option | Pros | Cons |
| ------ | ---- | ---- |
| **A — A first-class page-shape axis: a closed set of named archetypes, each realised by a shell-blessed declarative factory (declare-once → shell-derives), conformance DERIVED from the factory used (chosen)** | Names the axis as data; audits treat every archetype as conformant and flag only true drift (a module hand-rolling a page instead of using a blessed factory); guides new modules; one factory per archetype closes hand-roll/drift gaps; composes with KIND (0224), view-renderer (0207) and surface-selection (0229) | One axis to maintain; a factory per archetype to build; per-module archetype discipline |
| B — No axis: every page is judged ad-hoc against "the majority" | Nothing to add | The status quo — legitimate shapes mis-flagged as drift; comm modules hand-roll their split screens and drift from each other |
| C — Fold page-shape into the module-KIND taxonomy (AgDR-0224) | Reuses an existing shell record | Conflates two orthogonal axes — a `product` can be a collection *or* a master-detail; AgDR-0224 itself declares layout orthogonal to KIND. (Consumer evidence: the consumer-LOCAL record for this axis explicitly rejected folding into its KIND record for exactly this reason) |
| D — Fold into the view-renderer catalogue (AgDR-0207) | Reuses the view record | 0207 is the renderer axis *within one content area* (table/cards/feed); it never decides the **page composition** (one pane vs list+detail vs stacked sections). Page-shape ≠ renderer |

## Decision

Chosen: **Option A — a first-class page-shape axis realised by shell-blessed declarative factories**, because the page composition is a real, source-grounded distinction the shell must represent so audits can derive conformance instead of hand-judging each module against a majority, and because every alternative either preserves the ad-hoc mis-flagging (B), conflates the KIND axis (C), or conflates the renderer axis (D).

### 1. Page-shape is a closed axis of named archetypes

A project declares a **closed** catalogue of page archetypes (the incumbent set below; a consumer names/sizes its own). The archetype is a page **composition**, not a renderer and not a kind:

| Archetype | Page composition | Sourced |
| --- | --- | --- |
| **collection / index** | a filterable record list + row detail/inspector | [Polaris — Index](https://polaris-react.shopify.com/components/selection-and-input/index-filters) |
| **master-detail** | a persistent master list + a live detail/thread pane (+ a modal create) | [Apple HIG — Split Views](https://developer.apple.com/design/human-interface-guidelines/split-views) |
| **sections / settings** | stacked configuration/tool sections, no entity selection | [Apple HIG — Settings](https://developer.apple.com/design/human-interface-guidelines/settings) |
| **feed** | a reverse-chron aggregator stream | (AgDR-0224 names FEED as the system-shell stream layout) |
| **custom-view** | a collection plus a bespoke domain view | (AgDR-0207 — registered custom view) |

### 2. Each archetype is realised by a shell-blessed declarative factory (declare-once → shell-derives)

The meta-pattern: a module **declares** its content (the data/list provider, the item + detail renderers, its actions as descriptors, its deep-link selection key); the **factory derives** the chrome, the responsive behaviour, deep-linking, and the cross-cutting federations. The archetype is **inferred from the factory a module uses** — it is **not** a redundant declared flag (a `layoutParadigm` field would duplicate what the factory choice already states). A fitness/audit derives the archetype from the page construction.

### 3. The master-detail archetype's declare→derive contract

Master-detail is the archetype most often hand-rolled (each comm module reinvents its list↔detail screen and they drift apart). Its factory contract makes the split a declaration:

- **The module declares:** identity (key/icon/titles); the master-list provider (a streamed twin of the collection's data hook); the list-item renderer; the detail/thread renderer; an optional rail (channels/folders); the **create action as a descriptor** (not a hand-placed button); the selection deep-link key.
- **The shell derives:** the page chrome; the desktop create control + the mobile create affordance from the descriptor; the **mobile list↔detail toggle**; tabs/recents + persistence; command-palette federation + the notification surface; deep-linking + back/forward via the selection key.
- **Stays module-specific:** domain rendering, data/stream hooks, mutations, and any bespoke persistent-session overlay (which is a surface-selection concern, AgDR-0229, not a page shape).

### 4. Orthogonality + conformance

The page-shape axis is **orthogonal** to module-KIND (AgDR-0224), the view-renderer catalogue (AgDR-0207), and surface-selection (AgDR-0229). Audits/fitness treat **every** archetype as conformant and flag only **true drift** — a module hand-rolling a `page` instead of the blessed factory; a comm module with a list+detail page that bypasses the master-detail factory; a calculator re-implementing the sections layout.

## Consequences

- The shell ships **one declarative factory per archetype**; a module that fits an archetype goes through its factory rather than hand-rolling the page. New archetypes are added to the closed axis deliberately, not by ad-hoc page code.
- Audits/fitness cite this axis as the **conformance authority** that makes a non-majority page shape legitimate — stopping the "divergent vs the majority" mis-flagging.
- This axis composes with — and does not subsume — **AgDR-0224** (module-KIND), **AgDR-0207** (view-renderer), and **AgDR-0229** (surface-selection). Each references this axis's vocabulary; this axis references theirs.
- **Downstream / consumer concern:** the concrete archetype **catalogue** (how many, named what), the concrete **factory names**, and which module is which shape are the consuming project's own decision (e.g. OLS records its 5-paradigm catalogue + `createCollectionPage` / `createMasterDetailPage` / `SectionsLayout` factory names + the chat/mail assignment in `AgDR-LOCAL-0034`). This paved-road AgDR defines only the page-shape **axis** + the factory-per-archetype **meta-pattern** + the master-detail archetype **contract**.

## Baseline & Deviations

**Baseline:** [Apple HIG — Split Views](https://developer.apple.com/design/human-interface-guidelines/split-views) — **Accessed:** 2026-06-08
**Archived:** https://web.archive.org/web/20260302001918/https://developer.apple.com/design/human-interface-guidelines/split-views
**SourceTier:** vendor-docs
**Alignment:** Partial

**Verified aspects:**

1. The **master-detail** archetype (a persistent list pane driving a detail pane) is a named, canonical UI pattern distinct from a record collection — [Apple HIG — Split Views](https://developer.apple.com/design/human-interface-guidelines/split-views); exemplified by Gmail / Slack / Apple Mail three-pane layouts.
2. A **collection / index** (filterable record list + row detail) is the data-table/index archetype — [Shopify Polaris — Index](https://polaris-react.shopify.com/components/selection-and-input/index-filters).
3. A **settings / sections** surface (stacked configuration sections) is a distinct archetype — [Apple HIG — Settings](https://developer.apple.com/design/human-interface-guidelines/settings).

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
| --- | --- | --- | --- |
| Granularity | Vendors document each archetype in isolation | One **closed page-shape axis** with a factory per archetype | A generic module shell needs auto-distributed behaviour across many modules; a closed axis lets audits derive conformance instead of hand-judging each page against a majority |
| Master-detail realisation | Documented as a layout pattern only | Realised as a **declarative shell factory** under declare-once → shell-derives | Matches the registry "declare-once, shell-derives" contract; stops comm modules hand-rolling and drifting |

## Artifacts

- This AgDR
- [Apple HIG — Split Views](https://developer.apple.com/design/human-interface-guidelines/split-views) — vendor-docs SourceTier
- [Shopify Polaris — Index filters (collection / index archetype)](https://polaris-react.shopify.com/components/selection-and-input/index-filters) — vendor-docs SourceTier
- [Apple HIG — Settings (sections archetype)](https://developer.apple.com/design/human-interface-guidelines/settings) — vendor-docs SourceTier
- Related (cross-reference, not duplicated): **AgDR-0224** (module-KIND — orthogonal axis), **AgDR-0207** (view-renderer catalogue — FEED + custom view live there), **AgDR-0229** (surface-selection — the sibling axis for a concern's region). Consumer-LOCAL downstream records the concrete archetype catalogue + factory names + module assignment (e.g. OLS: AgDR-LOCAL-0034).
