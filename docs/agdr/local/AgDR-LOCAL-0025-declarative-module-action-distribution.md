---
id: AgDR-LOCAL-0025
timestamp: 2026-06-12T20:10:00Z
agent: claude-code
model: claude-fable-5
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: not-applicable
boring_choice: boring
synthesis_kind: standard-adoption
user_validated_date: 2026-06-12
user_validated_by: Gabriel Mille
operational_surface: false
verifications:
  - subject: code
    mechanism: hash-pin
    invocation: automated
    config: apps/web/src/lib/module-registry/types.ts
governs:
  - apps/web/src/lib/module-registry/types.ts
  - apps/web/src/lib/module-action-builders.ts
  - apps/web/src/components/modules/layout/use-collection-layout.ts
  - apps/web/src/components/common/module-toolbar.tsx
  - apps/web/src/components/common/menu/module-menu-content.tsx
  - apps/web/src/components/common/menu/title-bar.tsx
  - apps/web/src/components/modules/views/collection-view-toggle.tsx
  - apps/web/src/components/modules/layout/collection-header.tsx
  - apps/web/src/components/modules/shared/selection-checkbox.tsx
  - apps/web/src/components/modules/shared/data-card.tsx
---

# Declarative module-action distribution — declare intent once, derive the surface per state

> In the context of the Module Action Band (LOCAL-0024) whose contents are today hand-placed per module, I decided each action declares a semantic **intent** (category + priority + context + target) once, and one function **derives** its surface per (mode × device) state — for one generic, consistent distribution, accepting a synthesized category taxonomy over the old `placement` flag.

## Context

- [AgDR-LOCAL-0024](AgDR-LOCAL-0024-shell-canonical-regions-parameterized-vocabulary.md) fixed the **Module Action Band** region. This AgDR decides **what goes in it and where**, generically.
- Today actions are built **imperatively** in `use-collection-layout.ts` via factory builders (`createExportAction`, `createSelectAction`…) gated by props (`showExport`, `showCompare`), each carrying a hand-chosen `placement: 'toolbar' | 'menu' | 'both'` + `mobile` flag ([AgDR-LOCAL-0022](AgDR-LOCAL-0022-responsive-shell-adaptive-chrome-action-placement.md)). This **leaks**: on mobile the menu/toolbar buckets merge; several surfaces live **outside** the model (the multi-view toggle in the context bar, the Compare button in a selection banner, a hard-wired Tools toggle); and "collapse when single" behaves three different ways. There is **no category logic** — `both` can host anything.
- The authoritative pattern (verified by web research this session) is **priority by frequency × importance** with progressive disclosure, a hard cap on always-visible primaries, contextual commands shown only in context, and a universal command surface — see Baseline & Artifacts.
- A universal command surface already exists: the Cmd+K palette ([AgDR-0201](../AgDR-0201-command-palette-cmd-k-federated-provider-spi-shell-search.md)).

## Options Considered

| Option | Pros | Cons |
| ------ | ---- | ---- |
| **Declare intent once → derive placement (chosen)** | One generic rule; no per-module/per-mode hand-placement; no mobile leak; closes the "anything in `both`" hole; aligns with the registry philosophy (LOCAL-0004) | A synthesized category taxonomy to maintain; one-time migration of existing modules |
| Author picks the surface (status quo: `placement` enum) | Already built | The exact pain above — drift, leaks, no category discipline |
| Hardcode actions per module | Maximum flexibility | Anti-registry; guarantees inconsistency; the worst for genericity |

## Decision

Chosen: **a declarative action descriptor on `ModuleDefinition` + a single placement function that derives the surface per state**, because it is the only model that stays consistent across every module and every (mode × device) state and matches the sourced priority/progressive-disclosure principle.

### 1. Action descriptor (declared once)

| Field | Values | Meaning |
| --- | --- | --- |
| **category** | `create` · `output` · `representation` · `find` · `selection` · `domain` · `config` | what kind of action |
| **priority** | `primary` · `secondary` · `rare` | from frequency × importance (NN/g) |
| **context** | `always` · `selection` · `item` | when it is available |
| **target** | `action` · `opens-panel(panelId)` | does it run, or open a region (LOCAL-0024) |

The old `placement: 'toolbar' | 'menu' | 'both'` flag is **removed** — placement is derived, never declared.

### 2. Surfaces & the derivation rule

| Surface (LOCAL-0024 region) | Receives | Source basis |
| --- | --- | --- |
| **Module Action Band** — primary zone | `priority: primary`, `context: always` (≤ 3, ordered by importance) | Fluent primary commands; M3 1–3 actions |
| **Module Action Band** — overflow ⋯ | `secondary` + `rare` | NN/g progressive disclosure; Fluent secondary |
| **Editor Area context bar** — view switcher (`category: representation`) — **with the data + filters, NOT the Module Action Band** | compact, by view count: **2 views → a tiny icon segmented control** (both visible, 1 click); **3+ views → a single trigger + menu** (the active view's icon, opened on demand); weight ∝ frequency | Shopify Polaris Index filters (view tabs sit with the data/filters, separate from the primary actions); M3 segmented (few) / menu (many) |
| **Contextual bar** (transient) | `context: selection` (≤ 2 promoted + ⋯) | Fluent contextual command bar; NN/g bulk actions |
| **Find row / band** (capability) | `category: find` (search **visible field** + filters + sort) | Polaris index filters; NN/g "visible field, not an icon" |
| **Command palette (Cmd+K)** | **every** action, always (auto) | VS Code; AgDR-0201 |
| **Context menu (right-click)** | `context: item` | IntelliJ context actions |

**Responsive = dynamic overflow:** the *logic* is identical in every state; only the rendering collapses (primaries → overflow at narrow widths; on mobile the `create` primary becomes a **FAB**, the rest fold into a single ⋯, the contextual bar is a transient overlay that does **not** replace the mobile Navigation Bar).

### 3. Two explicit calls

- **No per-module menu in the IDE Title Bar.** The Title Bar stays app-level; module discoverability is the ⋯ overflow + Cmd+K + right-click (VS-Code school — justified because the palette already exists). The current bespoke module-menu is removed, not auto-mirrored.
- **Selection is entered by per-item checkboxes**, not a "Select" mode button: a checkbox per item (**always visible in dense Table views** — the column is reserved anyway; **revealed on hover on Cards**, always-visible on touch) + a **page-level select-all in the table header** + the contextual bar on first selection. The checkbox affordance exists **in every view** (Table/Cards/Kanban/…). `createSelectAction` is removed.
- **The selection CONTROL is solid, not glass; the contextual BAR is glass.** A per-item checkbox is a persistent control → it renders on the item's **opaque surface** (a solid chip), with selected-state shown by a **border + surface recolor**, never a frosted / backdrop-blur chip — even though it overlays the card. Blur on a persistent control is forbidden ([AgDR-0037](../AgDR-0037-glass-conventions-backdrop-filter-discipline.md) Tier 1/2 = solid; the deprecated `glass-frosted` tier is its anti-pattern), and the primitive owns its appearance ([AgDR-0227](../AgDR-0227-component-customization-discipline-constrained-primitive-apis.md)). The **contextual selection bar**, by contrast, IS a transient floating surface, so it takes a glass tier (AgDR-0037 Tier 4 `glass-popover`) — the distinction is *type* (persistent control vs transient surface), not position. **Carve-out:** when a control overlays imagery/media, guarantee legibility with a flat, content-tuned **semi-opaque scrim** (dark ~20–40%, WCAG 1.4.11 ≥ 3:1), never decorative frosted glass. The hover-reveal-on-cards / always-on-touch placement above is orthogonal to this surface rule.
- **Selection is unbounded; per-action limits are enforced at action time, not on the selection itself.** Per the bulk-selection scope model (row → page → dataset, with **no selection cap** — PatternFly / HashiCorp Helios, see Artifacts), selecting items carries no maximum. A feature's limit (e.g. **compare ≤ 10**) is validated when that action runs (the Compare control accepts 2–10), NOT by capping the shared selection store — capping selection at the compare limit wrongly blocks legitimate bulk delete / export of many rows. The contextual bar is **sticky** so its actions stay reachable while scrolling a long list.

### Scope boundary

This AgDR governs **what populates the Module Action Band + the selection/find/context surfaces, and the derivation rule**. Region existence/names = [AgDR-LOCAL-0024](AgDR-LOCAL-0024-shell-canonical-regions-parameterized-vocabulary.md); side-bar/panel positions, movability, split, persistence = AgDR-LOCAL-0026 (B).

## Consequences

- `ModuleDefinition` gains a declared `actions` capability (the descriptor above); the imperative builders + `showExport`/`showCompare` props in `use-collection-layout.ts` are replaced by declarations + one placement function.
- The `ModuleAction.placement` contract from [AgDR-LOCAL-0022](AgDR-LOCAL-0022-responsive-shell-adaptive-chrome-action-placement.md) is **superseded** for action placement; LOCAL-0022's responsive *principle* stands, and its action-placement section is rewritten in place to defer to this AgDR (rewrite-over, build-phase).
- The IDE Title Bar module-menu and `createSelectAction` are removed; selection uses per-view checkboxes. The multi-view switcher lives **with the data** (the Editor Area context bar, alongside stats + filters), **not** the Module Action Band — for a data collection the view switcher belongs near the data, separate from the primary actions (Polaris Index filters; the VS-Code "controls in the toolbar" model fits a text editor, not a data collection).
- `docs/architecture/shell.md` updated alongside the code change (same commit; AgDR-0147/0144).
- **Honesty note:** the priority / progressive-disclosure / contextual / selection-by-checkbox / visible-search principles are sourced (below); the **category taxonomy** and the **exact descriptor schema + derivation function** are synthesis.

## Baseline & Deviations

**Baseline:** [Microsoft Fluent — Command design basics](https://learn.microsoft.com/en-us/windows/apps/design/basics/commanding-basics) — **Accessed:** 2026-05-31
**Archived:** https://web.archive.org/web/20260101000000/https://learn.microsoft.com/en-us/windows/apps/design/basics/commanding-basics
**SourceTier:** vendor-docs
**Alignment:** Partial

**Verified aspects:**

- Primary (always-visible, ordered by importance) vs Secondary (overflow) commands, with dynamic overflow at width breakpoints — [Fluent Command bar](https://learn.microsoft.com/en-us/windows/apps/design/controls/command-bar).
- Show only a few important options first, defer the rest (frequency × importance) — [NN/g Progressive Disclosure](https://www.nngroup.com/articles/progressive-disclosure/).
- 1–3 primary actions then overflow; FAB = the single most important action — [Material 3 app bars](https://m3.material.io/components/app-bars/guidelines).
- Selection via per-item checkboxes + select-all + a contextual action bar (not a mode button) — [Material data tables](https://m1.material.io/components/data-tables.html), [Polaris Resource list](https://polaris-react.shopify.com/components/lists/resource-list), [NN/g Bulk Actions](https://www.nngroup.com/videos/bulk-actions-design-guidelines/).
- The selection **control** is solid on the item's opaque surface with border-on-select — NOT a glass/frosted chip — across every enterprise data-grid system: [PatternFly Card view](https://www.patternfly.org/patterns/card-view/design-guidelines) ("In the top-right corner of your card, add a checkbox", solid + selected-border), [IBM Carbon Tile](https://carbondesignsystem.com/components/tile/usage/), [Shopify Polaris Resource list](https://polaris-react.shopify.com/components/lists/resource-list), [Salt selectable card](https://www.saltdesignsystem.com/salt/patterns/selectable-card), [Material 3 Cards](https://m3.material.io/components/cards/guidelines) + its overlay-for-state mechanism being a flat [state layer](https://m3.material.io/foundations/interaction/states/state-layers) (explicitly NOT a frosted material). The over-imagery legibility carve-out is a content-tuned semi-opaque **scrim** meeting [WCAG SC 1.4.11 ≥ 3:1](https://www.w3.org/WAI/WCAG21/Understanding/non-text-contrast.html) ([NN/g — Text over images](https://www.nngroup.com/articles/text-over-images/) worst-case rule), not decorative glass. [Apple HIG Materials](https://developer.apple.com/design/human-interface-guidelines/materials) (Liquid Glass) is the lone pro-glass source but governs native vibrancy and **excludes the content layer** — a grid checkbox is a content-layer affordance, so it points back to solid here.
- Bulk-selection scope = row → page → dataset, with **no selection cap**, and the bulk-action bar **persists while scrolling** — [PatternFly Bulk selection](https://www.patternfly.org/patterns/bulk-selection/), [HashiCorp Helios Table multi-select](https://helios.hashicorp.design/patterns/table-multi-select), [Eleken — Bulk actions UX](https://www.eleken.co/blog-posts/bulk-actions-ux). A per-action limit (compare ≤ 10) is therefore validated at action time, not by capping the shared selection.
- Search = a **visible field**, not an icon-only; grouped with filters/sort at the top of the list — [NN/g Search: Visible and Simple](https://www.nngroup.com/articles/search-visible-and-simple/), [Polaris Index filters](https://polaris-react.shopify.com/components/selection-and-input/index-filters).
- The **view switcher** (saved-view tabs) sits **with the data + filters**, separate from the primary page actions — [Polaris Index filters](https://polaris-react.shopify.com/components/selection-and-input/index-filters). So for a data collection it belongs in the Editor Area context bar, not the Module Action Band (the VS-Code editor-toolbar model fits a text editor, not a data collection).
- A universal command surface holds every command — [VS Code Command Palette](https://code.visualstudio.com/api/ux-guidelines/command-palette).

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
| --- | --- | --- | --- |
| Action placement | Fluent author-assigns primary/secondary per command | A fixed **category** taxonomy + **derived** placement | OLS needs generic auto-distribution across 40+ modules and 4 states; deriving from declared intent removes per-module drift. |
| Per-module menu | A module menu in the Title/menu bar | **No per-module menu** in the Title Bar | The Cmd+K palette (AgDR-0201) already covers universal discoverability; a second mirror would only re-introduce divergence. |
| View switcher **placement** | VS Code puts view/layout controls in the editor toolbar | The view switcher lives **with the data** (Editor Area context bar, with stats + filters), **not** the Module Action Band | A data collection is not a text editor: Polaris Index filters / Notion / Airtable put the view switcher next to the data with the filters, separate from the primary actions. Applying VS Code's editor-toolbar model here was a misfit. |
| View switcher form | M3 segmented control (all views always visible) | Hybrid by count: segmented for 2 views, a single trigger + menu for 3+ | At 2 views a segmented control is already compact (1-click, both visible); at 3+ a permanent `n × icon` segmented control reserves band width for nothing, so it collapses to a trigger + menu (weight ∝ frequency). |

## Artifacts

- [Microsoft Fluent — Command design basics](https://learn.microsoft.com/en-us/windows/apps/design/basics/commanding-basics)
- [Microsoft Fluent — Command bar (primary/secondary/overflow)](https://learn.microsoft.com/en-us/windows/apps/design/controls/command-bar)
- [Material Design 3 — App bars](https://m3.material.io/components/app-bars/guidelines)
- [Nielsen Norman Group — Progressive Disclosure](https://www.nngroup.com/articles/progressive-disclosure/)
- [Shopify Polaris — Resource list (bulk actions)](https://polaris-react.shopify.com/components/lists/resource-list)
- [Shopify Polaris — Index filters (view tabs sit with the data + filters)](https://polaris-react.shopify.com/components/selection-and-input/index-filters)
- [PatternFly — Bulk selection (row/page/dataset scope, no cap)](https://www.patternfly.org/patterns/bulk-selection/)
- [HashiCorp Helios — Table multi-select](https://helios.hashicorp.design/patterns/table-multi-select)
- [VS Code — Command Palette UX](https://code.visualstudio.com/api/ux-guidelines/command-palette)
- [PatternFly — Card view (selection checkbox top-right, solid + selected-border)](https://www.patternfly.org/patterns/card-view/design-guidelines)
- [IBM Carbon — Tile (selectable tile on the surface)](https://carbondesignsystem.com/components/tile/usage/)
- [Salt Design System — Selectable card](https://www.saltdesignsystem.com/salt/patterns/selectable-card)
- [Material 3 — State layers (flat color overlay, not a frosted material)](https://m3.material.io/foundations/interaction/states/state-layers)
- [W3C — WCAG SC 1.4.11 Non-text Contrast (≥ 3:1)](https://www.w3.org/WAI/WCAG21/Understanding/non-text-contrast.html)
- [Nielsen Norman Group — Text over images (worst-case contrast)](https://www.nngroup.com/articles/text-over-images/)
- [Apple HIG — Materials (Liquid Glass excludes the content layer)](https://developer.apple.com/design/human-interface-guidelines/materials)
