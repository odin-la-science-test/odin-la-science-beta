---
id: AgDR-0229
timestamp: 2026-06-08T18:20:00Z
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
    checklist: fragments/checklists/surface-selection-by-concern-nature.md
---

# Surface-SELECTION by concern-nature — declare a UI concern's nature, the shell derives its surface (modal-vs-non-modal) and its window-size-class degradation; the sibling axis to AgDR-0224's surface-PLACEMENT

> In the context of a shell surface hosting UI concerns, facing ad-hoc inline placement, I decided a declarative surface-selection axis — declare a concern's nature, the shell derives its surface by the modal-vs-non-modal discriminant and its window-size-class degradation — accepting per-concern classification.

## Context

- A module-registry shell (the IDE-extension-point pattern) already decides **where a whole surface goes** by its KIND (AgDR-0224: product → primary nav, system-shell → utility area, etc.). But **within** a surface, many distinct UI concerns must each be routed to a shell region: an **inspector** of the selected item, a **focused task** the user initiates, a **persistent session** that must survive navigation, a **multi-selection** action set, a **universal command** directory, a **wide supplementary** view dived-into then dismissed. Which region hosts each concern is a **different axis** from which region hosts the module.
- When that axis is not governed, concerns are **hand-placed inline** — a fixed-width `div`, a bespoke `position:fixed` overlay, a one-off portal. Inline placement does not adapt across window-size classes (it cannot become a sheet on a phone), it duplicates affordances, and it drifts module-by-module. This is the surface-level analogue of the mis-placement AgDR-0224 fixes at the module level.
- The discriminant is industry-canonical, not bespoke. Present a concern **modally only when it helps people focus or make choices** ([Apple HIG — Modality](https://developer.apple.com/design/human-interface-guidelines/modality); [NN/g — Modal & Nonmodal](https://www.nngroup.com/articles/modal-nonmodal-dialog/)); an **inspector** "displays the details of the currently selected item" and belongs beside the content, not in a sheet ([HIG — Panels](https://developer.apple.com/design/human-interface-guidelines/panels)); persistent side panes are for regular, not compact, environments and **degrade to sheets** in compact ([HIG — Split views](https://developer.apple.com/design/human-interface-guidelines/split-views); [Material 3 — side→bottom sheet](https://m3.material.io/components/side-sheets/overview); [Android — window size classes](https://developer.android.com/develop/ui/compose/layouts/adaptive/use-window-size-classes)).

## Options Considered

| Option | Pros | Cons |
| ------ | ---- | ---- |
| **A — A first-class surface-SELECTION axis: declare concern-nature → the shell derives surface-class + window-size-class degradation, by the modal-vs-non-modal discriminant (chosen)** | Names the missing axis as a declarative contract (the same declare→derive shape as the registry and AgDR-0224); one sourced rule for every concern incl. modal/sheet/global-overlay; lets audits **derive** conformance; composes with KIND-placement (0224) and content-shape | One contract field + per-concern classification discipline (a developer must answer "what nature is this concern?") |
| B — Leave it to each consumer/module ad-hoc | Nothing to add | The status quo drift — inline fixed-width inspectors, bespoke overlays, no responsive degradation, duplicated affordances |
| C — Fold into AgDR-0224 (the KIND/placement axis) | Reuses an existing shell record | Conflation: 0224 keys on what a surface **is** (deletion test) and places **whole modules**; this keys on a concern's **modal nature** and routes **one concern within** a surface — 0224 itself declares KIND orthogonal to layout, and never raises a modal discriminant |
| D — Fold into the open view catalogue (AgDR-0207) | Reuses the view record | 0207 is the **content-renderer** axis (table/cards/feed/… *within one content area*); it never decides sidebar-vs-overlay-vs-panel. Surface ≠ renderer |

## Decision

Chosen: **Option A — a declarative surface-selection axis**, because the region a UI concern belongs in is a real, source-grounded decision the shell must represent as a contract (not leave to inline craft), and because every alternative either preserves the ad-hoc drift (B), conflates an orthogonal axis (C — placement-by-KIND), or conflates the content-renderer axis (D). The module **declares a concern's nature**; the shell **derives** its surface and the responsive degradation — exactly as the registry derives placement from a declared manifest. The discriminant is **modal vs non-modal**: present modally only to focus/choose; otherwise run alongside to support.

### 1. Concern-nature → surface class

Surface **classes** are abstract; the consuming project names the concrete regions (§ Scope boundary). The closed map:

| Concern nature | Surface class | Sourced because |
| --- | --- | --- |
| **persistent support of content** (nav / filters that stay visible *while* working) | **leading persistent side region** | non-modal continuous support ([HIG — Sidebars](https://developer.apple.com/design/human-interface-guidelines/sidebars)) |
| **support following the selection** (inspector: detail/edit of the *selected* item, shown beside it) | **trailing persistent side region** | "an inspector displays the details of the currently selected item, automatically updating" ([HIG — Panels](https://developer.apple.com/design/human-interface-guidelines/panels)) |
| **wide supplementary support** dived-into then dismissed (output / diff / comparison / overview) | **bottom region** | "views that benefit from more horizontal space… often minimised" ([VS Code — UX](https://code.visualstudio.com/api/ux-guidelines/overview)) |
| **focused, transient, self-contained task** (user-initiated; finish/ack before returning) | **modal / sheet** | "a scoped task closely related to the current context" ([HIG — Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets)); modal only to focus/choose ([NN/g](https://www.nngroup.com/articles/modal-nonmodal-dialog/)) |
| **universal command** (keyboard-first directory of every command) | **command surface** | one redundant access path, never a content home ([VS Code — UX](https://code.visualstudio.com/api/ux-guidelines/overview)) |
| **persistent session that must survive navigation** (an active call) | **global overlay** (≥2 redundant indicators + obvious exit) | a deliberate mode ([NN/g — Modes](https://www.nngroup.com/articles/modes/)) |
| **on multi-selection** (actions scoped to the current selection) | **contextual selection bar** | a selection mode ([NN/g — Modes](https://www.nngroup.com/articles/modes/)) |

**The discriminant, operationally:** *blocks-to-focus* (modal — a self-contained task needing no reference to the underlying content) vs *runs-alongside-to-support* (non-modal — the user must keep seeing/using the content). A focused overlay must be **user-initiated**, never pushed mid-flow ([NN/g — Popups](https://www.nngroup.com/articles/popups/)).

### 2. The same surface degrades by window-size class — never to a different concept

Breakpoints per [Android window size classes](https://developer.android.com/develop/ui/compose/layouts/adaptive/use-window-size-classes): **compact**, **medium**, **expanded**. A concern's surface keeps its identity across sizes; only its *presentation* degrades:

| Surface class | expanded | medium | compact |
| --- | --- | --- | --- |
| leading persistent side region (nav) | drawer/rail | rail | **bottom navigation** (nav relocates leading→bottom) |
| trailing persistent side region (inspector) | persistent pane | pane (one at a time) | **resizable sheet** ([HIG — Split views](https://developer.apple.com/design/human-interface-guidelines/split-views)) |
| bottom region | persistent dock | reducible dock | **modal bottom sheet** ([Material 3](https://m3.material.io/components/bottom-sheets/overview)) |
| modal / sheet | centred sheet/dialog | sheet/dialog | full-screen / bottom sheet, detents + swipe-to-dismiss; **one at a time** ([HIG — Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets)) |
| command surface | overlay | overlay | full-screen search sheet |
| global overlay | pinned, ≥2 indicators | idem | idem — indicators **mandatory** (higher mode-slip risk) |

A persistent side region must **never** silently become a *different* concept (e.g. an inspector turning into a modal that blocks the content) — it degrades to a non-blocking sheet of the same concern.

### 3. Default-with-override

The rule selects the concern's **default** home, not a weld. A surface MAY be relocatable by the user (the VS Code model). In compact, relocation collapses, so the default carries the weight — choose it correctly.

## Consequences

- The surface/concern manifest gains a declared **concern-nature**; the shell derives the surface class and the per-window-size presentation. Hand-placed inline surfaces (fixed-width inspectors, bespoke overlays) are **drift** to migrate onto the declared nature → derived surface.
- An audit/fitness can flag conformance mechanically: a **focused task rendered as a persistent pane**, a **support concern jammed in a modal**, an **inspector hand-placed inline** instead of the trailing side region, a **persistent session without ≥2 indicators**.
- This axis composes with — and does not subsume — **AgDR-0224** (surface-PLACEMENT by KIND), the content-renderer/view catalogue (**AgDR-0207**), and any command-palette decision. Each references this rule's vocabulary; this rule references theirs.
- **Downstream / consumer concern:** the concrete **surface names** (which named region realises the "trailing persistent side region"), the binding to the consumer's shell vocabulary, and the exact mode/breakpoint matrix are the consuming project's own decision (e.g. OLS records them in `AgDR-LOCAL-0035`, mapping these classes to its Primary/Secondary Side Bar, bottom Panel, Modal/Sheet, Command Palette, Global Overlay, selection bar across its Mobile/Classic/IDE modes). This paved-road AgDR defines only the concern-nature → surface-class rule + the degradation principle.

## Baseline & Deviations

**Baseline:** [Apple HIG — Modality](https://developer.apple.com/design/human-interface-guidelines/modality) — **Accessed:** 2026-06-08
**Archived:** https://web.archive.org/web/20260602025651/https://developer.apple.com/design/human-interface-guidelines/modality
**SourceTier:** vendor-docs
**Alignment:** Partial

**Verified aspects:**

1. Modal presentation "prevents interaction with the parent view" and should be used "only when it helps people focus or make choices" → focused-task ⇒ modal, continuous-support ⇒ non-modal ([Apple HIG — Modality](https://developer.apple.com/design/human-interface-guidelines/modality); [NN/g — Modal & Nonmodal](https://www.nngroup.com/articles/modal-nonmodal-dialog/)).
2. An **inspector** "displays the details of the currently selected item, automatically updating" and belongs beside the content, not in a sheet ([HIG — Panels](https://developer.apple.com/design/human-interface-guidelines/panels)).
3. Persistent panes are for regular, not compact, environments; in compact they degrade to sheets ([HIG — Split views](https://developer.apple.com/design/human-interface-guidelines/split-views)); side-sheet → bottom-sheet on mobile ([Material 3 — side sheets](https://m3.material.io/components/side-sheets/overview)).
4. Window-size-class breakpoints (compact / medium / expanded) and nav relocating to the bottom in compact ([Android — window size classes](https://developer.android.com/develop/ui/compose/layouts/adaptive/use-window-size-classes)).
5. A persistent **mode** (active session) and a **selection** mode need ≥2 redundant active-state indicators + an obvious exit ([NN/g — Modes](https://www.nngroup.com/articles/modes/)).

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Surface set | Each vendor documents surfaces in isolation | One **closed concern→surface-class rule** + a declarative derivation | A generic module shell needs auto-distribution across many modules and ≥3 window-size classes; a closed rule lets audits derive conformance (the same model AgDR-0224 uses for placement) |
| Derivation | Vendors describe patterns, not a declare→derive contract | The module **declares the concern's nature**; the shell **derives** the surface × window-size class | Matches the registry "declare-once, shell-derives" contract, ending hand-placed inline surfaces |

## Artifacts

- This AgDR
- [Apple HIG — Modality](https://developer.apple.com/design/human-interface-guidelines/modality) · [Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets) · [Split views](https://developer.apple.com/design/human-interface-guidelines/split-views) · [Panels (inspector)](https://developer.apple.com/design/human-interface-guidelines/panels) · [Sidebars](https://developer.apple.com/design/human-interface-guidelines/sidebars) — vendor-docs SourceTier
- [Nielsen Norman Group — Modal & Nonmodal Dialogs](https://www.nngroup.com/articles/modal-nonmodal-dialog/) · [Modes](https://www.nngroup.com/articles/modes/) · [Popups](https://www.nngroup.com/articles/popups/) — independent-press SourceTier
- [Material Design 3 — Side sheets](https://m3.material.io/components/side-sheets/overview) · [Bottom sheets](https://m3.material.io/components/bottom-sheets/overview) — vendor-docs SourceTier
- [Android — Window size classes](https://developer.android.com/develop/ui/compose/layouts/adaptive/use-window-size-classes) · [VS Code — UX Guidelines](https://code.visualstudio.com/api/ux-guidelines/overview) — vendor-docs SourceTier
- Related (cross-reference, not duplicated): **AgDR-0224** (surface-PLACEMENT by module-KIND — the sibling axis), **AgDR-0207** (open view catalogue — the content-renderer axis), **AgDR-0201** (command palette — one surface, not a selector). Consumer-LOCAL downstream records the concrete surface mapping (e.g. OLS: AgDR-LOCAL-0035 surface-selection mapping, -0024 shell regions, -0025 action distribution, -0026 panel placement).
