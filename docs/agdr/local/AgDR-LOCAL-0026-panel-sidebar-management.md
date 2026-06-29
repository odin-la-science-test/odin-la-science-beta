---
id: AgDR-LOCAL-0026
timestamp: 2026-05-31T03:00:00Z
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
user_validated_date: 2026-06-01
user_validated_by: Gabriel Mille
operational_surface: false
verifications:
  - subject: code
    mechanism: hash-pin
    invocation: automated
    config: apps/web/src/stores/sidebar-mode-store.ts
governs:
  - apps/web/src/stores/sidebar-mode-store.ts
  - apps/web/src/stores/panel-registry/panel-registry-store.ts
  - apps/web/src/stores/editor-groups-store.ts
  - apps/web/src/components/common/desktop-resizable-layout.tsx
  - apps/web/src/components/common/sidebar/sidebar-edge-drop-zones.tsx
  - apps/web/src/components/common/menu/view-menu-content.tsx
  - apps/web/src/components/common/mobile-sidebar-overlay.tsx
  - apps/web/src/components/common/bottom-panel-overlay.tsx
  - apps/web/src/components/common/app-panel-bridge.tsx
  - apps/web/src/components/common/classic-panel-sidebar.tsx
  - apps/web/src/stores/bottom-panel-store.ts
  - apps/web/src/components/common/menu/module-menu-content.tsx
  - apps/web/src/components/modules/layout/module-header.tsx
---

# Panel & side-bar management — zones, movability, split, and per-user persistence

> In the context of the shell regions (LOCAL-0024), I decided to govern how panels occupy zones (Activity Panel / Primary / Secondary side bars / Panel) — which content defaults to each, user-movability (drag-to-edge + View menu), a two-module split, and per-user persistence — adopting the VS Code + Apple HIG model, accepting that mobile is overlay-only with positions fixed.

## Context

- [AgDR-LOCAL-0024](AgDR-LOCAL-0024-shell-canonical-regions-parameterized-vocabulary.md) named the regions; this AgDR governs their **placement behaviour** (the layer C explicitly defers to it).
- Verified in code (rich, under-governed): a `panel-registry` with zones `activity-panel | primary | secondary` (`stores/panel-registry/`); a `sidebar-mode-store` with per-zone **mode** (`dock | overlay | pinned`) and **side** (`primarySide` / `secondarySide`, both **default `'right'`**, `sidebar-mode-store.ts:43-44`); **drag-to-edge** relocation (`sidebar-edge-drop-zones.tsx`) + View-menu controls (`view-menu-content.tsx`); a **two-module split** (`editor-groups-store.ts`, "Diviser à droite / en bas"); **per-user persistence** across 6 localStorage stores; mobile **overlays** (`mobile-sidebar-overlay.tsx` full-screen + `bottom-panel-overlay.tsx` slide-up).
- The model mirrors VS Code's workbench (movable side bars, secondary side bar opposite, panel left/right, reset) and JetBrains tool-window dock modes + split editor (see Baseline & Artifacts).

## Options Considered

| Option | Pros | Cons |
| ------ | ---- | ---- |
| **Ratify the VS-Code-style movable-zone model + conventional defaults (chosen)** | Matches what's built; familiar; powerful for advanced (IDE) users; degrades cleanly to overlays on mobile | A default-position change if we align to convention |
| Fixed, non-movable layout | Simplest | Throws away a working power-feature; regresses the IDE experience |
| Free-form floating panels | Max flexibility | Over-complex; not built; high UX/again-state cost |

## Decision

Chosen: **ratify the movable-zone model**, because it matches what is already built and the sourced VS Code / JetBrains workbench convention rather than discarding a working power-feature, with these governed rules:

1. **Zones** (desktop): `Activity Panel` (opened by the Activity Bar), `Primary Side Bar`, `Secondary Side Bar`, bottom `Panel` — names per LOCAL-0024.
2. **Modes** per side zone: `dock` (default) · `overlay` · `pinned`.
3. **Movability**: user relocates a zone left↔right by drag-to-edge **or** the View menu; views/panels move between zones (VS Code parity).
4. **Default positions** (PO-confirmed, following the source convention): **Primary Side Bar left, Secondary Side Bar right**; Activity Bar far-left + Activity Panel left; bottom Panel at the bottom (VS Code convention — more learnable). This **changes** the current code default (both `right`); users can still relocate them (item 3).
5. **Split view**: open **2 modules** side-by-side (`split right`) or stacked (`split down`) via editor groups; one focused group.
6. **Persistence**: layout (modes, sides, visibility, split, sizes) persists **per-user** in localStorage; **per-module** context is snapshotted separately. No server-side/per-role layout.
7. **Mobile**: positions are **not** user-movable; side-zone content shows as a **full-screen/drawer overlay**, the bottom Panel **slides from the bottom**; the split is disabled (single group).
8. **Default zone assignment** (panel → zone derivation, the panels-twin of LOCAL-0025's action derivation). A panel's *default* home zone is derived from its kind, following the leading/trailing convention (Apple HIG + VS Code, see Baseline):
   - **Primary Side Bar** (leading / left) ← **navigation, search, filters, module sections/tools** — i.e. anything that *shapes or selects within* the list (Apple: "a sidebar appears on the leading side… lets people navigate between sections"; VS Code: Explorer / Search / Source Control live in the Primary Side Bar).
   - **Secondary Side Bar** (trailing / right) ← the **contextual detail / inspector of the selected item** (Apple: inspector panels and their trigger buttons sit on the trailing side; VS Code: the Secondary Side Bar holds a complementary view alongside the navigation).

   This governs only the **default** — the user can still relocate any panel (item 3). The current code already complies (`app-panel-bridge.tsx` routes the module filters panel → `primary`; `classic-panel-sidebar.tsx` keeps detail panels in `secondary`), so no code change follows; this AgDR ratifies and governs that routing. LOCAL-0024's vocabulary examples are corrected to match (they had the two reversed).

9. **Bottom-panel tab surface model** (the panels-twin of LOCAL-0025's action derivation). The bottom **Panel** hosts tabs (`DynamicBottomTab`) from three **origins** — `shell-common` (provided by the shell, e.g. the Output/activity log) · `module` (a module's informational panel, e.g. a Gram/fungus overview) · `contextual` (driven by a selection action, e.g. comparison) — and each tab carries an **availability** descriptor `context: 'always'` (default) | `'selection'`. The surface is **derived**, not hand-placed:
   - A **`context: 'selection'` (contextual) tab is never listed as a standalone opener** in the module overflow (⋯ classic / ⋮ mobile). It is opened by its driving action and closes when the selection clears, so it can never be opened empty.
   - **`module` + `always` tabs** (overviews) surface in the IDE bottom bar and — because classic/mobile have no bottom bar — in the module overflow (⋯/⋮), identically across both chrome-less modes (LOCAL-0005 parity).
   - **`shell-common` tabs** (Output) are reached through the shell **View menu / Cmd+K** ("Panel" toggle), consistently in every mode — not the per-module overflow.

   **Registration channel.** A module's *static* informational tabs are declared on `ModuleDefinition.bottomPanelTabs` (declarative, auto-registered — the LOCAL-0004 default). The imperative `useBottomPanelStore.registerTab` is reserved for **runtime/contextual** tabs whose `moduleKey`/lifecycle is not statically known at definition time (e.g. the selection-driven comparison tab). Declarative is the default; imperative is the documented exception, not a parallel path.

### Scope boundary

Placement behaviour only. Region existence/names = LOCAL-0024; action contents of the bands = LOCAL-0025.

## Consequences

- Default side positions change to the convention (**Primary left / Secondary right**): update `sidebar-mode-store.ts:43-44` defaults + a one-time migration of existing users' persisted state.
- `dock/overlay/pinned`, drag-to-edge, View-menu controls, split, and per-user persistence are documented as the governed behaviour.
- The **default panel→zone assignment rule** (item 8) is now governed: filters/navigation → Primary, detail/inspector → Secondary. No code change (the code already routes this way); **LOCAL-0024's vocabulary table is corrected** in the same change (its `(e.g. detail)` / `(e.g. filters)` examples were reversed vs the rule and the code).
- The **bottom-panel tab surface model** (item 9) is now governed: `DynamicBottomTab` gains a `context` descriptor; `context: 'selection'` tabs are excluded from the overflow menus (`module-menu-content.tsx` classic, `module-header.tsx` mobile) so the contextual comparison tab is opened only by its selection action and never empty; `bottomPanelTabs` (declarative) is the default registration channel and `registerTab` (imperative) the runtime/contextual exception. The Panel **region** is unchanged (LOCAL-0024); this governs only the *tab* surfacing within it.
- `docs/architecture/shell.md` updated alongside (same commit; AgDR-0147/0144).
- **Honesty note:** the zone/movability/split/persistence model is adopted from VS Code + JetBrains, and the default zone-assignment rule (item 8) from Apple HIG + VS Code (all sourced); the OLS specifics (3 side zones incl. Activity Panel; the chosen defaults; mobile overlay rules) are synthesis.

## Baseline & Deviations

**Baseline:** [VS Code — Custom Layout](https://code.visualstudio.com/docs/configure/custom-layout) — **Accessed:** 2026-05-31
**Archived:** https://web.archive.org/web/20260101000000/https://code.visualstudio.com/docs/configure/custom-layout
**SourceTier:** vendor-docs
**Alignment:** Partial

**Verified aspects:**

- Primary Side Bar can be moved left/right; Secondary Side Bar sits opposite; Panel can move left/right/bottom; views are draggable between side bars and the panel; layouts reset to defaults — [VS Code Custom Layout](https://code.visualstudio.com/docs/configure/custom-layout).
- Tool-window dock modes (Dock Pinned/Unpinned, Undock, Float, Window) and split-editor (Split Right / Split Down, Open in Right Split) — [JetBrains — Arrange tool windows](https://www.jetbrains.com/help/idea/manipulating-the-tool-windows.html) + [Editor basics](https://www.jetbrains.com/help/idea/using-code-editor.html).
- **Default zone assignment** (item 8): the leading-side sidebar is for **navigation** between sections and the trailing-side panel is the **inspector** of the selected item — [Apple HIG — Sidebars](https://developer.apple.com/design/human-interface-guidelines/sidebars) ("a sidebar appears on the leading side… lets people navigate between sections") + [Apple HIG — Toolbars](https://developer.apple.com/design/human-interface-guidelines/toolbars) (inspector buttons reveal panels on the trailing side). VS Code: the **Primary Side Bar** holds navigation views (Explorer / Search / Source Control), the **Secondary Side Bar** a complementary view — [VS Code Custom Layout](https://code.visualstudio.com/docs/configure/custom-layout).

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
| --- | --- | --- | --- |
| Number of side zones | VS Code has 2 side bars (Primary + Secondary) | OLS keeps **3** (Activity Panel + Primary + Secondary) | OLS keeps the Activity Panel distinct from the side bars (PO-confirmed; matches `panel-registry` zones). |
| Mobile movability | Desktop docks are user-movable | Mobile = overlay-only, positions fixed | Small screens can't host movable docks; aligns with the mobile-first baseline (AgDR-0212 / LOCAL-0022). |

## Artifacts

- [VS Code — Custom Layout (side bars, panel, move views, reset)](https://code.visualstudio.com/docs/configure/custom-layout)
- [VS Code — User Interface (workbench parts)](https://code.visualstudio.com/docs/getstarted/userinterface)
- [Apple HIG — Sidebars (navigation on the leading side)](https://developer.apple.com/design/human-interface-guidelines/sidebars)
- [Apple HIG — Toolbars (inspector panels/buttons on the trailing side)](https://developer.apple.com/design/human-interface-guidelines/toolbars)
- [JetBrains IntelliJ — Arrange tool windows](https://www.jetbrains.com/help/idea/manipulating-the-tool-windows.html)
- [JetBrains IntelliJ — Editor basics (split editor)](https://www.jetbrains.com/help/idea/using-code-editor.html)
