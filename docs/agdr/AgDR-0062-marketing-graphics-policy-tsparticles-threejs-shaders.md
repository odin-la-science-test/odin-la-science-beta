---
id: AgDR-0062
timestamp: 2026-05-08T16:00:00Z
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
    config: templates/monorepo-base/packages/eslint-config/react.js
    sha256: 136922a91fc27a3c4a69bbcff1a385e6af7f8cf75d60a5492987c211005c08d5
  - subject: code
    mechanism: script
    invocation: automated
    script: scripts/fitness/run-marketing-graphics-policy-tsparticles-threejs-shaders.sh
---

# Marketing-graphics policy — `@tsparticles/react` (canvas particles) + `three.js` via `@react-three/fiber` (3D) + `@paper-design/shaders-react` (WebGL shaders) — scoped to `/scenes/marketing/**` only

> In the context of a React paved-road needing marketing-page graphics, where @tsparticles/react handles canvas particles and three.js handles 3D + custom shaders, I decided @tsparticles/react + three.js as the marketing-graphics policy, to achieve mature React graphics with performance ceilings, accepting three.js's WebGL learning curve.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Merged umbrella + 3 libs sub-options scoped to marketing** | Eliminates 80% duplication; single ESLint rule; one shared lazy hook; 0 tokens | One AgDR with 3 sub-decisions (acceptable; same domain) |
| 3 separate AgDRs (previous state) | Each lib explicit | 80% policy duplicate; drift risk; ESLint rules repeated |
| 1 lib only (e.g., Three.js for everything) | Single dep | Three.js for 2D particles is overkill; Three.js for shader backgrounds is verbose |
| Bespoke implementations | No deps | 200-700 LOC GLSL/canvas boilerplate per effect |
| @splinetool/react-spline | Designer-friendly | CDN runtime lock-in; CSP issue |

## Decision

Adopt **`@tsparticles/react` (2D canvas particles) + `three.js` via `@react-three/fiber` + `@react-three/drei` (3D scenes) + `@paper-design/shaders-react` (WebGL shader backgrounds)** as the canonical Marketing-graphics policy umbrella, scoped to `/scenes/marketing/**` only, **because** each library is the boring incumbent within its specific niche (tsparticles for 2D particles, three.js for 3D since 2010, paper-design for declarative WebGL shaders), the three are complementary not competing, the shared marketing-scope policy (ESLint boundary, lazy mount, reduced-motion, WebGL context budget) is identical for all three so a single umbrella with sub-options eliminates 80% duplication that previously existed across 3 AgDRs (per Tip 5 in agdr-template.md: shared policy → single umbrella). 0 tokens.

### 1. Install (per use case)

```bash
# Particles
pnpm add @tsparticles/react @tsparticles/slim
# 3D
pnpm add three @react-three/fiber @react-three/drei
pnpm add -D @types/three
# Shader backgrounds
pnpm add @paper-design/shaders-react
```

### 2. ESLint scope boundary

```ts
// eslint.config.ts
{
 files: ['apps/web/src/**/*.{ts,tsx}'],
 ignores: ['apps/web/src/scenes/marketing/**'],
 rules: {
 'no-restricted-imports': ['error', {
 patterns: [
 { group: ['@tsparticles/*'] },
 { group: ['three', 'three/*'] },
 { group: ['@react-three/*'] },
 { group: ['@paper-design/shaders-react', '@paper-design/shaders-react/*'] },
 ],
 }],
 },
}
```

### 3. Shared lazy-graphics hook

```tsx
// apps/web/src/scenes/marketing/components/_lazy-graphics.tsx
import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '@/hooks/use-reduced-motion';

export function useLazyGraphics(): { ref: React.RefObject<HTMLDivElement>; visible: boolean; reducedMotion: boolean } {
 const reducedMotion = useReducedMotion();
 const ref = useRef<HTMLDivElement>(null);
 const [visible, setVisible] = useState(false);

 useEffect(() => {
 if (reducedMotion || !ref.current) return;
 const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) setVisible(true); }, { threshold: 0.1 });
 obs.observe(ref.current);
 return () => obs.disconnect();
 }, [reducedMotion]);

 return { ref, visible, reducedMotion };
}
```

### 4. Library-specific implementations

Each library has its specific implementation pattern documented (see code samples in original AgDRs prior to merge). Key invariants:

- **tsparticles**: `loadSlim` only (NOT `loadFull`); ESLint scope; `useLazyGraphics`; reduced-motion → CSS gradient fallback
- **three.js / R3F**: `<Canvas shadows={false}>` default; GLTF served from `/public/models/*.glb`; ESLint scope; `useLazyGraphics`; reduced-motion → static `<img>` fallback
- **paper-design shaders**: named component imports (`<Gradient>`, `<Noise>`, etc.); `speed={0}` on reduced-motion (NOT unmount); ESLint scope; `useLazyGraphics`

### 5. WebGL context budget

```
Per page section: 1 shader background (paper-design) + 1 R3F canvas = 2 WebGL contexts
Per page total: stay well below Chrome's 16-context limit
```

### 6. CI enforcement

Lighthouse TBT budget per AgDR-0142 + AgDR-0130 catches continuous-compositing regressions. ESLint scope rule blocks misuse outside marketing.

### 7. Trip wires (per library)

- **`canvas-confetti`** for one-shot confetti within marketing scope (lighter than tsparticles for single-effect)
- **`@react-three/postprocessing`** for bloom / DOF in 3D scenes
- **`@react-three/xr`** for WebXR / AR
- **drei `<shaderMaterial>`** for custom GLSL beyond paper-design preset library
- **Mica-style large-area subtle tint** (Windows 11 pattern) NOT permitted by default; AgDR revision required

## Consequences

### Cost

All three libraries MIT = **€0/mo**. Zero new vendor.

### Anti-patterns explicitly forbidden

- Any of the three libraries imported outside `/scenes/marketing/**`
- `loadFull` instead of `loadSlim` for tsparticles
- Raw `three.js` instead of `@react-three/fiber`
- GLTF bundled via Vite import (must be `/public/models/`)
- Mounting graphics without `prefers-reduced-motion` check (a11y)
- More than ~6 simultaneous WebGL contexts per page (approach Chrome 16 limit)
- @splinetool/react-spline (CDN lock-in)
- Bespoke canvas / WebGL implementations
- 3 separate AgDRs for these libraries (merged here)

### Token budget

McKinley innovation tokens spent: **0**. Each library is the boring incumbent within its niche; scope-restriction-to-marketing eliminates the previous 1-token tsparticles spend; the merge itself reduces corpus complexity.

## Baseline & Deviations

**Baseline:** [None applicable](N/A) — **Accessed:** 2026-05-12
**Alignment:** N/A

**Justification:** Paved-road umbrella policy that scopes three independent libraries (tsparticles, three.js via R3F, paper-design shaders) to `/scenes/marketing/**` and layers a shared lazy-mount + reduced-motion + WebGL-context budget discipline on top. Each underlying library has its own vendor documentation, but the umbrella decision itself — surface boundary, ESLint enforcement, four-tier glass/graphics policy — is an internal paved-road convention with no upstream baseline to align against. Per-library alignment is captured by the trip wires (`loadSlim` for tsparticles, R3F over raw three.js, named paper-design components) inside the umbrella body.

## Artifacts

- ESLint config: `eslint.config.ts` (no-restricted-imports patterns)
- Shared hook: `apps/web/src/scenes/marketing/components/_lazy-graphics.tsx`
- tsparticles consumer: `apps/web/src/scenes/marketing/components/particles-background.tsx`
- three.js consumer: `apps/web/src/scenes/marketing/components/hero-3d.tsx`
- paper-design consumer: `apps/web/src/scenes/marketing/components/shader-background.tsx`
- GLTF assets: `apps/web/public/models/*.glb`
- Cross-references: AgDR-0142 (Lighthouse TBT), AgDR-0141 (a11y reduced-motion), AgDR-0130 (perf budgets)

External sources:

- [tsParticles/tsParticles](https://github.com/tsParticles/tsParticles)
- [mrdoob/three.js](https://github.com/mrdoob/three.js)
- [pmndrs/react-three-fiber](https://github.com/pmndrs/react-three-fiber)
- [pmndrs/drei](https://github.com/pmndrs/drei)
- [paper-design/shaders](https://github.com/paper-design/shaders)
- [WebGL context limit (Chrome 16/page)](https://chromium.googlesource.com/chromium/src/+/main/third_party/blink/renderer/modules/webgl/webgl_rendering_context_base.cc)
- [WCAG 2.2 — `prefers-reduced-motion`](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion)
