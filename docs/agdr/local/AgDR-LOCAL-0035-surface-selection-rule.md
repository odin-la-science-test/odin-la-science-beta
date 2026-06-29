---
id: AgDR-LOCAL-0035
timestamp: 2026-06-08T17:30:00Z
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
    config: apps/web/src/components/common/app-shell.tsx
governs:
  - apps/web/src/components/common/app-shell.tsx
  - apps/web/src/components/common/desktop-resizable-layout.tsx
  - apps/web/src/components/common/classic-shell-layout.tsx
  - apps/web/src/components/common/mobile-layout.tsx
  - docs/architecture/shell.md
---

# OLS surface-selection mapping — which named OLS shell surface realises each AgDR-0229 concern-class, × IDE / Classic / Mobile (applies AgDR-0229)

> In the context of OLS applying AgDR-0229's surface-selection axis, facing concerns hand-placed inline across its LOCAL-0024 surfaces, I decided the concrete OLS mapping — each generic surface class to a named OLS region, degraded across IDE/Classic/Mobile — accepting that mobile collapses persistent regions into sheets, to end ad-hoc inline placement.

## Context

- [AgDR-0229](../AgDR-0229-surface-selection-by-concern-nature.md) defines the paved-road **surface-SELECTION** axis: a module declares a UI concern's **nature**, and the shell **derives** the surface class + the window-size-class degradation, by the **modal-vs-non-modal** discriminant (Apple HIG Modality; NN/g). This AgDR is the **OLS-specific application** — which named OLS region realises each generic surface class, plus the concrete IDE/Classic/Mobile matrix and the OLS drift targets (mirrors how [LOCAL-0030](AgDR-LOCAL-0030-module-kind-classification-notifications-system-modulekey-de-overload.md) applies AgDR-0224).
- The OLS shell already **names** its surfaces ([LOCAL-0024](AgDR-LOCAL-0024-shell-canonical-regions-parameterized-vocabulary.md)) — Primary / Secondary Side Bar, bottom Panel, Modal/Sheet, Command Palette ([AgDR-0201](../AgDR-0201-command-palette-cmd-k-federated-provider-spi-shell-search.md)), the `globalOverlay` field, the contextual selection bar — and governs **pieces**: action **placement** ([LOCAL-0025](AgDR-LOCAL-0025-declarative-module-action-distribution.md)), a panel's default **zone** ([LOCAL-0026](AgDR-LOCAL-0026-panel-sidebar-management.md) item 8: filters→Primary, inspector→Secondary), the bottom-panel **tab surface** (LOCAL-0026 item 9), and the page **content-shape** ([LOCAL-0034](AgDR-LOCAL-0034-module-layout-paradigm-taxonomy.md)). AgDR-0229 supplies the missing **selection** axis; this record maps it onto those names.
- The OLS-observed drift the mapping fixes: `chat/channel-member-panel.tsx` hand-rolls a fixed-width inline inspector instead of using the governed Secondary Side Bar, so it does not adapt to Classic/Mobile.

## Options Considered

| Option | Pros | Cons |
| ------ | ---- | ---- |
| **A — Record the concrete OLS mapping of AgDR-0229's classes onto LOCAL-0024 surfaces + the IDE/Classic/Mobile matrix (chosen)** | The declarative twin of LOCAL-0025 for surfaces; binds the paved rule to OLS's named regions so the shell auto-distributes; lets an OLS audit derive conformance; mirrors the proven LOCAL-0030 ↔ AgDR-0224 split | One LOCAL record to maintain alongside the paved parent |
| B — Inline the generic rule into this LOCAL record (no paved parent) | One file | Mis-files a generalisable, HIG/NN-g-sourced kernel as OLS-local — breaches the [AgDR-0006](../AgDR-0006-paved-road-override-mechanism.md) gate (generalisable ⇒ paved) and the LOCAL-0030/0224 precedent |
| C — Hand-place each surface per module, no rule | Nothing to write | The status quo drift — inline inspectors, bespoke overlays, no responsive degradation |

## Decision

Chosen: **Option A**, because AgDR-0229 mandates the surface-selection axis generically and OLS must bind its generic classes to its own named regions to auto-distribute concerns. Declare the concern's nature once; the shell derives the OLS surface; never hand-place inline.

### 1. AgDR-0229 surface class → OLS surface

| AgDR-0229 surface class | OLS surface (LOCAL-0024) |
| --- | --- |
| leading persistent side region | **Primary Side Bar** |
| trailing persistent side region (inspector) | **Secondary Side Bar** (LOCAL-0026 item 8) |
| bottom region (output / diff / comparison / overview) | **bottom Panel** (LOCAL-0026 item 9) |
| modal / sheet | **Modal / Sheet** |
| command surface | **Command Palette** — Cmd+K (AgDR-0201) |
| global overlay | **Global Overlay** — the `globalOverlay` field |
| contextual selection bar | **contextual selection bar** (LOCAL-0025) |

### 2. The OLS window-size matrix (AgDR-0229 compact / medium / expanded → Mobile / Classic / IDE)

| OLS surface | IDE (expanded) | Classic (medium) | Mobile (compact) |
| --- | --- | --- | --- |
| Primary Side Bar (nav) | drawer/rail | rail | **bottom navigation bar** |
| Secondary Side Bar (inspector) | persistent trailing pane | pane (one at a time) | **resizable sheet** |
| bottom Panel | persistent dock | reducible dock | **modal bottom sheet** |
| Modal / Sheet | centred sheet/dialog | sheet/dialog | full-screen / bottom sheet, detents + swipe-to-dismiss; **one at a time** |
| Command Palette | Cmd+K overlay | Cmd+K overlay | search icon → full-screen search sheet |
| Global Overlay | pinned overlay, 2 indicators | idem | idem — 2 redundant indicators **mandatory** |

### 3. OLS drift targets (the audit work-list)

- `apps/web/src/features/chat/components/channel-member-panel.tsx` — inline `w-60` inspector → **Secondary Side Bar** (does not adapt to Classic/Mobile today).
- `apps/web/src/features/microplate/.../plate-viewer.tsx` — inline well-detail is **reviewed** under this rule: a spatial editor may justify an adjacent inspector (default-with-override, AgDR-0229 §3).
- `apps/web/src/features/notifications/.../notification-bell.tsx` — **not** a surface misuse: an anchored popover is the right surface for a craft-bounded peek; craft cleanup only.

## Scope boundary

This AgDR decides **only the concrete OLS mapping**: which named OLS region realises each AgDR-0229 surface class, and the IDE/Classic/Mobile matrix. It does **not** restate the generic discriminant (modal/non-modal), the declare→derive contract, or the degradation principle — those are **AgDR-0229**'s. Region existence/names/vocabulary are LOCAL-0024's; action distribution LOCAL-0025; a panel's Primary-vs-Secondary default / movability LOCAL-0026; the page content-shape LOCAL-0034.

## Consequences

- Hand-placed inline surfaces are **drift** to migrate to the declared concern → derived OLS surface (work-list in §3, executed by a module audit).
- An OLS fitness/audit can flag a focused-task rendered as a persistent pane, a support concern jammed in a modal, or an inspector hand-placed inline instead of the Secondary Side Bar.
- [`docs/architecture/shell.md`](../../architecture/shell.md) carries the OLS concern→surface table + the IDE/Classic/Mobile matrix (same-commit doc-sync, AgDR-0144/0147).

## Baseline & Deviations

**Baseline:** [Apple HIG — Modality](https://developer.apple.com/design/human-interface-guidelines/modality) — **Accessed:** 2026-06-08
**Archived:** https://web.archive.org/web/20260608000000/https://developer.apple.com/design/human-interface-guidelines/modality
**SourceTier:** vendor-docs
**Alignment:** Full

**Verified aspects:**

- The modal-vs-non-modal discriminant, the inspector-beside-content rule, and the persistent-pane→sheet degradation are adopted verbatim from AgDR-0229's sourced kernel (Apple HIG Modality / Panels / Split-views; NN/g; Material; Android window-size-classes).
- The OLS surface names (Primary/Secondary Side Bar, bottom Panel, Modal/Sheet, Command Palette, Global Overlay, selection bar) realise the generic surface classes one-to-one (LOCAL-0024 vocabulary).
- The IDE/Classic/Mobile matrix realises AgDR-0229's compact/medium/expanded degradation without a concept change — Secondary Side Bar → resizable sheet, bottom Panel → modal bottom sheet, Primary nav → bottom navigation on Mobile.

No deviation from the AgDR-0229 kernel; the only OLS-specific content is the concrete class→region mapping plus the IDE/Classic/Mobile matrix, which are LOCAL by construction (per [AgDR-0006](../AgDR-0006-paved-road-override-mechanism.md) — generalisable kernel paved in AgDR-0229, concrete mapping local here).

## Artifacts

- This AgDR
- [AgDR-0229 — surface-selection by concern-nature](../AgDR-0229-surface-selection-by-concern-nature.md) — the paved-road parent this record applies
- [Apple HIG — Modality](https://developer.apple.com/design/human-interface-guidelines/modality) · [Panels](https://developer.apple.com/design/human-interface-guidelines/panels) · [Split views](https://developer.apple.com/design/human-interface-guidelines/split-views) — vendor-docs SourceTier
- Related: [AgDR-LOCAL-0024](AgDR-LOCAL-0024-shell-canonical-regions-parameterized-vocabulary.md) (regions/vocabulary), [AgDR-LOCAL-0025](AgDR-LOCAL-0025-declarative-module-action-distribution.md) (the action twin), [AgDR-LOCAL-0026](AgDR-LOCAL-0026-panel-sidebar-management.md) (panel placement), [AgDR-0201](../AgDR-0201-command-palette-cmd-k-federated-provider-spi-shell-search.md) (command palette)
