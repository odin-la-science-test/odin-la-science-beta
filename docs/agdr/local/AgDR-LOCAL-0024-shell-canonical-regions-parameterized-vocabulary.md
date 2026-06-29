---
id: AgDR-LOCAL-0024
timestamp: 2026-05-31T02:00:00Z
agent: claude-code
model: claude-opus-4-8
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: not-applicable
boring_choice: boring
synthesis_kind: standard-adoption
user_validated_date: 2026-05-31
user_validated_by: Gabriel Mille
operational_surface: false
verifications:
  - subject: code
    mechanism: hash-pin
    invocation: automated
    config: apps/web/src/lib/layout-engine.ts
governs:
  - apps/web/src/components/common/app-shell.tsx
  - apps/web/src/lib/layout-engine.ts
  - apps/web/src/components/common/desktop-resizable-layout.tsx
  - apps/web/src/components/common/center-content.tsx
  - apps/web/src/components/common/classic-shell-layout.tsx
  - apps/web/src/components/common/mobile-layout.tsx
  - docs/architecture/shell.md
  - docs/architecture/glossary.md
---

# Shell architecture — canonical regions, one parameterized shell (mode × device), and a single region vocabulary

> In the context of an under-governed dual shell, I decided to fix **canonical shell regions** rendered by **one** construction parameterized by mode (Classic/IDE) and device (Desktop/Mobile) — using the VS Code vocabulary plus an OLS module action band — to give one shared mental model and end naming drift, accepting a one-time rename of components and docs.

## Context

- OLS already ships a **VS-Code-class shell** (declarative `layout-engine.ts`, activity bar ⇄ panel registry, primary/secondary side bars, bottom panel, tab bar + editor-group **split view**, drag-to-relocate side bars, 6 per-user-persisted Zustand stores, mobile overlays) — verified in `apps/web/src`. Yet only [AgDR-LOCAL-0005](AgDR-LOCAL-0005-mode-duality-classic-ide-shell-workspace.md) (Classic/IDE duality), [AgDR-LOCAL-0022](AgDR-LOCAL-0022-responsive-shell-adaptive-chrome-action-placement.md) (responsive chrome) and [AgDR-LOCAL-0004](AgDR-LOCAL-0004-module-registry-extension-architecture.md) (module registry) touch it. The region skeleton + vocabulary were never decided.
- **Naming drift** is real and confusing: the same conceptual region has different component names per mode — the action bar was `ToolbarRow` (now renamed to `ModuleActionBand`), the Classic right panel is `ClassicPanelSidebar`, the mobile top bar is `ModuleHeader` (despite "header" it is `lg:hidden` mobile-only), and both primary + secondary side bars default to side `'right'` (`sidebar-mode-store.ts:43-44`). There is no single glossary an engineer or agent can read.
- The "**one shell, mode/device are parameters**" property is *implemented* (a single `app-shell.tsx` + `layout-engine.ts` branch on `layoutMode` + a 1024px breakpoint) but never **stated** as a binding principle — so nothing prevents a future contributor from forking a parallel Classic/Mobile codebase.
- This is the **first of a 3-AgDR family**: **A (this) = regions + vocabulary**, then **C = declarative action distribution** (the module action band's internals), then **B = panel/side-bar management** (positions, movability, split, persistence). A is the substrate the other two reference.

## Options Considered

| Option | Pros | Cons |
| ------ | ---- | ---- |
| **Canonical regions named from the VS Code workbench vocabulary + one parameterized shell (chosen)** | Boring, industry-canonical lexicon engineers already know; one name per region across modes; ratifies the existing single-construction reality; gives B/C a stable substrate | One-time rename of components + docs; a few OLS-specific additions to justify |
| Invent an OLS-native region vocabulary | Tailored to OLS wording | Reinvents a solved lexicon; loses transfer from VS Code/JetBrains familiarity; cargo-cult-in-reverse |
| Keep status quo (per-mode names, undocumented) | Zero work now | The drift that motivated this; no shared model; B/C would have nothing to anchor to; agents keep re-discovering the shell |
| Two separate shells (Classic vs IDE) as parallel code | Each mode independent | Doubles maintenance; contradicts the existing shared `layout-engine`; guarantees divergence — explicitly rejected |

## Decision

Chosen: **a canonical, mode-agnostic set of shell regions, rendered by one shell construction parameterized by `(mode, device)`, named with the VS Code workbench vocabulary plus an OLS `Module Action Band`** — because it is the boring, transferable lexicon, it ratifies what `layout-engine.ts` already does, and it is the substrate AgDR-LOCAL-0025 (actions) and -0026 (panels) build on.

### Canonical regions (one name each — used in code, docs, and by agents)

| Canonical region | Role | Current component(s) → to be aligned |
| --- | --- | --- |
| **Title Bar** | Top global strip: app/module menus + global navigation (breadcrumb, history back/fwd). Undo/redo is **not** here — it lives in the History Panel ([AgDR-0197](../AgDR-0197-undo-redo-and-history-command-log-capability.md)). | `menu/title-bar.tsx` (IDE), `navigation-bar.tsx` (Classic). **No mobile shell Title Bar:** `app-top-bar.tsx` is a **desktop hub header** (carries the account `UserMenu`), and `module-header.tsx` is a **page-level** mobile name/back/actions bar (`components/modules/layout/`, not a shell region) ‡ |
| **Activity Bar** | Compact icon rail that opens/switches panels in the Activity Panel. It is a **product app-switcher**, not a VS Code mono tool-rail: a product module shows its **full-colour brand icon** (its identity, never recoloured — Google/Odoo/Slack paradigm), and the active item is signalled by a **separate indicator**, not an icon tint; only the core workbench tools (Explorer, History) use a mono Lucide glyph (AgDR-0203 / AgDR-0224 §65). | `activity-bar/activity-bar.tsx`, `activity-bar/panel-icon.tsx` |
| **Activity Panel** | The side zone the Activity Bar opens — **distinct** from the two side bars | `panel-registry` zone `activity-panel`, `desktop-resizable-layout.tsx` |
| **Primary Side Bar** | Main side-panel zone — module navigation / filters / sections (default content; assignment rule in [LOCAL-0026](AgDR-LOCAL-0026-panel-sidebar-management.md)) | `desktop-resizable-layout.tsx` (zone `primary`), `classic-panel-sidebar.tsx` (Classic), `mobile-sidebar-overlay.tsx` (Mobile) |
| **Secondary Side Bar** | Inspector zone — contextual detail of the selected item (default content; assignment rule in [LOCAL-0026](AgDR-LOCAL-0026-panel-sidebar-management.md)) | `desktop-resizable-layout.tsx` (zone `secondary`) |
| **Panel** | Bottom dock | `bottom-panel/*`, `bottom-panel-overlay.tsx` (Mobile) |
| **Editor Area** | Content + **Tab Bar** + editor groups (split) | `center-content.tsx`, `tab-bar/*` |
| **Module Action Band** | Per-module bar: identity + primary actions + overflow (internals = AgDR-LOCAL-0025). The **view switcher is NOT here** — for a data collection it lives with the data (Editor Area context bar), per LOCAL-0025. | `module-action-band.tsx` (renamed from `toolbar-row.tsx`); on mobile the per-module actions render in the page-level `module-header.tsx` ‡ |
| **Status Bar** | Bottom info strip — full in IDE; **minimal conditional rendering in Classic** (materialises only for essential status: offline / pending-sync) — see matrix | `status-bar/status-bar.tsx` |
| **Navigation Bar (mobile)** | Bottom mobile navigation | `mobile-bottom-bar.tsx` |
| **Utility cluster** (account · settings · notifications bell) | Always-available global utilities — **top-right of the header in BOTH modes** ([NN/g utility navigation](https://www.nngroup.com/articles/utility-navigation/): *"migrated to the top-right corner… users look there for Log in, Search, My Account"*). Never primary nav, never an IDE-only rail. Reached by **role accessor**, never `getById('notifications')` ([LOCAL-0030](AgDR-LOCAL-0030-module-kind-classification-notifications-system-modulekey-de-overload.md) / [AgDR-0224](../AgDR-0224-module-kind-taxonomy-shell-surface-placement.md)). | **Target:** IDE → `menu/title-bar.tsx` top-right (account + settings + bell), with the **passive online/sync + pending badge in the Status Bar** (not the cluster); Classic → `navigation-bar` top-right (the **same** interactive cluster), with online/sync in the **minimal conditional Status Bar**; Mobile → Navigation Bar. **Current (to migrate):** scattered across `app-top-bar.tsx` / `status-bar` / the `classic-sidebar` **footer** / `mobile-bottom-bar`, with **two** IDE account menus (`ActivityBarUserAvatar` + `UserMenu`) → collapse to one top-right cluster; the `classic-sidebar` footer placement is **dropped** (top-right is the NN/g-sourced home). |

‡ **Shell region vs page-level component.** `module-header.tsx` and `app-top-bar.tsx` are *page-level* components a module page renders — not guaranteed shell regions the shell mounts in every state. An agent must not treat them as always-present chrome: the mobile name/back/actions strip is page-level (`ModuleHeader`), not a canonical shell Title Bar.

### Region × state matrix (which region renders where)

| Region | IDE · Desktop | Classic · Desktop | Mobile (both modes) |
| --- | --- | --- | --- |
| Title Bar | ✅ menu + breadcrumb | ✅ breadcrumb (undo/redo = Ctrl+Z/Y; history **browser** is IDE-only, AgDR-0197) | ➖ no shell Title Bar — page-level `ModuleHeader` (name + back + actions) ‡ |
| Activity Bar | ✅ | ➖ (Classic side nav replaces) | ➖ |
| Activity Panel | ✅ | ➖ | ✅ via the single overlay † |
| Primary Side Bar | ✅ | ✅ (as right panel) | ✅ via the single overlay † |
| Secondary Side Bar | ✅ | ✅ (shares the one panel) | ✅ via the single overlay † |
| Panel (bottom) | ✅ | ➖ | ✅ slides from bottom |
| Editor Area + Tab Bar | ✅ (+ split) | ✅ (card, no tabs) | ✅ single |
| Module Action Band | ✅ | ✅ | ✅ (compact + FAB, page-level `ModuleHeader`) |
| Status Bar | ✅ full | ◐ **minimal conditional** (renders only for essential status: offline / pending) | ➖ |
| Navigation Bar (mobile) | ➖ | ➖ | ✅ |
| Utility cluster (account · settings · bell) | Title Bar top-right | nav-bar top-right | Navigation Bar |

† Mobile exposes **one** generic portal target (`mobile-sidebar-overlay.tsx`), not three distinct mobile zones: Activity Panel / Primary / Secondary side bars all surface through that single overlay.

### Binding principle

**There is exactly one shell construction.** `layoutMode` (Classic/IDE) and the 1024px device split are **inputs** to it, not branches into parallel implementations. New regions/behaviours are added once and parameterized — never forked per mode.

**One construction ≠ identical region set per mode.** The principle constrains the **code** (no parallel forks), not the **UX** (which is deliberately asymmetric). The parameterization is precisely the lever by which **Classic renders fewer regions** — this is **progressive disclosure** at the mode level ([NN/g — Progressive Disclosure](https://www.nngroup.com/articles/progressive-disclosure/)) and the **flexibility-usability tradeoff** ([NN/g](https://www.nngroup.com/articles/flexibility-efficiency-heuristic/)): Classic is the **simple tier**, IDE the **expert tier**. So a `➖` in the Classic column of the matrix is **intended**, not drift:

- **Essential, universal affordances are in both modes** (navigate, see content, act on it, the utility cluster, visibility of system status — Nielsen heuristic #1): Title Bar/nav, Editor Area, Module Action Band, Navigation, account/bell, the offline/sync indicator, and **undo/redo** (Ctrl+Z/Y — the frequently-needed core of the command log, [AgDR-0197](../AgDR-0197-undo-redo-and-history-command-log-capability.md)).
- **Workbench-composition / power-user affordances are IDE-only** (the VS Code apparatus deferred by progressive disclosure): Activity Bar, the multi-panel side bars as movable/splittable surfaces, the bottom Panel dock, the Tab Bar/editor-group split, the full **Status Bar** strip, and the **history browser** (the [AgDR-0197](../AgDR-0197-undo-redo-and-history-command-log-capability.md) History Panel / Timeline view — recent list + multi-step jump). It is **IDE-only**: Classic (the simple tier) gets **undo/redo (Ctrl+Z/Y) only**, not the browser — matching VS Code's Side-Bar Timeline and NN/g progressive disclosure.
- **Carve-out — an essential keeps a home even when its *carrier* is power-user.** The **full** Status Bar is IDE-only, but the **offline/sync + pending-changes indicator** it hosts is essential (heuristic #1) — so the Status Bar gains a **minimal conditional rendering in Classic** that materialises *only* for essential status (offline / pending), per [NN/g — Visibility of System Status](https://www.nngroup.com/articles/visibility-system-status/) (*surface the exceptional state, not a redundant "all-fine" badge*). This **replaces** the earlier `classic-sidebar`-footer stop-gap and closes the gap where Classic lacked the indicator. *Which regions are "essential" vs "power-user" is OLS synthesis; the progressive-disclosure / visibility-of-system-status principles are the sourced part.*

### Scope boundary (explicit)

This AgDR governs **the region skeleton + their canonical names + the parameterization principle ONLY**. It does **not** decide: action/button distribution inside the Module Action Band (→ **AgDR-LOCAL-0025**, actions), nor side-bar positions/movability/split/persistence (→ **AgDR-LOCAL-0026**, panels). Those reference this vocabulary.

## Consequences

- Components are renamed to the canonical vocabulary — `ToolbarRow` → `ModuleActionBand` is **done** (`module-action-band.tsx`); `ClassicPanelSidebar` → a `SideBar` rendering remains a follow-up refactor. The vocabulary is the source of truth, code conforms to it.
- `docs/architecture/shell.md` (Explanation, C4 + Mermaid per [AgDR-0147](../AgDR-0147-architecture-documentation-c4-vocabulary-informal-mermaid-and-agdrs.md)) and `docs/architecture/glossary.md` are updated to carry the canonical region table + the region × state matrix, **in the same commit** as any rename (per `docs/AGENTS.md` sync rule + [AgDR-0144](../AgDR-0144-diataxis-as-documentation-structure-framework.md) Diátaxis Explanation).
- AgDR-LOCAL-0025 (actions) and -0026 (panels) can now reference stable region names.
- Cross-refs: [AgDR-LOCAL-0004](AgDR-LOCAL-0004-module-registry-extension-architecture.md), [AgDR-LOCAL-0005](AgDR-LOCAL-0005-mode-duality-classic-ide-shell-workspace.md), [AgDR-LOCAL-0022](AgDR-LOCAL-0022-responsive-shell-adaptive-chrome-action-placement.md).
- **Honesty note:** the region taxonomy + names are adopted from the VS Code workbench vocabulary (sourced); the OLS additions — the `Module Action Band` region and the explicit `(mode × device)` parameterization framing — are synthesis, not a cited standard.

## Baseline & Deviations

**Baseline:** [VS Code — User Interface (workbench parts)](https://code.visualstudio.com/docs/getstarted/userinterface) — **Accessed:** 2026-05-31
**Archived:** https://web.archive.org/web/20260101000000/https://code.visualstudio.com/docs/getstarted/userinterface
**SourceTier:** vendor-docs
**Alignment:** Partial

**Verified aspects:**

- VS Code defines exactly these workbench parts: **Title Bar, Activity Bar, Primary Side Bar, Secondary Side Bar, Panel, Editor, Status Bar** — adopted verbatim as OLS region names (per [VS Code UI](https://code.visualstudio.com/docs/getstarted/userinterface) + [UX overview](https://code.visualstudio.com/api/ux-guidelines/overview)).
- The Secondary Side Bar sits opposite the Primary Side Bar; views are movable between side bars and the panel (per [Custom Layout](https://code.visualstudio.com/docs/configure/custom-layout)) — matches OLS's drag-to-relocate side bars.
- Editor groups support side-by-side splits — matches OLS's editor-group split view.

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
| --- | --- | --- | --- |
| Per-module action band | VS Code has no per-collection action band region | OLS adds a **Module Action Band** region | OLS modules are data collections, not text editors; their per-collection identity + view toggle + actions need a dedicated band (detailed in AgDR-LOCAL-0025). |
| Mobile + Classic renderings | VS Code is desktop-IDE-only | OLS adds a **Navigation Bar (mobile)** and a **Classic** rendering | OLS targets novice + mobile users (AgDR-LOCAL-0005 / -0022). |

## Artifacts

- [VS Code — User Interface (workbench parts)](https://code.visualstudio.com/docs/getstarted/userinterface)
- [VS Code — UX Guidelines overview (surfaces)](https://code.visualstudio.com/api/ux-guidelines/overview)
- [VS Code — Custom Layout (moving views, side bars, panel)](https://code.visualstudio.com/docs/configure/custom-layout)
- [JetBrains IntelliJ — Arrange tool windows](https://www.jetbrains.com/help/idea/manipulating-the-tool-windows.html)
- [Diátaxis documentation framework](https://diataxis.fr/)
