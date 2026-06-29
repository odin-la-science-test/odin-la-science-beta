---
id: AgDR-LOCAL-0034
timestamp: 2026-06-08T15:30:00Z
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
    mechanism: hash-pin
    invocation: automated
    config: apps/web/src/lib/create-master-detail-page.tsx
governs:
  - apps/web/src/lib/create-collection-page.tsx
  - apps/web/src/lib/create-master-detail-page.tsx
  - apps/web/src/components/modules/layout/sections-layout.tsx
  - apps/web/src/features/chat/page.tsx
  - apps/web/src/features/mail/page.tsx
---

# OLS layout-paradigm catalogue — the 5 concrete page archetypes + their factories + chat/mail migration (applies AgDR-0230)

> In the context of OLS applying AgDR-0230's page-shape axis, facing audits that flagged its non-collection pages as divergence, I decided OLS's concrete 5-paradigm catalogue — each mapped to a named shell factory (createCollectionPage / createMasterDetailPage / SectionsLayout) — and migrated chat/mail onto the master-detail factory, accepting one catalogue to maintain.

## Context

- [AgDR-0230](../AgDR-0230-page-shape-layout-paradigm-taxonomy.md) defines the paved-road **page-shape axis**: a closed set of named archetypes, each realised by a shell-blessed declarative factory (declare-once → shell-derives), conformance **derived** from the factory used, orthogonal to module-KIND (AgDR-0224), the view-renderer (AgDR-0207) and surface-selection (AgDR-0229). This AgDR is the **OLS-specific application** — the concrete 5-paradigm catalogue, the OLS factory names, and the chat/mail migration the gap exposed (mirrors how [LOCAL-0030](AgDR-LOCAL-0030-module-kind-classification-notifications-system-modulekey-de-overload.md) applies AgDR-0224).
- A whole-repo module audit (this session) found 30/36 OLS modules use `createCollectionPage`; the other 6 diverge **intentionally** — they are different *page shapes*, not drift. Audits kept re-flagging them as "divergent vs the majority"; this catalogue makes the legitimate shapes conformant.
- Two shell-blessed content layouts already realised two paradigms (`CollectionLayout` via `createCollectionPage`, and `SectionsLayout`). The communication modules `chat` and `mail` hand-rolled their list↔detail screens instead of going through a blessed layout — the real coherence gap (Decision §3). (`video-call` is **not** in this set — §3.)

## Options Considered

| Option | Pros | Cons |
| ------ | ---- | ---- |
| **A — Record OLS's concrete 5-paradigm catalogue + factory names + chat/mail migration, applying AgDR-0230 (chosen)** | Binds the paved page-shape axis to OLS's real factories so audits cite this slug to treat the 5 as conformant; closes the comm hand-roll gap with a 3rd factory; mirrors the proven LOCAL-0030 ↔ AgDR-0224 split | One LOCAL catalogue to maintain alongside the paved parent; one new factory to build |
| B — Inline the generic page-shape axis into this LOCAL record (no paved parent) | One file | Mis-files a generalisable, NN/g-sourced meta-pattern as OLS-local — breaches the [AgDR-0006](../AgDR-0006-paved-road-override-mechanism.md) gate (generalisable ⇒ paved) and the LOCAL-0030/0224 precedent |
| C — Documentation-only note (no AgDR) | Lightest | Not a governed decision; audits/fitness cannot cite it as the authority that makes a paradigm conformant; drifts |

## Decision

Chosen: **Option A**, because AgDR-0230 mandates the page-shape axis generically and OLS must bind its concrete archetypes to its own factories for audits to derive conformance. The paradigm is **inferred** from the factory a module uses — **not** a new declared `ModuleDefinition` field (minimal-authoring, AgDR-0159).

### 1. The five OLS paradigms

| Paradigm | Page shape | Realised by | Example modules | Also governed by |
| --- | --- | --- | --- | --- |
| **Collection** (default) | filterable record list + detail/inspector | `createCollectionPage` → `CollectionLayout` | bacteriology, notes, equipment, … (28) | LOCAL-0021 |
| **Master-detail / real-time-comm** | always-visible master list + live detail/thread + modal create | `createMasterDetailPage` → `MasterDetailLayout` (§3) | chat, mail | — (this AgDR) |
| **Calculator / tool** | stateless sections on `SectionsLayout`, no entity | `SectionsLayout` (`sections[]` declared) | biotools, buffer-calc | SectionsLayout existing |
| **System feed** | reverse-chron aggregator stream (`views: ['feed']`) | `createCollectionPage` with the `feed` view | notifications | LOCAL-0030 §3 / AgDR-0207 §10 |
| **Custom-view collection** | a collection plus a bespoke view via `registerView` | `createCollectionPage` + `registerView` | microplate, phylogeny | AgDR-0207 §7 |

### 2. Conformance consequence

OLS audits and the craft/full-audit sweeps treat all five paradigms as **conformant** (citing this slug + AgDR-0230). They flag only **true drift**, e.g.: a collection module that hand-rolls a `page.tsx` instead of `createCollectionPage`; a comm module **with a list↔detail page** (chat / mail) that does **not** go through `MasterDetailLayout`; a calculator that re-implements `SectionsLayout`.

### 3. The OLS master-detail factory: `createMasterDetailPage`

`chat` and `mail` hand-rolled their list↔detail screens (`mail` even hand-placed its compose `<Button>` instead of declaring a `create` action — bypassing the LOCAL-0025 action band; the two drifted from each other). The fix is the 3rd shell-blessed factory `createMasterDetailPage`, realising AgDR-0230's master-detail contract for OLS:

- **The OLS module declares**: identity (`moduleKey`/icon/titles); the master-list provider (`useList`/`useThreadList`, a streamed twin of `useData`); `renderListItem`; `renderDetail`/`renderThread`; the optional channel/folder rail; the `create` action **descriptor** (LOCAL-0025, `category: 'create'`); the `selectionParam` (URL deep-link key); reuses the declared `search` + `notificationProvider`.
- **The OLS shell derives**: the `ModuleLayout`/`ModuleHeader` chrome (LOCAL-0024); the desktop create control + mobile create-FAB from the descriptor; the **mobile list↔detail toggle** (which `chat` hand-coded and `mail` lacked); tabs/recents + persistence; Cmd+K federation + the notification bell (SPI); deep-linking + back/forward via `selectionParam`.
- **Stays module-specific**: domain rendering (list/thread/composer), data hooks + websocket/stream, mutations (send, mark-read, move-folder).

`video-call` is **not** a master-detail page. Its real surface is a **persistent `globalOverlay`** — a live call that must survive navigation (AgDR-0229: persistent session; Slack huddles / Discord / Meet PiP / Teams) — and its route is only a thin launcher; a live call is an ephemeral *session*, not a selectable record, so it fails the master-detail (list+detail) preconditions. Two `video-call` follow-ups are tracked separately: **(a)** the call overlay must be **non-blocking / minimizable / PiP**, never the current blocking fullscreen (`fixed inset-0`) that disables the whole shell — a surface-selection concern (AgDR-0229 / LOCAL-0035); **(b)** the launcher route *may later* become a **call-history + contacts master-detail** (the Teams "Calls" pattern), a future `createMasterDetailPage` consumer — not today's. The executable follow-up of THIS decision is the migration of `chat` and `mail` only.

### 4. Per-paradigm compositing against the workspace background

How each of the five paradigms (§1) composites its content surfaces against the **per-workspace page-background texture** (Munin Atlas = dots, Hugin Lab = grid; Aceternity UI, rendered as the `pointer-events-none absolute inset-0` background layer in `backgrounds.tsx`, bound per-workspace in `accent-colors.ts`). This applies AgDR-0037 (content solid, blur overlay-only) and LOCAL-0027 (the inset content card is the single content surface; the texture shows in the inset gap). The surface treatment follows the **archetype**, not one house style — a sourced distinction (Apple HIG / Polaris / M3 / NN/g).

**The determinant — page density (workspace vs browse).** Whether a surface is **full-bleed** (edge-to-edge, no gutter, texture covered) or **inset** (contained, the LOCAL-0027 Arc gap reveals the texture) follows one axis: how dense and persistent the page is. A page that *is* the workspace — dense, multi-pane, worked in continuously — goes full-bleed to maximise content ([Apple HIG — Layout](https://developer.apple.com/design/human-interface-guidelines/layout): "Extend content to fill the screen or window… to the edges"; [NN/g — content-to-chrome ratio](https://www.nngroup.com/articles/content-chrome-ratio/)). A page that is *browsed / read / configured* stays inset for reading comfort and focus ([Apple HIG — Settings](https://developer.apple.com/design/human-interface-guidelines/settings) contained grouped panes; M3 layout margins; the LOCAL-0027 inset). It is a **continuum, not a binary**: even a collection widens toward full-width as its record table gets column-dense ([Polaris — Layout](https://shopify.dev/docs/apps/design/layout): "use a full-width page… for index pages with many columns" / normal width "if the index doesn't need full width"). The texture in the margins is therefore a *consequence* of the inset gutter, not a separate rule.

| Paradigm | Compositing | Surface |
| --- | --- | --- |
| **Collection** (default) | Full-width when the record table is column-dense, else normal/contained; rows on solid `bg-background` (zebra `bg-muted/50`), **not** per-record cards-on-canvas | solid (Tier 1/2) |
| **Master-detail / real-time-comm** | **Full-bleed dense-app split** (rail → master list → detail/thread); maximal content-to-chrome; controls read as a distinct plane via tone+separators, never an inset background; mobile collapses to one full-bleed pane | solid edge-to-edge panes |
| **Calculator / tool** | **Stacked solid sections** (the contained pole); grouped by separators/spacing/optional `bg-card`; no entity, not full-bleed; inside the inset card | solid sections |
| **System feed** | **Cards-on-canvas**: discrete solid `bg-card` items separated from the background — the heterogeneous-aggregation case where the texture between cards is read as canvas | solid cards |
| **Custom-view collection** | A collection shell whose bespoke view is a **pan/zoom spatial canvas**: domain objects in canvas-space over the workspace texture | solid objects on canvas |

**Sourced principle** (no OLS-specific defence needed):

1. **Content is solid; blur is overlay-only** — AgDR-0037 (Apple HIG Materials, MS Fluent, M3). Every content/card/pane above is opaque.
2. **Composition follows archetype** — master-detail is a full-bleed split with a control/nav plane floating over a full-bleed content layer ([Apple HIG — Split Views](https://developer.apple.com/design/human-interface-guidelines/split-views), [Sidebars](https://developer.apple.com/design/human-interface-guidelines/sidebars), [Layout](https://developer.apple.com/design/human-interface-guidelines/layout), [Materials](https://developer.apple.com/design/human-interface-guidelines/materials); + AgDR-0230); collection/index is full-width-when-column-dense, else contained, **rows not cards** ([Polaris — Layout](https://shopify.dev/docs/apps/design/layout), [resource-index](https://polaris-react.shopify.com/patterns/resource-index-layout)); sections/settings is **contained grouped panes** ([Apple HIG — Settings](https://developer.apple.com/design/human-interface-guidelines/settings)); feed is a **cards grid of heterogeneous items** ([M3 — canonical layouts](https://m3.material.io/foundations/layout/canonical-examples/overview), [M3 — Cards](https://m3.material.io/components/cards/guidelines), [NN/g — Cards](https://www.nngroup.com/articles/cards-component/)).
3. **Region-vs-background mechanism** — a card is *defined* by a background/border differing from the canvas ([NN/g — Cards](https://www.nngroup.com/articles/cards-component/), [Common Region](https://www.nngroup.com/articles/common-region/)); escalate whitespace → background-contrast only when needed ([NN/g — Visual Hierarchy](https://www.nngroup.com/articles/visual-hierarchy-ux-definition/)); the content canvas is the central data region, maximize content-to-chrome ([NN/g — chrome](https://www.nngroup.com/articles/browser-and-gui-chrome/), [content-chrome ratio](https://www.nngroup.com/articles/content-chrome-ratio/)); component **type** maps to an elevation layer — flat page vs raised cards vs sunken dense workspace ([Atlassian — Elevation](https://atlassian.design/foundations/elevation); [M3 — surface roles](https://m3.material.io/styles/color/roles)). No single source states "page types composite differently" as one rule; it is the **intersection** of these.

> **Honesty note** (cf. LOCAL-0027). The *meaning* assigned to the per-workspace dot/grid texture is **OLS product-identity synthesis**, not sourced. The functional use of dot/grid backgrounds in infinite-canvas tools (zoom feedback, snapping, orientation) is sourced ([Goodnotes](https://www.goodnotes.com/blog/building-whiteboard-infinite-canvas), [FigJam](https://help.figma.com/hc/en-us/articles/1500004362321-Guide-to-FigJam), [tldraw](https://tldraw.dev/examples/things-on-the-canvas)), and the spatial-canvas-with-objects paradigm is established ([infinitecanvas.cc](https://infinitecanvas.cc/)). But **no formal HCI source classifies a background texture as a "signifier" of surface-type**, and the *same* texture circulates as a purely decorative web motif with no canvas semantics ([Aceternity — Grid and Dot Backgrounds](https://ui.aceternity.com/components/grid-and-dot-backgrounds)). So: the workspace texture as a brand-identity "canvas" on which content floats, the feed gaps reading as canvas, and the custom-view spatial surface being *that* textured canvas are OLS aesthetic choices — exactly parallel to LOCAL-0027's Arc-inset note. The custom-view row is therefore marked **ols-synthesis**; feed is **partly-sourced** (cards-on-canvas sourced, "texture = canvas" not).

*Cross-ref: LOCAL-0027 (the inset content-card surface this composites onto), AgDR-0037 (solid/blur tiers), AgDR-0230 (page-shape axis), LOCAL-0017 (tokens).*

## Scope boundary

This AgDR decides **only the OLS catalogue**: the 5 concrete paradigm names, their factory names, and which module is which shape. It does **not** restate the page-shape **axis**, the factory-per-archetype **meta-pattern**, or the master-detail **contract** — those are **AgDR-0230**'s. Module KIND is LOCAL-0030/AgDR-0224; the view catalogue LOCAL-0021/AgDR-0207; surface-selection LOCAL-0035/AgDR-0229.

## Consequences

- Factory `apps/web/src/lib/create-master-detail-page.tsx`; `chat` and `mail` migrate to it (their bespoke split + `mail`'s hand-placed compose button are removed; create becomes a declared LOCAL-0025 action).
- OLS audits/fitness reference this slug (+ AgDR-0230) to treat the 5 paradigms as conformant (stops the re-flagging).
- `docs/architecture/shell.md`, `docs/architecture/module-system.md`, `apps/web/CONVENTIONS.md` (the "2 layouts" statement becomes 3) and `docs/tutorials/module-creation-guide.md` are updated in the same change (docs-sync, AgDR-0144/0147).

## Baseline & Deviations

**Baseline:** [Apple HIG — Split Views](https://developer.apple.com/design/human-interface-guidelines/split-views) — **Accessed:** 2026-06-08
**Archived:** https://web.archive.org/web/20260608000000/https://developer.apple.com/design/human-interface-guidelines/split-views
**SourceTier:** vendor-docs
**Alignment:** Full

**Verified aspects:**

- The **master-detail** archetype, the **collection/index**, and the **sections/settings** archetype are adopted from AgDR-0230's sourced set (Apple HIG Split Views; Polaris Index; Apple HIG Settings) — no deviation from the archetype definitions.
- OLS realises each archetype with a named shell factory one-to-one (`createCollectionPage` / `createMasterDetailPage` / `SectionsLayout`), per AgDR-0230's factory-per-archetype meta-pattern.
- The paradigm is **inferred from the factory used** (not a declared flag), per AgDR-0230 §2 and minimal-authoring (AgDR-0159).

No deviation from the AgDR-0230 page-shape axis; the only OLS-specific content is the concrete 5-paradigm catalogue, the factory names, and the chat/mail assignment, which are LOCAL by construction (per [AgDR-0006](../AgDR-0006-paved-road-override-mechanism.md) — generalisable axis paved in AgDR-0230, concrete catalogue local here).

## Artifacts

- This AgDR
- [AgDR-0230 — page-shape / layout-paradigm taxonomy](../AgDR-0230-page-shape-layout-paradigm-taxonomy.md) — the paved-road parent this record applies
- [Apple HIG — Split Views](https://developer.apple.com/design/human-interface-guidelines/split-views) — vendor-docs
- [Shopify Polaris — Index filters](https://polaris-react.shopify.com/components/selection-and-input/index-filters) · [Apple HIG — Settings](https://developer.apple.com/design/human-interface-guidelines/settings) — vendor-docs
- §4 per-paradigm compositing sources (verified by fetch): [Apple HIG — Layout](https://developer.apple.com/design/human-interface-guidelines/layout) · [Materials](https://developer.apple.com/design/human-interface-guidelines/materials) · [Polaris — resource-index](https://polaris-react.shopify.com/patterns/resource-index-layout) · [M3 — canonical layouts](https://m3.material.io/foundations/layout/canonical-examples/overview) · [M3 — Cards](https://m3.material.io/components/cards/guidelines) · [M3 — surface roles](https://m3.material.io/styles/color/roles) · [NN/g — Cards](https://www.nngroup.com/articles/cards-component/) · [NN/g — Common Region](https://www.nngroup.com/articles/common-region/) · [NN/g — content-to-chrome ratio](https://www.nngroup.com/articles/content-chrome-ratio/) · [Atlassian — Elevation](https://atlassian.design/foundations/elevation) · [tldraw](https://tldraw.dev/examples/things-on-the-canvas) · [infinitecanvas.cc](https://infinitecanvas.cc/) · [Aceternity — Grid/Dot Backgrounds](https://ui.aceternity.com/components/grid-and-dot-backgrounds) (decorative-use counter-evidence)
- Related: [AgDR-LOCAL-0004](AgDR-LOCAL-0004-module-registry-extension-architecture.md) (registry "declare-once"), [AgDR-LOCAL-0021](AgDR-LOCAL-0021-collection-system-capability-on-module-definition.md), [AgDR-LOCAL-0024](AgDR-LOCAL-0024-shell-canonical-regions-parameterized-vocabulary.md), [AgDR-LOCAL-0030](AgDR-LOCAL-0030-module-kind-classification-notifications-system-modulekey-de-overload.md) (orthogonal KIND axis), [AgDR-0207](../AgDR-0207-view-mode-toggles-table-cards-timeline-kanban-gantt-per-collection-module.md) (custom-view + feed)
