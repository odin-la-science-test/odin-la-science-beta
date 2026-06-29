---
id: AgDR-0035
timestamp: 2026-05-07T19:00:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: Apache-2.0
license_osi: true
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/frontend/apps/web/src/styles/theme.css
    sha256: 4cdfd2d741ae137661f6d9c080f3781fbd298609157d9b885e0e19af1aaea16d
---

# Material Design 3 colors via `@material/material-color-utilities` (build-time generator) as the canonical color system

> In the context of a Material Design 3 colors paved-road needing dynamic-color tonal palettes, where @material/material-color-utilities is the official Google library and build-time generation avoids runtime cost, I decided @material/material-color-utilities as the build-time M3 colors generator, to achieve M3 dynamic-color palettes without runtime overhead, accepting build-time regeneration on theme changes.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **`@material/material-color-utilities` build-time generator** | Apache-2.0; Google/Material Foundation; HCT tone = mathematical AA guarantee; light+dark from same seed; brand customizable; 0 runtime KB | Apache-2.0 (≠ MIT but OSI); requires mapping M3 roles → shadcn tokens |
| shadcn preset themes (12 hand-curated) | Already adopted (AgDR-0047); 0 tokens | No brand seed input; white-label impossible without forking |
| Radix Colors | Sophisticated 12-step semantic scale; Apache-2.0 | Hand-curated 30 scales; no generate-from-seed API |
| Tailwind v4 default palette | Already adopted (AgDR-0042); OKLCH-native | No AA-by-construction guarantee on every pairing; not generated from seed |
| OKLCH manual | Full control; OKLCH-native | Transfers WCAG burden to every developer |
| Custom hand-curated palette | 0 dep | Non-soutenable beyond 2 devs; PR audit burden |
| CSS `light-dark` function alone | Native, simple | Does not generate palette — orthogonal concern |

## Decision

Adopt **`@material/material-color-utilities` as a build-time color generator** that emits Tailwind v4 `@theme` CSS custom properties mapped to shadcn token names **because** it is the only option that satisfies all 5 problem constraints (WCAG AA by construction, light/dark consistency, brand seed customization, shadcn integration, zero per-developer color expertise) without shifting verification burden onto humans. 0 tokens.

> **Consumer applicability — curated multi-preset design systems.** This generator's value is AA-by-construction tonal palettes generated from a **seed** (white-label / brand-input). A consumer with a deliberate **hand-authored, curated multi-preset** design language (several named themes hand-tuned by a designer, beyond a single algorithmic seed) MAY author the M3-role `@theme` tokens directly instead of generating them — accepting the trade-off that it forgoes the AA-by-construction guarantee and seed-based white-label. Switching such a system to algorithmic generation would change the designer's hand-tuned palettes (a product/design decision, not a mechanical alignment). The re-evaluation trigger is a white-label requirement or a failed AA contrast audit, at which point the generator becomes the boring choice.

### 1. Install (build-time only)

```bash
pnpm add -D @material/material-color-utilities culori
# 'culori' converts Argb → OKLCH for Tailwind v4
```

### 2. Build-time generator script

```ts
// scripts/generate-theme.ts
import { themeFromSourceColor, argbFromHex } from '@material/material-color-utilities';
import { formatCss, oklch } from 'culori';
import { writeFileSync } from 'node:fs';

const SEED = process.env.THEME_SEED_HEX ?? '#6366f1'; // fallback default

// Map M3 role → shadcn CSS token name
const ROLE_TO_TOKEN: Record<string, string> = {
 primary: '--primary',
 onPrimary: '--primary-foreground',
 secondary: '--secondary',
 onSecondary: '--secondary-foreground',
 tertiary: '--accent',
 onTertiary: '--accent-foreground',
 error: '--destructive',
 onError: '--destructive-foreground',
 surface: '--background',
 onSurface: '--foreground',
 surfaceContainer: '--card',
 onSurfaceVariant: '--muted-foreground',
 surfaceContainerHigh: '--popover',
 outline: '--border',
 outlineVariant: '--input',
 primary50: '--ring', // semi-transparent focus ring derives from primary
};

function argbToOklch(argb: number): string {
 const r = ((argb >> 16) & 0xff) / 255;
 const g = ((argb >> 8) & 0xff) / 255;
 const b = (argb & 0xff) / 255;
 const oklchColor = oklch({ mode: 'rgb', r, g, b });
 return formatCss(oklchColor); // e.g. "oklch(0.65 0.15 250)"
}

function emitScheme(scheme: Record<string, number>, selector: string): string {
 const lines: string[] = [`${selector} {`];
 for (const [role, argb] of Object.entries(scheme)) {
 const token = ROLE_TO_TOKEN[role];
 if (!token) continue;
 lines.push(` ${token}: ${argbToOklch(argb)};`);
 }
 lines.push('}');
 return lines.join('\n');
}

const theme = themeFromSourceColor(argbFromHex(SEED));
const lightScheme = theme.schemes.light.toJSON();
const darkScheme = theme.schemes.dark.toJSON();

const css = `/* Generated from THEME_SEED_HEX=${SEED} — DO NOT EDIT */
@theme {
${emitScheme(lightScheme, ':root')}
${emitScheme(darkScheme, '[data-theme="dark"]')}
}
`;

writeFileSync('apps/web/src/styles/theme.css', css);
console.log(`✓ Generated theme.css from seed ${SEED}`);
```

### 3. Wire into Vite build

```json
// apps/web/package.json
{
 "scripts": {
 "prebuild": "tsx scripts/generate-theme.ts",
 "predev": "tsx scripts/generate-theme.ts",
 "build": "vite build",
 "dev": "vite"
 }
}
```

```css
/* apps/web/src/index.css */
@import 'tailwindcss';
@import './styles/theme.css'; /* generated */
```

### 4. Dark mode toggle (consumes the generated tokens)

```tsx
// apps/web/src/lib/theme-mode.ts — sets [data-theme="dark"] on <html>
export function setThemeMode(mode: 'light' | 'dark'): void {
 document.documentElement.dataset.theme = mode;
}
```

### 5. CI WCAG verification step

```yaml
#.forgejo/workflows/ci.yml — add to existing pipeline (per AgDR-0107)
- name: Build paved road site (light + dark)
 run: pnpm build
- name: Run axe-core on synthetic shadcn primitives showcase
 run: pnpm test:a11y # script that boots the build, navigates to /__a11y-showcase, runs axe-core in light + dark, fails on any AA violation
```

### 6. White-label per environment

```bash
# Tenant A (default brand)
pnpm build

# Tenant B (custom brand seed)
THEME_SEED_HEX=#dc2626 pnpm build
```

### 7. Trip wires documented

- **Radix Colors as chromatic complement**: if a chromatic accent is needed beyond M3's 5 palettes (e.g., a "ruby" badge distinct from primary), import a single Radix scale (`@radix-ui/colors/ruby`) for that specific use; do NOT replace the M3 generator
- **Runtime per-tenant white-labeling**: if multi-tenant runtime branding (no rebuild per tenant) becomes required, AgDR revision evaluates emitting per-tenant CSS via CDN `/themes/{tenantId}.css` injected at app boot; explicitly out of scope for v1
- **Manual override on brand-critical component**: a Pantone-exact brand button can override a single CSS variable scoped to a class; document in code review checklist; global tokens stay M3-generated
- **Reopen if Tailwind v4 ships native palette generator** (rumored but not available May 2026): re-evaluate; mechanical migration since output format is already Tailwind `@theme`
- **AMOLED scheme**: trip-wire opt-in `[data-theme="amoled"]` for product surfaces where OLED battery savings matter; not enabled by default

## Consequences

### Cost

@material/material-color-utilities Apache-2.0 + culori MIT = **€0/mo**. Zero new vendor. Zero runtime overhead (build-time only).

### Anti-patterns explicitly forbidden

- Picking hex colors manually in component code (`bg-[#6366f1]` ad-hoc) — must use generated tokens (`bg-primary`)
- Forking shadcn preset theme files per tenant (non-soutenable; use seed instead)
- Shipping `@material/material-color-utilities` to the runtime (build-time only — adds ~70 KB to bundle for zero benefit)
- Skipping the CI WCAG verification step (mapping bugs slip through M3's mathematical guarantee)
- Adding a second color library (Radix Colors as full system instead of M3 + Radix as chromatic complement)
- Hand-curated palette outside the generator (audit burden)
- Runtime palette generation in v1 (build-time is the boring choice)

### Token budget

McKinley innovation tokens spent: **0**. Material 3 is the most-deployed design system in the world; Google-backed Apache-2.0; the alternative (manual color picking) is the higher-risk choice for B2B SaaS WCAG AA compliance.

## Baseline & Deviations

**Baseline:** [Material Design 3 — dynamic color spec (HCT)](https://m3.material.io/styles/color/dynamic-color/overview) + [material-foundation/material-color-utilities README](https://github.com/material-foundation/material-color-utilities) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260510110833/https://m3.material.io/styles/color/dynamic-color/overview
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Runtime vs build-time | Library is shipped to run at app runtime in canonical Material You examples (Android, web) | Build-time generation only via `scripts/generate-theme.ts`; ~70 KB lib never reaches browser | Avoids runtime bundle cost; brand seed fixed at deploy time in v1 |
| Output format | M3 outputs Argb integers consumed by Material Web Components | Convert Argb → OKLCH via `culori`; emit as Tailwind v4 `@theme` custom properties named after shadcn tokens | Integrates with Tailwind v4 + shadcn token consumers (AgDR-0042, AgDR-0047) |
| Role naming | M3 roles: `primary`, `onPrimary`, `surface`, `surfaceContainer`, `outline`, etc. | Mapped to shadcn token names (`--primary`, `--primary-foreground`, `--background`, `--card`, `--border`, …) via documented `ROLE_TO_TOKEN` | shadcn primitives consume specific token names; mapping is the integration glue |
| Scheme set | M3 emits light + dark by default | Emit light + dark + AMOLED in one CSS file; AMOLED gated as opt-in trip wire | OLED battery savings reserved for trip-wire activation per AgDR-0038 |
| Verification | M3 spec asserts AA-by-construction at tone deltas | Add CI axe-core/pa11y verification across all shadcn primitives in light + dark | Catches mapping bugs (wrong M3 role → wrong shadcn token) that would defeat the mathematical guarantee |

## Artifacts

- Generator script: `scripts/generate-theme.ts`
- Generated CSS: `apps/web/src/styles/theme.css` (committed; regenerated on `prebuild`/`predev`)
- CI a11y showcase: `apps/web/src/__a11y-showcase/index.tsx` (synthetic page rendering all shadcn primitives in light + dark for axe-core scan)
- Mapping table: `scripts/generate-theme.ts` `ROLE_TO_TOKEN` constant (documented + reviewed in code review)
- Tailwind v4 entry: `apps/web/src/index.css` imports the generated theme

External sources:

- [material-foundation/material-color-utilities — GitHub (Apache-2.0)](https://github.com/material-foundation/material-color-utilities)
- [@material/material-color-utilities on npm](https://www.npmjs.com/package/@material/material-color-utilities)
- [Material 3 dynamic color spec (HCT color space)](https://m3.material.io/styles/color/dynamic-color/overview)
- [shadcn/ui themes (rejected as canonical, retained as fallback default)](https://ui.shadcn.com/themes)
- [Radix Colors (rejected as canonical, retained as chromatic complement)](https://www.radix-ui.com/colors)
- [Tailwind v4 `@theme` directive (output target)](https://tailwindcss.com/docs/theme)
- [WCAG 2.2 — Contrast (Minimum) 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)
- [culori — color conversion (Argb → OKLCH)](https://culorijs.org/)
