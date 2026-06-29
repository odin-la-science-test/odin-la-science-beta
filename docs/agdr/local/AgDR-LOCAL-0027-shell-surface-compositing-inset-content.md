---
id: AgDR-LOCAL-0027
timestamp: 2026-05-31T03:30:00Z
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
    config: apps/web/src/components/common/classic-shell-layout.tsx
governs:
  - apps/web/src/components/common/app-shell.tsx
  - apps/web/src/components/common/classic-shell-layout.tsx
  - docs/architecture/shell.md
---

# Shell surface compositing — inset content card (Arc-style)

> In the context of the shell regions (LOCAL-0024) needing a visual identity, I decided the chrome and page share one base surface while the content area is an **inset, rounded, tonally-distinct surface floating on it** (Arc-style), to focus attention and group the workspace, accepting a visual-only layer over the structural shell using design-system tokens (LOCAL-0017).

## Context

- This is the **visual/aesthetic layer** — explicitly *not* structure. Regions = [AgDR-LOCAL-0024](AgDR-LOCAL-0024-shell-canonical-regions-parameterized-vocabulary.md); their colour/glass tokens = [AgDR-LOCAL-0017](AgDR-LOCAL-0017-design-system-7-families-closed-glass-catalogue.md). This AgDR governs only how shell **surfaces composite**.
- The pattern was crafted deliberately in the Classic shell (PO) and was previously undocumented; without a record it risks being lost or diverging.
- The pattern is a **surface/elevation treatment**: differentiate surfaces by tonal containers (Material 3 tone-based surfaces), the "content card on a background" rationale, and the macOS inset-content precedent — Arc is the popular exemplar.

## Options Considered

| Option | Pros | Cons |
| ------ | ---- | ---- |
| **Inset content card on a shared chrome surface (Arc-style), tonally differentiated (chosen)** | Focuses attention on content; visually groups the workspace; distinctive identity; uses standard tonal-surface mechanism | A visual convention to maintain across regions/modes |
| Flat, edge-to-edge content (no inset) | Maximal content area | Loses the identity + the grouping cue; chrome/content blur together |
| Heavy borders/shadows everywhere | Strong separation | Noisy, dated; fights the glass catalogue (LOCAL-0017) |

## Decision

Chosen: **an inset content-card compositing**, because a tonally-distinct floating content surface focuses attention on content and visually groups the workspace while reusing the standard M3 tonal-surface mechanism (a stronger inset, not a new primitive). Defined as:

1. **Base surface** — the chrome (Title Bar + side navigation) and the window background share one **low tonal container** surface.
2. **Inset content** — the content / Editor Area sits on a **distinct tonal-container surface** with **rounded corners** and a small inset gap, so it reads as floating on the base (the "Arc area").
3. **Tokens** — surfaces/radii come from the design system ([LOCAL-0017](AgDR-LOCAL-0017-design-system-7-families-closed-glass-catalogue.md)); this AgDR sets the *compositing rule*, not the colour values.
4. **Scope across states** — the rule is **mode-agnostic as the target** (consistent with the single-shell principle, LOCAL-0024): it *should* apply in Classic and IDE alike. **Shipped status:** implemented **only in Classic** today (`classic-shell-layout.tsx:62` — the `rounded-xl bg-background` content card floating in the "Arc gap"); the **IDE Editor Area is not yet inset** (`desktop-resizable-layout.tsx` / `center-content.tsx` render edge-to-edge) — applying it there is the explicit follow-up below, not a new decision. On **mobile**, the inset relaxes toward full-bleed content (screen real-estate first; the gap/radius may reduce or drop).

### Scope boundary

Visual surface compositing only. No region, action, or panel-placement semantics (those are LOCAL-0024 / -0025 / -0026). Colour/glass token values = LOCAL-0017.

## Consequences

- The inset-card compositing is documented in `docs/architecture/shell.md` (Explanation, AgDR-0147/0144) as the shell's surface identity, referencing LOCAL-0017 tokens — same commit as any related change.
- Applying it to the **IDE Editor Area** (today **Classic-only**; the IDE content is edge-to-edge) is in-scope follow-up, not a new decision.
- **Per-paradigm application** — *which* page shapes full-bleed this surface vs float cards on the workspace texture (the compositing matrix that sits *on* this inset card) is catalogued in [AgDR-LOCAL-0034 §4](AgDR-LOCAL-0034-module-layout-paradigm-taxonomy.md), keyed on the page-shape paradigm; this AgDR stays the single inset-card primitive.
- **Honesty note:** the *mechanism* (tonal surface containers, card-on-background, macOS inset) is sourced; the *specific Arc-style inset choice* and its mode-agnostic application are an OLS product-identity synthesis.

## Baseline & Deviations

**Baseline:** [Material 3 — Tone-based surface colours](https://m3.material.io/blog/tone-based-surface-color-m3) — **Accessed:** 2026-05-31
**Archived:** https://web.archive.org/web/20260101000000/https://m3.material.io/blog/tone-based-surface-color-m3
**SourceTier:** vendor-docs
**Alignment:** Partial

**Verified aspects:**

- Material 3 differentiates surfaces/containers via **tonal** colour roles (`surfaceContainerLow/…/High`), not only shadows — the mechanism behind a tonally-distinct inset surface ([M3 tone-based surfaces](https://m3.material.io/blog/tone-based-surface-color-m3)).
- A card "groups related content… visually distinct from the background," commonly with fill for contrast — the rationale for an inset content surface ([USWDS Card](https://designsystem.digital.gov/components/card/)).
- macOS places navigation in a leading sidebar with inset, rounded content — the platform precedent ([Apple HIG — Sidebars](https://developer.apple.com/design/human-interface-guidelines/sidebars)).

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
| --- | --- | --- | --- |
| Surface inset depth | M3 surfaces are typically flat, edge-to-edge | A pronounced **inset floating card** (Arc-style) | Product identity — focuses attention on content; same tonal mechanism, just a stronger inset |
| Mobile treatment | (no explicit M3 inset guidance) | Mobile relaxes toward full-bleed content | Small screens prioritise content area over the decorative inset |

## Artifacts

- [Material 3 — Tone-based surface colours](https://m3.material.io/blog/tone-based-surface-color-m3)
- [Apple HIG — Sidebars](https://developer.apple.com/design/human-interface-guidelines/sidebars)
- [U.S. Web Design System — Card (content-on-background rationale)](https://designsystem.digital.gov/components/card/)
- [Arc — Reimagining the Browser Chrome (exemplar analysis)](https://blakecrosley.com/guides/design/arc)
