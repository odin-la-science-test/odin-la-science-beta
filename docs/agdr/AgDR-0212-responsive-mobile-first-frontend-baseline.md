---
id: AgDR-0212
timestamp: 2026-05-29T16:00:00Z
agent: claude-code
model: claude-opus-4-8
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
user_validated_date: 2026-05-30
user_validated_by: Gabriel Mille
operational_surface: false
verifications:
  - subject: code
    mechanism: checklist
    invocation: manual
    checklist: fragments/checklists/responsive-mobile-first-baseline.md
---

# Responsive, mobile-first frontend baseline — progressive enhancement + content-based breakpoints

> In the context of a paved-road frontend used on phones, tablets and desktops, I decided to mandate a mobile-first responsive baseline — smallest viewport first, progressively enhanced via `min-width` queries — to achieve device-agnostic, Core-Web-Vitals-compliant UX, accepting per-component review.

## Context

- The frontend (React + Vite + Tailwind, AgDR-0024/0042) is consumed on phones, tablets and desktops. **Mobile-first responsive design is a 2026 baseline requirement** for SEO, Core Web Vitals and accessibility — not an optional enhancement ([MDN — Responsive design](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/CSS_layout/Responsive_Design)).
- Tailwind (AgDR-0042) is already mobile-first: unprefixed utilities target all sizes, `sm:`/`md:`/`lg:` apply **at that breakpoint and up** ([Tailwind — Responsive design](https://tailwindcss.com/docs/responsive-design)). The paved-road just had **no AgDR recording the principle** — so "is mobile supported?" was answered by code, not by a decision.
- The discipline is otherwise mechanically unenforceable (no linter proves a layout is usable at 360px), so it lives as a baseline guardrail + a PR-review checklist.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Mobile-first + progressive enhancement + content-based breakpoints (chosen)** | Industry baseline (MDN, Google CWV); aligns with Tailwind's own model (AgDR-0042); device-agnostic; accessible | Not mechanically enforceable — needs PR-review discipline |
| Desktop-first (`max-width` queries) | Familiar to legacy teams | Penalises mobile (the majority of sessions); fights Tailwind's mobile-first grain; CWV-hostile |
| Adaptive (fixed device-class layouts) | Pixel-perfect per class | Brittle at the edges; more layouts to maintain; misses in-between widths |
| No baseline (status quo) | Nothing to write | "Is mobile supported?" stays implicit; regressions undetected |

## Decision

Mandate a **mobile-first, progressively-enhanced responsive baseline**, **because** (1) it is the **established 2026 standard** (MDN, Core Web Vitals) — design the smallest viewport first, layer complexity upward with `min-width` queries; (2) it is **already the grain of the adopted stack** — Tailwind (AgDR-0042) is mobile-first by construction, so this records and enforces what the tooling already favours; (3) **content-based breakpoints** (break where the content stops working, not at fixed device sizes) are the robust choice over device-class adaptive layouts; (4) the principle is not mechanically provable, so it is a **baseline guardrail + a PR-review checklist** (per [AgDR-0156](AgDR-0156-architectural-fitness-functions-neal-ford.md), `mechanism: checklist`). 0 innovation tokens.

### Baseline rules

1. **Mobile-first**: author the base (unprefixed) styles for the smallest viewport; add `sm:`/`md:`/`lg:`/`xl:` only to enhance upward. Never start desktop and patch down.
2. **Content-based breakpoints**: introduce a breakpoint where the content breaks, not at an arbitrary device width. Tailwind's defaults (640/768/1024/1280) are the starting grid.
3. **No horizontal scroll / no clipped controls** at 360px width; tap targets ≥ 44px.
4. **Actions relocate, they don't vanish** on small viewports (e.g. toolbar → overflow menu) — consumers map this onto their shell.
5. **Test the small viewport**, not only desktop — the PR-review checklist asks for it.

Consumer projects map this baseline onto their own shell and breakpoints (e.g. OLS's Classic/IDE shell + the 1024px desktop/mobile split + adaptive action placement live in an OLS-LOCAL AgDR that adopts this baseline).

## Consequences

- New `fragments/checklists/responsive-mobile-first-baseline.md` aggregated into the PR template (AgDR-0155): "base styles mobile-first? breakpoints content-based? usable at 360px? actions relocated not hidden? small viewport tested?".
- Consumers declare their concrete breakpoints + shell adaptations in their own AgDR; this one is the **principle**.
- McKinley innovation tokens: **0** (mobile-first responsive is the universal web baseline).

## Baseline & Deviations

**Baseline:** [MDN — Responsive design](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/CSS_layout/Responsive_Design) + [Tailwind CSS — Responsive design](https://tailwindcss.com/docs/responsive-design) — **Accessed:** 2026-05-29 (both re-fetched and quoted below)
**Archived:** https://web.archive.org/web/20260529061712/https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/CSS_layout/Responsive_Design
**SourceTier:** vendor-docs
**Alignment:** Partial

**Verified aspects (quoted from the fetched sources):**

- **Mobile-first by name** — MDN: _"Designing for mobile first is known as **mobile first** design."_ MDN's own examples use `min-width`-equivalent media queries (`@media screen and (width >= 80rem)`).
- **Mobile-first utility model** — Tailwind: _"unprefixed utilities (like `uppercase`) take effect on all screen sizes, while prefixed utilities (like `md:uppercase`) only take effect at the specified breakpoint **and above**."_ This is the AgDR-0042 styling engine's own model — the baseline records what the stack already enforces.

**Deviations:** (refinements not stated on the cited pages)

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| "Progressive enhancement" wording | MDN's responsive page does **not** use the term | We keep it as the standard name for the min-width-upward technique MDN demonstrates | It describes exactly MDN's mechanism (single-column → enhance upward); the term is established RWD vocabulary, not a fabricated MDN quote |
| Content-based breakpoints | Not specified on the MDN page (it only defines "breakpoint") | Adopted as the paved-road preference (break where content breaks, not at device classes) | Established responsive-design practice; recorded here as our engineering choice, not attributed to a single canonical quote |

## Artifacts

- This AgDR
- `fragments/checklists/responsive-mobile-first-baseline.md` (PR-review checklist)
- Companion: [AgDR-0042](AgDR-0042-tailwind-as-css-framework.md) (Tailwind — mobile-first by construction), [AgDR-0024](AgDR-0024-vite-as-frontend-bundler.md) (Vite frontend), [AgDR-0156](AgDR-0156-architectural-fitness-functions-neal-ford.md) (fitness-function umbrella — checklist mechanism)

External sources:

- [MDN — Responsive design](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/CSS_layout/Responsive_Design)
- [Tailwind CSS — Responsive design](https://tailwindcss.com/docs/responsive-design)
- [web.dev — Core Web Vitals (mobile baseline)](https://web.dev/articles/vitals)
