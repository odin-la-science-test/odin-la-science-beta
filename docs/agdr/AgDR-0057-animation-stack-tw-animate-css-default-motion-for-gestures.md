---
id: AgDR-0057
timestamp: 2026-05-07T15:00:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: MIT
license_osi: true
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/frontend/apps/web/package.json
    sha256: da3a8a6bc0fd8e4375b856bd8e45b277e39007d6b30d0603b9f8bf0413d06f71
---

# Animation stack — `tw-animate-css` (CSS default) + `motion` v12 (gestures/layout/spring) + View Transitions API (page transitions)

> In the context of a React + Tailwind paved-road needing an animation stack, where tw-animate-css handles common CSS animations and motion v12 handles gestures/layout transitions, I decided tw-animate-css default + motion v12 for gestures as the animation stack, to achieve lightweight default + powerful gesture API, accepting two-library maintenance.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **`tw-animate-css` + `motion` v12 + View Transitions API (tiered)** | Covers all use cases; CSS-default 0 KB; gestures via Motion lazy; page transitions browser-native; ≤1 token | Three tools to know (one per problem) |
| `tw-animate-css` only | 0 JS bundle | Cannot do gestures, drag, layout/FLIP, spring physics |
| `motion` only | One library | ~30-50 KB gzip eager = bundle waste for shadcn primitives that need only CSS |
| `tailwindcss-animate` (Tailwind v3) | Mature | Officially deprecated by shadcn for v4 |
| `react-spring` | Physics-based | Smaller community than Motion; multi-package; no shadcn alignment |
| GSAP | Powerful timelines | Some plugins paid (clash AgDR-0003); imperative fights React 19 |
| `@formkit/auto-animate` | Tiny ~3 KB | Solves only list reorder; if we need gestures we need Motion anyway |
| Pure CSS-only (no `tw-animate-css`) | Maximum minimalism | Reinvents shadcn keyframes + Radix `data-state` integration |
| Motion `<AnimatePresence>` for full-page transitions | One tool for everything | View Transitions API + React Router 7 native is faster + 0 JS |

## Decision

Adopt the following animation stack (paved road v1) **because** no single library spans the spectrum optimally — `tw-animate-css` is shadcn's Tailwind v4 default and ships 0 KB JS for the 80% case (shadcn primitive enter/exit + simple fade/slide), `motion` v12 is the universally-recognized React solution for the 20% gesture/layout/spring case Motion lazy-loaded per route to respect AgDR-0142 budget, View Transitions API + React Router 7 native cover page transitions with 0 new deps; together: 100% coverage at minimum boundary cost.

### 1. Install

```bash
pnpm add tw-animate-css motion
# tw-animate-css already imported by shadcn init per AgDR-0047
```

### 2. Tailwind v4 import

```css
/* apps/web/src/index.css */
@import 'tailwindcss';
@import 'tw-animate-css';
```

### 3. App root MotionConfig (a11y MANDATORY)

```tsx
// apps/web/src/main.tsx
import { MotionConfig } from 'motion/react';

<MotionConfig reducedMotion="user">
 <App />
</MotionConfig>
```

`reducedMotion="user"` reads OS `prefers-reduced-motion: reduce` and disables transform/layout animations app-wide while preserving opacity changes (single source of truth for a11y compliance per AgDR-0141).

### 4. Surface routing rules

| Use case | Tool | Where |
|---|---|---|
| Dropdown / dialog / popover enter/exit | `tw-animate-css` (`data-[state=open]:animate-in`) | `apps/web/src/components/ui/**` (shadcn primitives) |
| Accordion expand/collapse | `tw-animate-css` | shadcn primitive (auto) |
| Toast slide-in | `tw-animate-css` | shadcn `<Sonner>` |
| Drag-to-reorder list | `motion` `<Reorder>` | `apps/web/src/components/animated/sortable-list.tsx` |
| Swipe-to-dismiss card | `motion` drag + `onDragEnd` velocity | `apps/web/src/scenes/<feature>/components/swipeable-card.tsx` |
| Layout/FLIP shared-element | `motion` `layout` prop | per-scene |
| Spring physics interruptible | `motion` `animate` + `transition: { type: 'spring' }` | per-scene |
| Page navigation transition | View Transitions API + React Router 7 `viewTransition` | `<Link viewTransition>` + CSS `::view-transition-*` |

### 5. Lazy-load Motion (bundle budget)

```tsx
// per-route code split — NOT eager in main bundle
const SortableList = lazy(() => import('@/components/animated/sortable-list'));
```

Motion ~30-50 KB gzip; route that doesn't use gestures must not ship it (per AgDR-0142 Lighthouse budget).

### 6. ESLint guardrail

```ts
// eslint.config.ts
{
 files: ['apps/web/src/components/ui/**'],
 rules: {
 'no-restricted-imports': ['error', { paths: [{ name: 'motion/react', message: 'Shadcn primitives stay CSS-only via tw-animate-css. Use motion only in apps/web/src/components/animated/** or scenes.' }] }],
 },
},
{
 files: ['apps/web/src/**/*.{ts,tsx}'],
 ignores: ['apps/web/src/components/animated/**', 'apps/web/src/scenes/**', 'apps/web/src/main.tsx'],
 rules: {
 'no-restricted-imports': ['error', { paths: [{ name: 'motion/react', message: 'Restrict motion imports to apps/web/src/components/animated/** + scenes/**.' }] }],
 },
},
```

### 7. Page transitions

```tsx
// apps/web/src/components/nav-link.tsx
import { Link } from 'react-router';

<Link to="/dashboard" viewTransition>Dashboard</Link>
```

```css
/* apps/web/src/index.css */
@media (prefers-reduced-motion: no-preference) {
 ::view-transition-old(root),
 ::view-transition-new(root) {
 animation-duration: 200ms;
 }
}
```

### 8. Trip wires documented

- **AgDR-0057a "GSAP / advanced timeline orchestration"** when timeline 3+ elements OR complex SVG path morphing OR scroll-linked physics across multiple sections emerge (1 token spend + AgDR revision scoped)
- **Reopen Motion bundle budget** if Lighthouse regression > AgDR-0142 budget (force per-component dynamic import or migrate gesture to CSS where possible)
- **Migrate `framer-motion` → `motion` package** at next refactor opportunity (drop-in alias, same author, `motion/react` import path is the new canonical per Motion v12 rebrand)

## Consequences

### Cost

`tw-animate-css` MIT + `motion` MIT + View Transitions API browser-native = **€0/mo**. Zero new vendor relationship.

### Anti-patterns explicitly forbidden

- Adopting `tailwindcss-animate` (deprecated by shadcn for Tailwind v4)
- Importing `motion/react` inside `apps/web/src/components/ui/**` (shadcn primitives stay CSS-only)
- Eager-loading Motion in main bundle (must lazy-split per route)
- Using Motion `<AnimatePresence>` for full-page route transitions (use View Transitions API)
- Skipping `<MotionConfig reducedMotion="user">` wrapper (a11y violation)
- Adding `@formkit/auto-animate` alongside Motion (Motion `<Reorder>` covers it)
- Adopting GSAP without AgDR revision (paid plugins + imperative paradigm)
- Polyfilling View Transitions API (graceful no-op is the contract)

### Token budget

McKinley innovation tokens spent: **≤1**. Motion is the only non-zero (~9 years mature universally-known React animation lib); `tw-animate-css` is shadcn default = 0 tokens; View Transitions API + React Router 7 `viewTransition` = 0 tokens (browser-native + framework-native).

## Baseline & Deviations

**Baseline:** [shadcn/ui — Tailwind v4 docs (`tw-animate-css` default)](https://ui.shadcn.com/docs/tailwind-v4) + [Motion for React](https://motion.dev/docs/react) + [Motion accessibility](https://motion.dev/docs/react-accessibility) + [React Router 7 — View Transitions](https://reactrouter.com/start/framework/navigating#view-transitions) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260415080547/https://ui.shadcn.com/docs/tailwind-v4
**SourceTier:** vendor-docs
**Alignment:** Full

**Verified aspects:**
- **`tw-animate-css` for shadcn primitive enter/exit + simple fade/slide/accordion** — matches shadcn Tailwind v4 docs verbatim deprecating `tailwindcss-animate` in favor of `tw-animate-css`
- **`motion/react` import path (v12 package rename)** for gestures, layout/FLIP, spring physics — matches Motion v12 documented rebrand from Framer Motion
- **`<MotionConfig reducedMotion="user">` at app root** — matches Motion accessibility docs verbatim ("preserves opacity changes, disables transform/layout when `prefers-reduced-motion: reduce`")
- **React Router 7 `viewTransition` prop on `<Link>`** + browser-native View Transitions API for page navigation — matches React Router 7 documented pattern with `isTransitioning` flag and `viewTransitionName` CSS variable
- **`prefers-reduced-motion` CSS media query** wrapping `::view-transition-old/new` keyframes — matches MDN documented progressive-enhancement pattern
- **Lazy-load Motion via `React.lazy` / dynamic `import('motion/react')`** per route — matches Motion docs' bundle-size guidance for routes that don't use gestures

## Artifacts

- Tailwind imports: `apps/web/src/index.css` (`@import 'tw-animate-css'`)
- App root MotionConfig: `apps/web/src/main.tsx`
- Animated primitives: `apps/web/src/components/animated/{sortable-list,swipeable-card}.tsx` (lazy-imported per route)
- ESLint guardrails: `eslint.config.ts` (restricted `motion/react` imports)
- Page transition CSS: `apps/web/src/index.css` (`::view-transition-*` keyframes wrapped in `@media (prefers-reduced-motion: no-preference)`)
- Playwright a11y test: `apps/web/e2e/reduced-motion.spec.ts` (per AgDR-0115: emulate `reduced-motion: reduce`, assert no transform animations)

External sources:

- [shadcn/ui — Tailwind v4 docs (`tailwindcss-animate` deprecation)](https://ui.shadcn.com/docs/tailwind-v4)
- [tw-animate-css repo](https://github.com/Wombosvideo/tw-animate-css)
- [Motion for React (v12 rebrand from Framer Motion)](https://motion.dev/docs/react)
- [Motion accessibility (`reducedMotion="user"`)](https://motion.dev/docs/react-accessibility)
- [Motion repo (motiondivision/motion)](https://github.com/motiondivision/motion)
- [React Router 7 — `viewTransition` prop](https://reactrouter.com/start/framework/navigating#view-transitions)
- [View Transitions API — caniuse](https://caniuse.com/view-transitions)
- [MDN — `prefers-reduced-motion`](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion)
- [GSAP pricing (paid plugins)](https://gsap.com/pricing/)
- [WCAG 2.2 — Animation from Interactions (2.3.3)](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html)
