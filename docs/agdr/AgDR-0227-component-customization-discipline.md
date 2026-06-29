---
id: AgDR-0227
timestamp: 2026-06-06T12:00:00Z
agent: claude-code
model: claude-opus-4-8
trigger: user-prompt
status: executed
language: en
license: ISC
license_osi: true
cost_model: free-self-host
boring_choice: boring
synthesis_kind: forced-synthesis
user_validated_date: 2026-06-06
user_validated_by: Gabriel Mille
operational_surface: false
verifications:
  - subject: code
    mechanism: linter
    invocation: automated
    tool: eslint-no-primitive-appearance-override
---

# Component customization discipline — constrained primitive APIs (appearance via variants/tokens, `className` for layout), lint-enforced

> In the context of shadcn/Tailwind primitives whose `className` passthrough lets consumers restyle freely, facing per-module drift (199 ad-hoc field overrides in one consumer), I decided appearance comes from variants/tokens with `className` layout-only and lint-enforced, to keep one source of visual truth, accepting less inline styling freedom.

## Standard search evidence

(Required by R43 because this AgDR is `synthesis_kind: forced-synthesis`.)

Standards / cross-system mechanisms examined and rejected as "doesn't fit at this granularity" before deciding to synthesise:

- **MUI `styleOverrides` + `sx` prop** (<https://mui.com/material-ui/customization/how-to-customize/>) — a rich theming/override API, but a component-library-specific mechanism tied to Emotion; it governs *how* to override, not *when override is forbidden*, and prescribes nothing for a shadcn/Tailwind className stack.
- **Adobe React Spectrum — style props** (<https://react-spectrum.adobe.com/react-spectrum/styling.html>) — Spectrum deliberately forbids arbitrary `className`/inline styling and exposes only a constrained set of style props; it validates the *direction* of this decision but is a closed library API, not an adoptable cross-stack discipline for shadcn-copied components.
- **W3C Design Tokens Community Group format** (<https://www.w3.org/community/design-tokens/>) — standardises token naming/exchange format, orthogonal to component-API override governance; says nothing about className discipline.

Verdict: no transverse standard prescribes "`className` = layout only, appearance via variants/tokens" for a shadcn + Tailwind component layer. The discipline is synthesised from the cross-system consensus (shadcn/Vercel styling conventions, Spotify configuration-vs-customization, Supernova durable component APIs, Deslint arbitrary-value drift analysis, UXPin governance); the paved-road-specific minimal rule (forbid `bg-*`/`border-*` on primitives) is invented.

## Context

- The paved road ships **shadcn/ui + Base UI** ([AgDR-0047](AgDR-0047-shadcn-ui-base-ui-as-component-pattern.md)) — components live in the consumer's repo and accept a `className` merged via `cn()`/`tailwind-merge`, by design ("you own the components, customize freely"). Appearance overrides are therefore **unbounded**.
- The existing color gate ([AgDR-0036](AgDR-0036-color-usage-rules-narrow-m3-via-carbon-primer-fluent-polaris-consensus.md)) forbids **raw hex**, but **not** token-class overrides (`bg-card`, `border-border/40`) — so appearance drift passes CI silently.
- **Observed failure** (consumer OLS): a single primitive layer (`Input`/`Textarea`/`SelectTrigger`) accumulated **199 hardcoded fill/border overrides across 47 files** — each feature module re-styling its own form fields. Net effect: no single source of visual truth, and visible inconsistency between modules.
- This is the documented design-system failure mode: published guidance converges on `className` for **layout**, appearance via **variants/tokens** — and on the rule that without explicit policy + enforcement, overrides become the default.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **A — Open `className` passthrough (shadcn default)** | Maximum flexibility; zero policy work; idiomatic shadcn | Unbounded appearance drift (the 199-override case); no single source of visual truth; "when arbitrary values are 30% of class strings you no longer have a design system" (Deslint) |
| **B — Constrained API: appearance via variants + tokens, `className` = layout-only, lint-enforced (chosen)** | Single source of visual truth; consumers stay free for layout/positioning; drift mechanically prevented; matches the shadcn/Spotify/Supernova/Spectrum consensus; cheap (one ESLint rule) | Legitimate appearance variation must be a declared variant (a reviewable extension), not an inline class; one rule to maintain; an explicit deviation from shadcn's "customize freely" default |
| **C — Fully locked primitives (no `className` at all)** | Zero override surface | Too rigid — breaks legitimate width/margin/grid/flex placement; fights React + Tailwind composition; no surveyed system goes this far |

## Decision

Chosen: **Option B — constrained primitive APIs**, because it is the cross-system-defensible middle path: every surveyed authority (shadcn's own styling conventions, Spotify's configuration-over-customization, Supernova's durable-API guidance, Adobe Spectrum's style-prop restriction) converges on *appearance is library-owned (variants/tokens), `className` is for layout*. Option A is the status quo that demonstrably drifts (199 overrides in one consumer); Option C over-corrects and breaks legitimate layout composition. The rule is **mechanically enforceable** (an ESLint rule forbidding appearance utilities in `className` on every primitive imported from the design-system barrel) at near-zero cost — a small project-local plugin in the same lint pipeline as AgDR-0036 — and it **disciplines** the customization surface that [AgDR-0047](AgDR-0047-shadcn-ui-base-ui-as-component-pattern.md) explicitly deferred to "shadcn docs at implementation time."

## Consequences

- **Primitives own their appearance.** Fill / border / color / typography live in the component's internal `cn()` defaults + `cva` variants. Consumers vary appearance through declared `variant` / `size` props — never ad-hoc `className` colors.
- **`className` is reserved for layout** on primitives — width, margin, grid/flex placement, sizing — and stays fully allowed (this is *not* Option C).
- **Enforcement**: a small project-local ESLint rule (`design-system/no-primitive-appearance-override`) forbids appearance utilities (`bg-*`, themed `border-*`, etc.) in a string `className`. It scopes by **import origin**, not a component name list: each JSX tag is resolved to its import binding, and the rule fires only when the tag resolves to the design-system barrel (`@/components/ui`, the [AgDR-0047](AgDR-0047-shadcn-ui-base-ui-as-component-pattern.md) shadcn barrel). This covers **every** primitive exported from the barrel automatically — `Button`, `Card`, `Input`, `Textarea`, `Select*`, `AvatarFallback`, `DropdownMenuContent`, … — so nothing is forgotten when the catalogue grows (the prior name-list selector only caught three). A small `allow` option exempts non-appearance barrel exports (decorative / background / icon components that legitimately carry appearance classes). Because a consumer cleanup removes pre-existing overrides first, the rule **activates with zero backlog**.
- **New appearance variation = a new variant** on the primitive (the constrained API), not a per-consumer paste. This makes appearance changes reviewable and global.
- **Trade-off accepted**: a one-off appearance need now costs a deliberate variant addition rather than an inline class — friction that is the point (it forces appearance through the single source of truth).
- **Relationships**: disciplines [AgDR-0047](AgDR-0047-shadcn-ui-base-ui-as-component-pattern.md) (component pattern); complements [AgDR-0036](AgDR-0036-color-usage-rules-narrow-m3-via-carbon-primer-fluent-polaris-consensus.md) (color usage, shared lint vehicle) and [AgDR-0042](AgDR-0042-tailwind-as-css-framework.md) (Tailwind). Consumer-specific primitive *catalogues* (which variants exist) remain a consumer concern (e.g. an AgDR-LOCAL or CONVENTIONS), not this generic discipline.

## Baseline & Deviations

**Baseline:** [None applicable](N/A) — **Accessed:** 2026-06-06
**Alignment:** N/A

**Justification:** This is a synthesised cross-system discipline (`synthesis_kind: forced-synthesis`); no single authoritative vendor doc or standards-body spec prescribes `className`-override governance for a shadcn-copied + Tailwind component layer. The constituent sources (shadcn/Vercel styling conventions, Spotify configuration-vs-customization, Supernova component-API guidance, Deslint arbitrary-value analysis, UXPin governance) are cited in `## Artifacts` and `## Standard search evidence`. The decision deliberately deviates from shadcn's default "you own the components, customize freely" posture, narrowing it to "customize *layout* freely; appearance through variants/tokens."

## Artifacts

- shadcn/ui styling conventions — `className` for layout, appearance via variants/tokens: <https://deepwiki.com/shadcn-ui/ui/9.2-styling-conventions>
- Vercel Academy — Overriding styles with Tailwind (className precedence, layout vs appearance): <https://vercel.com/academy/shadcn-ui/overriding-styles-with-tailwind>
- Spotify Engineering — Customization vs. Configuration in Evolving Design Systems: <https://engineering.atspotify.com/2021/04/customization-vs-configuration-in-evolving-design-systems>
- Supernova — Building Durable Component APIs for Design Systems (composition > style overrides): <https://www.supernova.io/blog/building-durable-component-apis-for-design-systems>
- Deslint — The hidden cost of Tailwind arbitrary values (2% vs 30% drift threshold): <https://deslint.com/blog/tailwind-arbitrary-values>
- UXPin — Design System Governance (overrides become default without policy + measurement): <https://www.uxpin.com/studio/blog/design-system-governance>
- Adobe React Spectrum — Styling (constrained style props, no arbitrary className): <https://react-spectrum.adobe.com/react-spectrum/styling.html>
- Related AgDRs: [AgDR-0047](AgDR-0047-shadcn-ui-base-ui-as-component-pattern.md) (shadcn/Base UI pattern this disciplines), [AgDR-0036](AgDR-0036-color-usage-rules-narrow-m3-via-carbon-primer-fluent-polaris-consensus.md) (color usage / shared ESLint vehicle), [AgDR-0042](AgDR-0042-tailwind-as-css-framework.md) (Tailwind)
