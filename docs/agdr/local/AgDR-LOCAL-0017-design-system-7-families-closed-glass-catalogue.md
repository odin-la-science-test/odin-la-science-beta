---
id: AgDR-LOCAL-0017
timestamp: 2026-05-29T00:00:07Z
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
    config: apps/web/src/index.css
---

# Design system curated catalogue — 10 colour families × 4 brightness modes × 3 intensity levels + closed glass tier set (governance over generic M3 HCT stack)

> In the context of OLS apprentissage-LIMS positioning, facing the design-system curation choice, I decided a 10-families × 4-modes × 3-intensities curated catalogue + closed glass tier set with ESLint forbid-inline-blur enforcement, accepting catalogue maintenance.

## Context

- This AgDR's **scope is narrow**: ONLY the OLS-specific design-token curation + the closed glass-tier governance. **Generic SaaS design-system engineering** (M3 HCT theming stack, `@material/material-color-utilities` library adoption, dark-first paradigm, density-aware-components pattern) is paved-road material — addressed by [AgDR-0035](../AgDR-0035-material-design-3-colors-via-build-time-generator.md) (M3 build-time generator), [AgDR-0036](../AgDR-0036-color-usage-rules-narrow-m3-via-carbon-primer-fluent-polaris-consensus.md) (M3 color usage rules), [AgDR-0037](../AgDR-0037-glass-conventions-overlays-only-not-layout.md) (glass overlays only), [AgDR-0038](../AgDR-0038-theme-modes-light-dark-system-with-amoled-trip-wire.md) (theme modes), [AgDR-0039](../AgDR-0039-density-presets-and-font-size-scaling.md) (density presets) and similar.
- The OLS-specific bits *on top of* the paved-road stack are the **curated catalogues + enforcement rules** — what differs from a generic M3-HCT-adopting consumer:
  - **10 colour families** (Odin / Rose / Jade / Ocean / Amber / Coral / Slate / Berry / Forest / Sand per [`docs/explanation/design-direction.md`](../../explanation/design-direction.md) §Colour system) — OLS-curated selection, not M3 default.
  - **4 brightness modes** (Dark / Dim / Light / Onyx AMOLED) — extended beyond paved-road default 2-mode (light/dark) with **Onyx AMOLED trip-wire** ([AgDR-0038](../AgDR-0038-theme-modes-light-dark-system-with-amoled-trip-wire.md) trip-wire activated).
  - **3 intensity levels** (Vivid / Subtle / Neutral via `data-intensity` on `<html>`) — gradient policy custom to OLS (full M3 → neutral→primary → quasi-monochrome).
  - **Closed glass tier catalogue** (`glass-overlay`, `glass-card`, `glass-popover`, etc.) — forbids inline `bg-token backdrop-blur-*` per [`apps/web/CONVENTIONS.md`](../../../apps/web/CONVENTIONS.md) §"Effets glass". ESLint-enforceable governance.
  - **Munin/Hugin accent duality** (already in [LOCAL-0003](AgDR-LOCAL-0003-dual-platform-product-surface-munin-atlas-hugin-lab.md)) layers on top.
- Implementation in [`apps/web/src/index.css`](../../../apps/web/src/index.css) — generated tokens for each family × mode × intensity (40 [data-theme] token sets + 3 data-intensity overlay levels) via [`@material/material-color-utilities`](https://www.npmjs.com/package/@material/material-color-utilities) HCT algorithm (paved-road [AgDR-0035](../AgDR-0035-material-design-3-colors-via-build-time-generator.md) stack).
- The paved road covers the *mechanism* (M3 HCT, glass overlays, theme modes, density). The OLS-specific *curation* (which 10 families, which 4 modes, which intensity levels, which closed glass tiers) is consumer-side and lives here.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **A — 10 families (Odin / Rose / Jade / Ocean / Amber / Coral / Slate / Berry / Forest / Sand) × 4 modes (Dark / Dim / Light / Onyx) × 3 intensities (Vivid / Subtle / Neutral) + closed glass tier catalogue with ESLint forbid-inline (chosen — current implementation, formalised)** | Curated family selection matches the OLS marketing positioning (Odin = neutral default, Rose/Jade/Ocean/Amber/Coral/Slate = personalisation across scientific/academic palettes); Onyx-AMOLED mode is a real differentiator for lab-screen battery life on OLED devices; 3-intensity gradient lets the user dial saturation (Vivid for marketing/landing, Subtle for daily work, Neutral for focused reading); closed glass catalogue prevents glass-mess (the typical UI failure mode of glassmorphism); ESLint enforcement makes the closed catalogue mechanical not aspirational | 10 families × 4 modes = 40 [data-theme] token sets + 3 data-intensity overlay levels to maintain in `index.css`; new family addition is a full token-set generation pass; ESLint rule needs maintenance |
| B — Single colour family (Odin only) | Simplest maintenance | Loses the marketing personalisation hook; users can't pick their lab's identity colour |
| C — Open glass (let devs use `backdrop-blur-*` inline) | Maximum dev freedom | Glass-mess as the codebase grows (every component invents its own blur); [AgDR-0037](../AgDR-0037-glass-conventions-overlays-only-not-layout.md) cites the typical failure mode |
| D — Use shadcn/Tailwind defaults (no M3 HCT generation) | Zero curation work | Loses the OLS visual identity (shadcn defaults are generic SaaS gray); paved-road [AgDR-0035](../AgDR-0035-material-design-3-colors-via-build-time-generator.md) already commits to M3 HCT — this option contradicts |
| E — Per-org custom family generator (user-uploaded brand colour → HCT generation at runtime) | Maximum personalisation for paid customers | v3+ feature; runtime HCT generation cost; UX complexity; trip-wire (d) reserves the pivot |

## Decision

Chosen: **Option A — 10 families × 4 modes × 3 intensities curated catalogue + closed glass tier set + ESLint forbid-inline-blur**, because:

1. **OLS marketing-personalisation hook**: each lab picks a family that matches its identity ("we're the Jade lab" / "we're the Rose lab"). Differentiator vs generic LIMS (Benchling: one identity, take it or leave it). Aligns with the OLS positioning §1 + §4.

2. **Onyx-AMOLED mode = power-user feature**: lab screens (often left on for telemetry / monitoring) consume significantly less power on AMOLED with true-black UI. Activating the AgDR-0038 Onyx trip-wire.

3. **3-intensity gradient policy** lets the same family work for very different contexts: Vivid for the landing-page marketing hero, Subtle for daily LIMS work (don't fatigue the eye), Neutral for focused reading (notebook entries, SOPs). One family × 3 intensities = 3 visual ambiences without committing to 3 families.

4. **Closed glass tier catalogue prevents glass-mess**: every glass surface in OLS goes through one of `glass-overlay` / `glass-card` / `glass-popover` (and a few more). ESLint forbids inline `bg-token backdrop-blur-*`. Without the closed catalogue, every component invents its own blur intensity → visual inconsistency. With it, glass is intentional and bounded — matches AgDR-0037 §"glass conventions: overlays only".

5. **Override mechanism**: paved-road covers the *mechanism* (M3 HCT, glass overlays, theme modes, density). This AgDR-LOCAL fills the OLS-specific *curation* (which families, which modes, which intensities, which closed glass tiers). The OLS catalogue is non-generalisable — a generic SaaS would pick a different family list. **Net-new** per [AgDR-0006](../AgDR-0006-paved-road-override-mechanism.md).

6. **Boring choice (0 McKinley innovation tokens)**: M3 HCT theming + closed glass + ESLint governance are well-established UI engineering patterns. The OLS curation is just a specific instantiation.

7. **`meta-policy` synthesis kind**: this AgDR is an internal product-positioning policy (which families to ship, which glass tiers to allow). No transverse standard prescribes a SaaS's design-system catalogue. R44 user-validation gate fires accordingly.

## Consequences

### Canonical config

[`apps/web/src/index.css`](../../../apps/web/src/index.css) (verification_config) declares 40 [data-theme] token sets (10 families × 4 modes) + 3 data-intensity overlay levels. The build process per paved-road [AgDR-0035](../AgDR-0035-material-design-3-colors-via-build-time-generator.md) generates these from seed colours.

[`apps/web/src/stores/theme-store.ts`](../../../apps/web/src/stores/theme-store.ts) manages the runtime state (current family, mode, intensity). Persisted in localStorage.

### Closed glass tier catalogue

[`apps/web/CONVENTIONS.md`](../../../apps/web/CONVENTIONS.md) §"Effets glass" enumerates the closed catalogue:
- `glass-overlay` — modals + dialogs
- `glass-card` — content cards
- `glass-popover` — popovers + tooltips
- (others per CONVENTIONS)

ESLint rule (or fitness function — trip-wire b) forbids inline `bg-card/80 backdrop-blur-*` patterns; mandates the named tier instead.

### Munin/Hugin accent integration

Per [LOCAL-0003](AgDR-LOCAL-0003-dual-platform-product-surface-munin-atlas-hugin-lab.md), Munin Atlas accents use `MUNIN_PRIMARY` (violet `hsl(262, 70%, 60%)`) and Hugin Lab uses `HUGIN_PRIMARY` (emerald `hsl(160, 65%, 45%)`). These are layered ON TOP of the family token system — the family controls base colour + neutrals; the platform accent decorates state (selected / active / in-progress).

### Generic SaaS bits (paved-road, NOT in this AgDR)

- M3 HCT generator stack ([AgDR-0035](../AgDR-0035-material-design-3-colors-via-build-time-generator.md)).
- Glass overlays-only convention ([AgDR-0037](../AgDR-0037-glass-conventions-overlays-only-not-layout.md)).
- Theme modes light/dark/system mechanism ([AgDR-0038](../AgDR-0038-theme-modes-light-dark-system-with-amoled-trip-wire.md) — Onyx is its trip-wire which this AgDR activates).
- Density presets + font scaling ([AgDR-0039](../AgDR-0039-density-presets-and-font-size-scaling.md)).
- M3 color usage rules (Carbon / Primer / Fluent / Polaris consensus — [AgDR-0036](../AgDR-0036-color-usage-rules-narrow-m3-via-carbon-primer-fluent-polaris-consensus.md)).

### Trip-wires (OLS-specific only)

- **(a) Family addition**: when a new family is added (e.g. a partner lab requests `Olive` — green-grey for botany labs), generate the full 4-modes × 3-intensities token set + add to `index.css`. Resist speculative addition.
- **(b) ESLint closed-glass enforcement**: today the closed glass catalogue is documentation discipline. Write an ESLint rule or fitness function that fails CI on inline `backdrop-blur-*` outside the named tier utilities.
- **(c) Intensity preset re-curation**: if telemetry shows Vivid intensity is rarely used (everyone defaults to Subtle), reconsider whether 3 intensities are needed or if a binary (subtle / vivid) suffices.
- **(d) Per-org custom family generator (Option E activation)**: if enterprise customers demand brand-customised families, ship a runtime HCT generator gated on the org tier ([LOCAL-0007](AgDR-LOCAL-0007-module-access-tiering-student-professional-guest.md)).
- **(e) Onyx-AMOLED mode regression**: if Onyx mode causes accessibility issues (true black on OLED can be hard for low-vision users), pair with reduced-motion / high-contrast accessibility checks.
- **(f) Family-i18n labels**: 10 family labels (`theme.family.odin`, `theme.family.rose`, etc.) per [LOCAL-0015](AgDR-LOCAL-0015-i18n-scope-fr-en.md). Translation discipline applies.

## Baseline & Deviations

**Baseline:** [None applicable](N/A) — **Accessed:** 2026-05-28
**Alignment:** N/A

**Justification:** This AgDR-LOCAL is a pure OLS product-positioning decision (which families to curate, which modes to ship, which glass tiers to allow). No transverse standard prescribes a SaaS's family list or glass catalogue. The technical design-system engineering baselines (Material Design 3 HCT algorithm, glass overlays convention, theme modes, density presets) are owned by the paved-road ([AgDR-0035](../AgDR-0035-material-design-3-colors-via-build-time-generator.md) / [AgDR-0036](../AgDR-0036-color-usage-rules-narrow-m3-via-carbon-primer-fluent-polaris-consensus.md) / [AgDR-0037](../AgDR-0037-glass-conventions-overlays-only-not-layout.md) / [AgDR-0038](../AgDR-0038-theme-modes-light-dark-system-with-amoled-trip-wire.md) / [AgDR-0039](../AgDR-0039-density-presets-and-font-size-scaling.md)); this AgDR rides on those foundations.

## Artifacts

- This AgDR
- [Material Design 3 — Color system](https://m3.material.io/styles/color/system/overview) — vendor-docs SourceTier — M3 HCT colour space + family generation (paved-road [AgDR-0035](../AgDR-0035-material-design-3-colors-via-build-time-generator.md))
- [`@material/material-color-utilities` (Google)](https://www.npmjs.com/package/@material/material-color-utilities) — vendor-docs SourceTier — HCT algorithm + token generator
- [Apple Human Interface Guidelines — Materials](https://developer.apple.com/design/human-interface-guidelines/materials) — vendor-docs SourceTier — glass-effect baseline cross-reference
- [Atlassian Design System — Density](https://atlassian.design/) — vendor-docs SourceTier — density-presets baseline cross-reference (paved-road [AgDR-0039](../AgDR-0039-density-presets-and-font-size-scaling.md))
- Code surface this AgDR governs:
  - [`apps/web/src/index.css`](../../../apps/web/src/index.css) — canonical config (verification_config); 40 [data-theme] token sets (10 families × 4 modes) + 3 data-intensity overlay levels
  - [`apps/web/src/stores/theme-store.ts`](../../../apps/web/src/stores/theme-store.ts) — runtime state
  - [`docs/explanation/design-direction.md`](../../explanation/design-direction.md) — design narrative + family/mode/intensity catalogue
  - [`apps/web/CONVENTIONS.md`](../../../apps/web/CONVENTIONS.md) §"Design Direction" + §"Surface tiers (DRY)" + §"Effets glass" — closed-catalogue governance
- Related AgDRs:
  - [AgDR-0006](../AgDR-0006-paved-road-override-mechanism.md) — LOCAL override mechanism
  - [AgDR-0035](../AgDR-0035-material-design-3-colors-via-build-time-generator.md) — M3 HCT generator (generic stack)
  - [AgDR-0036](../AgDR-0036-color-usage-rules-narrow-m3-via-carbon-primer-fluent-polaris-consensus.md) — M3 colour usage rules (generic stack)
  - [AgDR-0037](../AgDR-0037-glass-conventions-overlays-only-not-layout.md) — glass overlays-only (generic stack)
  - [AgDR-0038](../AgDR-0038-theme-modes-light-dark-system-with-amoled-trip-wire.md) — theme modes (Onyx trip-wire this AgDR activates)
  - [AgDR-0039](../AgDR-0039-density-presets-and-font-size-scaling.md) — density presets (generic stack)
  - [AgDR-LOCAL-0003](AgDR-LOCAL-0003-dual-platform-product-surface-munin-atlas-hugin-lab.md) — Munin/Hugin accent duality (layered on top of family system)
  - [AgDR-LOCAL-0015](AgDR-LOCAL-0015-i18n-scope-fr-en.md) — i18n for family labels (trip-wire f)