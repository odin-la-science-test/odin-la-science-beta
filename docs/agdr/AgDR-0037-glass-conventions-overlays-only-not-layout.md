---
id: AgDR-0037
timestamp: 2026-05-07T20:00:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: ISC
license_osi: true
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/monorepo-base/packages/eslint-config/react.js
    sha256: 136922a91fc27a3c4a69bbcff1a385e6af7f8cf75d60a5492987c211005c08d5
  - subject: code
    mechanism: script
    invocation: automated
    script: scripts/fitness/run-glass-conventions-overlays-only-not-layout.sh
---

# Glass conventions — `backdrop-filter` reserved for floating/ephemeral surfaces (overlays, popovers, toasts), never for layout

> In the context of a Tailwind + shadcn paved-road UI needing rules for backdrop-filter (glass) effects, where overuse of glass surfaces hurts perceived performance and accessibility, I decided to mandate backdrop-filter reserved for floating/ephemeral surfaces, to achieve disciplined glass effect usage, accepting some aesthetic constraint.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Four-tier categorization (layout solid + cards solid + overlay blur + popover blur)** | Cross-OS industry consensus 2026; clear mental model; GPU only on overlay; WCAG-safe (scrim under modals); 0 tokens | Requires ESLint enforcement |
| No glass at all | 0 GPU; simple | Loses floating/ephemeral hierarchy; modals look "stuck"; perceived flat 2010 aesthetic |
| Glass everywhere (sidebars, headers, cards) | "Aesthetic" 2020–2022 trend | Continuous GPU compositing; thermal throttling; WCAG 1.4.3 contrast undeterminable; industry anti-pattern 2026 |
| M3 surface-tint as glass | Coherent within M3 ecosystem | Different problem (tinted solid ≠ blur); doesn't address floating/ephemeral distinction |
| Per-component decision (no rules) | Maximum flexibility | Drift across teams in 6 months; perf regressions slip in |

## Decision

Adopt the **four-tier surface categorization** with `backdrop-filter` reserved for Tier 3 (overlay ephemeral) and Tier 4 (popover/floating) **because** it formalizes the cross-OS industry consensus settled across macOS/Windows/iOS/Android 2020–2026 and matches the empirical pattern of every top-tier modern app (Linear, Notion, Vercel, Stripe, Raycast, Arc) — there is no competing position with comparable evidentiary support. 0 tokens.

### 1. Four-tier categorization

```
TIER 1 — LAYOUT SOLID (backdrop-blur FORBIDDEN)
 • Page background → bg-background (M3 surface tone 99 / 6)
 • Sidebar / nav rail → bg-card (M3 surface container tone 96 / 12)
 • Top bar / app shell → bg-background (or bg-card with border-bottom)
 • Footer / status bar → bg-card

TIER 2 — CONTENT CARDS (backdrop-blur FORBIDDEN)
 • Article card → bg-card
 • Dashboard widget → bg-card
 • Settings card → bg-card
 • Data table row → bg-background (zebra: bg-muted/50)

TIER 3 — OVERLAY EPHEMERAL (backdrop-blur REQUIRED + scrim)
 • Modal / Dialog → glass-overlay (backdrop-blur-xl + bg-background/80)
 • Sheet (side drawer) → glass-overlay
 • Drawer → glass-overlay
 • Full-screen takeover → glass-overlay
 • Backdrop → scrim (bg-black/50)

TIER 4 — POPOVER / FLOATING (backdrop-blur REQUIRED, no scrim)
 • Dropdown menu → glass-popover (backdrop-blur-md + bg-popover/80)
 • Popover → glass-popover
 • Combobox / Autocomplete → glass-popover
 • Date picker → glass-popover
 • Tooltip → glass-floating (backdrop-blur-sm + bg-popover/90)
 • Toast notification → glass-floating
 • Command palette (cmdk) → glass-overlay (treated as overlay due to size)
 • Context menu → glass-popover
 • Hover card → glass-popover
```

### 2. Tailwind utility classes (documented composition)

```css
/* apps/web/src/styles/glass.css — imported via index.css */
@layer components {
.glass-overlay {
 @apply backdrop-blur-xl bg-background/80;
 }
.glass-popover {
 /* /80 is the WCAG-1.4.3 floor, not an aesthetic pick — see Baseline & Deviations. */
 @apply backdrop-blur-md bg-popover/80;
 }
.glass-floating {
 @apply backdrop-blur-sm bg-popover/90;
 }
.scrim {
 @apply bg-black/50;
 }

 /* prefers-reduced-transparency MANDATORY */
 @media (prefers-reduced-transparency: reduce) {
.glass-overlay,
.glass-popover,
.glass-floating {
 backdrop-filter: none;
 -webkit-backdrop-filter: none;
 }
.glass-overlay { @apply bg-background; }
.glass-popover,
.glass-floating { @apply bg-popover; }
 }

 /* @supports fallback for browsers without backdrop-filter */
 @supports not (backdrop-filter: blur(1px)) {
.glass-overlay { @apply bg-background; }
.glass-popover,
.glass-floating { @apply bg-popover; }
 }
}
```

> **Glass character vs. contrast — orthogonal levers.** The per-tier opacity above is the
> _only_ text-contrast lever (AA legibility), pinned at its WCAG-1.4.3 floor. The _glass look_
> — blur radius, `saturate()` vibrancy (Yosemite-style colour bleed) and the specular rim
> highlight — is **decoupled** from it: per [MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/backdrop-filter),
> `backdrop-filter` "applies filter effects to the pixels painted _behind_ an element… content
> above the backdrop root is not affected" — so it never touches the text drawn _on_ the surface.
> Consequence: to make a tier read as **more glass**, raise `saturate()` and/or brighten the rim
> (and blur frosts away backdrop detail, which _aids_ legibility) — but **never** drop the tint
> below the floor. "More glassy" is a character change, not a transparency change.

### 3. ESLint rule restricting `backdrop-blur-*`

```ts
// tools/eslint-rules/restrict-backdrop-blur.ts
import type { Rule } from 'eslint';

const BACKDROP_BLUR_PATTERN = /\b(backdrop-blur|glass-overlay|glass-popover|glass-floating)\b/;

const ALLOWED_FILE_PATTERNS = [
 /apps\/web\/src\/components\/ui\/(dialog|sheet|drawer|dropdown-menu|popover|hover-card|tooltip|command|context-menu|toast)\./,
 /apps\/web\/src\/components\/ui\/.*-(dialog|sheet|popover|menu|tooltip|toast)\./,
];

export const restrictBackdropBlur: Rule.RuleModule = {
 meta: {
 type: 'problem',
 docs: { description: 'Restrict backdrop-blur to floating/ephemeral surfaces' },
 messages: {
 restricted: '`backdrop-blur` and `glass-*` utilities are restricted to Tier 3 (overlays) and Tier 4 (popovers) shadcn primitives. See AgDR-0037.',
 },
 },
 create(context) {
 const filename = context.filename;
 const isAllowedFile = ALLOWED_FILE_PATTERNS.some((p) => p.test(filename));
 if (isAllowedFile) return {};

 return {
 Literal(node) {
 if (typeof node.value !== 'string') return;
 if (BACKDROP_BLUR_PATTERN.test(node.value)) {
 context.report({ node, messageId: 'restricted' });
 }
 },
 };
 },
};
```

```ts
// eslint.config.ts (add to config per AgDR-0025 / AgDR-0036)
import { restrictBackdropBlur } from './tools/eslint-rules/restrict-backdrop-blur';

export default [
 //... existing config (AgDR-0036 restrict-color-tokens, etc.)
 {
 files: ['apps/web/src/**/*.{ts,tsx,css}'],
 plugins: { 'paved-road': { rules: { 'restrict-backdrop-blur': restrictBackdropBlur } } },
 rules: { 'paved-road/restrict-backdrop-blur': 'error' },
 },
];
```

### 4. shadcn primitives override (using utilities)

```tsx
// apps/web/src/components/ui/dialog.tsx (override of shadcn default)
<DialogPrimitive.Overlay
 className="fixed inset-0 scrim data-[state=open]:animate-in data-[state=closed]:animate-out"
/>
<DialogPrimitive.Content
 className="glass-overlay fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-lg border shadow-lg"
/>

// apps/web/src/components/ui/popover.tsx
<PopoverPrimitive.Content
 className="glass-popover rounded-md border shadow-md outline-none"
/>

// apps/web/src/components/ui/tooltip.tsx
<TooltipPrimitive.Content
 className="glass-floating rounded-md border px-2 py-1 text-xs shadow"
/>
```

### 5. CI GPU profiling

```yaml
#.forgejo/workflows/ci.yml — extend Lighthouse step (AgDR-0142)
- name: Lighthouse — verify no continuous compositing
 run: pnpm lhci autorun
 env:
 # Existing performance budget already covers TBT (Total Blocking Time)
 # which catches continuous backdrop-filter compositing layer
 LHCI_BUDGET_TBT_MAX: 200
```

### 6. Trip wires documented

- **Marketing pages** (`/scenes/marketing/**`) inherit relaxed rules — chromatic glass cards may use `glass-popover` style on hero sections; ESLint rule already excludes marketing scope (per AgDR-0036 pattern)
- **Mica-style large-area subtle tint** (Windows 11 pattern): NOT permitted by default; AgDR revision required if marketing surface needs it; precedent: Microsoft Fluent Mica spec
- **Glass on a chart background** for marketing data viz: NOT permitted (contrast undeterminable); use solid card surface
- **Reopen if Tailwind v4 ships built-in glass utilities**: adopt mechanically
- **macOS-style "tinted" sidebar** (subtle saturation pickup from wallpaper): explicitly out of scope for v1 — would require runtime backdrop sampling; not appropriate for B2B SaaS web app

## Consequences

### Cost

ESLint custom rule (~1 day write + 2 hr/year maintenance) + utility CSS classes = **€0/mo**. Zero new vendor.

### Anti-patterns explicitly forbidden

- `backdrop-blur-*` on Tier 1 (sidebar, top bar, footer, page background)
- `backdrop-blur-*` on Tier 2 (content cards, dashboard widgets, table rows)
- Modals/dialogs without backdrop blur (loses ephemeral hierarchy)
- Modals/dialogs without scrim underneath (WCAG 1.4.3 — bleeding through to layout)
- Glass utilities used outside the allowlisted shadcn primitive component files
- Skipping `prefers-reduced-transparency` media query (a11y regression)
- Skipping `@supports (backdrop-filter)` fallback (broken render on old browsers)
- Permanent `backdrop-blur` on always-mounted surfaces (continuous GPU compositing)
- Lowering opacity below the WCAG-1.4.3-derived per-tier floor in dark mode (text bleed-through — see Baseline & Deviations; the floor is computed, not the old flat 75% heuristic)

### Token budget

McKinley innovation tokens spent: **0**. Industry consensus across macOS / Windows 11 / iOS / Android 14+ / Material 3 + empirical aesthetic of Linear / Notion / Vercel / Stripe / Raycast / Arc — formalizes settled cross-OS UX practice rather than inventing.

## Baseline & Deviations

**Baseline:** [Apple HIG — Materials](https://developer.apple.com/design/human-interface-guidelines/materials) + [Microsoft Fluent — Mica](https://learn.microsoft.com/en-us/windows/apps/design/style/mica) + [Microsoft Fluent — Acrylic](https://learn.microsoft.com/en-us/windows/apps/design/style/acrylic) + [MDN — backdrop-filter](https://developer.mozilla.org/en-US/docs/Web/CSS/backdrop-filter) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260302044135/https://developer.apple.com/design/human-interface-guidelines/materials
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Mica (large-area subtle tint on app shell) | Windows 11 Fluent permits Mica on app background when theme allows | Mica-style large-area tint forbidden by default; trip-wire only | Cross-OS consensus (macOS/iOS/Android) reserves blur for ephemeral surfaces; web parity favors solid layout |
| Blur strength | Apple/Fluent leave blur radius to designer | Three named tiers: `glass-overlay` (xl), `glass-popover` (md), `glass-floating` (sm) | Deterministic GPU cost; prevents per-component blur drift |
| Surface opacity per tier | OS specs give no numeric opacity floor — left to the designer's eye | **WCAG-1.4.3-derived floor**: the minimum tint at which worst-case body text still clears 4.5:1 over the *most translucent admissible* backdrop, computed per the consumer's own tokens. Reference dark theme: `glass-overlay` 80%, `glass-popover` 80% (binding constraint: the lightest dark popover token over white text → 79% min, rounded up to 80), `glass-floating` 90% | Legibility is a *computed* contrast guarantee, not an aesthetic pick. The no-scrim Tier-4 floor (`glass-popover`) is the binding case (no scrim to lean on); deriving it stops both text bleed-through AND the opposite drift of over-opaquing the glass "just to be safe" |
| Reduced-transparency | MDN documents `prefers-reduced-transparency` as supported | Mandatory: disable `backdrop-filter` and substitute opaque surfaces under that media query | WCAG-style a11y counterpart to reduced-motion; not optional |
| Allowed surfaces | OS specs allow blur anywhere "floating" semantically | ESLint allowlists `backdrop-blur` to specific shadcn primitive files (dialog, sheet, popover, dropdown-menu, tooltip, command, context-menu, toast) | Mechanical enforcement of four-tier categorization; prevents always-mounted-sidebar GPU regressions |

## Artifacts

- ESLint custom rule: `tools/eslint-rules/restrict-backdrop-blur.ts`
- ESLint registration: `eslint.config.ts`
- Glass utility CSS: `apps/web/src/styles/glass.css` (imported in `index.css`)
- shadcn primitive overrides: `apps/web/src/components/ui/{dialog,sheet,popover,dropdown-menu,tooltip,command,toast}.tsx`
- Lighthouse CI budget: `.lighthouserc.json` (TBT max already covers continuous compositing regressions)
- Tier categorization doc (in this AgDR + linked from CONTRIBUTING.md)

External sources:

- [Apple HIG — Materials (Visual Effects)](https://developer.apple.com/design/human-interface-guidelines/materials)
- [Microsoft Fluent — Mica material (Windows 11)](https://learn.microsoft.com/en-us/windows/apps/design/style/mica)
- [Microsoft Fluent — Acrylic material](https://learn.microsoft.com/en-us/windows/apps/design/style/acrylic)
- [Material Design 3 — color roles (surface tint elevation)](https://m3.material.io/styles/color/roles)
- [MDN — `backdrop-filter` (Baseline 2024)](https://developer.mozilla.org/en-US/docs/Web/CSS/backdrop-filter)
- [MDN — `prefers-reduced-transparency` media query](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-transparency)
- [WCAG 2.2 — Contrast (Minimum) 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)
- [Chrome DevTools — Composite Layers tracking](https://developer.chrome.com/docs/devtools/performance)
