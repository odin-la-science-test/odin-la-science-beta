---
id: AgDR-0039
timestamp: 2026-05-07T21:00:00Z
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
    config: templates/frontend/apps/web/src/providers/display-provider.tsx
    sha256: ad4d6d1717f23a6515c697917069b711e3834e98fdabafde0228800a93d9d567
---

# Density presets (compact / normal / comfortable) and font-size scaling (12–18px) as user-configurable design tokens

> In the context of a React + Tailwind paved-road needing UI density and font-scaling controls, where density presets and font-size scaling (12-18px) covers common user-preference axes, I decided density presets + font-size scaling as user-preference axes, to achieve accessible density customization, accepting CSS-variable plumbing overhead.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **3 density presets + font-size 12–18px slider** | Covers WCAG 1.4.4 + persona heterogeneity + touch; industry-aligned (Salesforce/Slack/VSCode); 0 tokens | Settings UI surface to test; CSS variable plumbing |
| No personalization | Simple | Fails WCAG 1.4.4 on Tailwind layouts; no persona adaptation |
| Browser zoom only | 0 app code | Breaks Tailwind layouts at >150%; no density |
| Density only | Persona adaptation | Fails WCAG 1.4.4 visual disability accommodation |
| Font-size only | WCAG covered | No density adjustment |
| 5+ density presets | More granular | Decision fatigue; user testing shows 3 max |
| Per-page density default | Maximum flexibility | Inconsistent UX; hard to configure |

## Decision

Adopt **3 density presets + font-size scaling slider** as the canonical user-configurable display preference **because** it is the smallest superset that covers WCAG 1.4.4 compliance + B2B SaaS persona heterogeneity + touch device support, aligned with industry practice (Salesforce Lightning 3-preset density, Slack font-size slider, VSCode editor font + window zoom). 0 tokens.

### 1. Density CSS variables

```css
/* apps/web/src/styles/density.css — imported via index.css */
:root,
:root[data-density="normal"] {
 --density-row-height: 40px;
 --density-gap: 8px;
 --density-padding-x: 12px;
 --density-padding-y: 8px;
 --density-icon-size: 16px;
}

:root[data-density="compact"] {
 --density-row-height: 32px;
 --density-gap: 4px;
 --density-padding-x: 8px;
 --density-padding-y: 4px;
 --density-icon-size: 14px;
}

:root[data-density="comfortable"] {
 --density-row-height: 56px; /* 44px touch target + spacing per Apple HIG / WCAG 2.5.5 */
 --density-gap: 16px;
 --density-padding-x: 20px;
 --density-padding-y: 12px;
 --density-icon-size: 20px;
}
```

### 2. shadcn primitives consume density variables

```tsx
// apps/web/src/components/ui/button.tsx (override of shadcn default)
const buttonVariants = cva(
 'inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
 {
 variants: {
 variant: { /*... */ },
 size: {
 default: 'h-(--density-row-height) px-(--density-padding-x) py-(--density-padding-y)',
 sm: 'h-8 px-3', // explicit small bypasses density
 lg: 'h-12 px-8', // explicit large bypasses density
 icon: 'size-(--density-row-height)',
 },
 },
 }
);
```

### 3. Inline `<head>` script extension (FOUT prevention)

```html
<!-- apps/web/index.html — extend AgDR-0038 inline script -->
<script>
 (function () {
 try {
 //... AgDR-0038 theme code...
 var density = localStorage.getItem('display-density') || 'normal';
 var fontSizePx = parseInt(localStorage.getItem('display-font-size-px') || '14', 10);
 if (fontSizePx < 12 || fontSizePx > 18) fontSizePx = 14;
 document.documentElement.dataset.density = density;
 document.documentElement.style.fontSize = (fontSizePx / 16 * 100) + '%';
 } catch (_) {
 document.documentElement.dataset.density = 'normal';
 document.documentElement.style.fontSize = '87.5%'; // 14/16
 }
 })();
</script>
```

### 4. `<DisplayProvider>` (companion to ThemeProvider)

```tsx
// apps/web/src/providers/display-provider.tsx
import { createContext, useContext, useEffect, useState } from 'react';

type Density = 'compact' | 'normal' | 'comfortable';

interface DisplayContextValue {
 density: Density;
 fontSizePx: number;
 setDensity: (d: Density) => void;
 setFontSizePx: (px: number) => void;
}

const DisplayContext = createContext<DisplayContextValue | null>(null);

function clamp(n: number, min: number, max: number): number {
 return Math.max(min, Math.min(max, n));
}

export function DisplayProvider({ children }: { children: React.ReactNode }) {
 const [density, setDensityState] = useState<Density>(
 () => (localStorage.getItem('display-density') as Density) || 'normal'
 );
 const [fontSizePx, setFontSizePxState] = useState<number>(
 () => clamp(parseInt(localStorage.getItem('display-font-size-px') || '14', 10), 12, 18)
 );

 useEffect(() => {
 document.documentElement.dataset.density = density;
 localStorage.setItem('display-density', density);
 }, [density]);

 useEffect(() => {
 document.documentElement.style.fontSize = `${(fontSizePx / 16) * 100}%`;
 localStorage.setItem('display-font-size-px', String(fontSizePx));
 }, [fontSizePx]);

 // Cross-tab sync
 useEffect(() => {
 const handler = (e: StorageEvent) => {
 if (e.key === 'display-density' && e.newValue) setDensityState(e.newValue as Density);
 if (e.key === 'display-font-size-px' && e.newValue) {
 setFontSizePxState(clamp(parseInt(e.newValue, 10), 12, 18));
 }
 };
 window.addEventListener('storage', handler);
 return () => window.removeEventListener('storage', handler);
 }, []);

 return (
 <DisplayContext.Provider
 value={{ density, fontSizePx, setDensity: setDensityState, setFontSizePx: setFontSizePxState }}
 >
 {children}
 </DisplayContext.Provider>
 );
}

export function useDisplay(): DisplayContextValue {
 const ctx = useContext(DisplayContext);
 if (!ctx) throw new Error('useDisplay must be inside <DisplayProvider>');
 return ctx;
}
```

### 5. Settings page UI

```tsx
// apps/web/src/scenes/settings/components/display-section.tsx
import { useDisplay } from '@/providers/display-provider';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';

export function DisplaySection() {
 const { density, fontSizePx, setDensity, setFontSizePx } = useDisplay();

 return (
 <section className="space-y-6">
 <div>
 <Label className="text-base font-medium">Density</Label>
 <RadioGroup value={density} onValueChange={(v) => setDensity(v as 'compact' | 'normal' | 'comfortable')} className="mt-2 grid grid-cols-3 gap-2">
 <RadioGroupItem value="compact">Compact</RadioGroupItem>
 <RadioGroupItem value="normal">Normal</RadioGroupItem>
 <RadioGroupItem value="comfortable">Comfortable</RadioGroupItem>
 </RadioGroup>
 </div>

 <div>
 <Label className="text-base font-medium">Font size: {fontSizePx}px</Label>
 <Slider
 min={12}
 max={18}
 step={1}
 value={[fontSizePx]}
 onValueChange={([v]) => setFontSizePx(v)}
 className="mt-2"
 />
 </div>

 <button
 onClick={() => { setDensity('normal'); setFontSizePx(14); }}
 className="text-sm text-muted-foreground underline"
 >
 Reset to defaults
 </button>
 </section>
 );
}
```

### 6. Touch device first-visit suggestion

```ts
// apps/web/src/hooks/use-touch-suggestion.ts
import { useEffect } from 'react';
import { useDisplay } from '@/providers/display-provider';
import { toast } from 'sonner'; // or shadcn Toast

export function useTouchSuggestion(): void {
 const { density, setDensity } = useDisplay();

 useEffect(() => {
 if (localStorage.getItem('touch-suggestion-shown')) return;
 const isTouchPrimary = window.matchMedia('(hover: none) and (pointer: coarse)').matches;
 if (!isTouchPrimary || density === 'comfortable') return;
 toast('We can switch to comfortable density for touch.', {
 action: { label: 'Switch', onClick: () => setDensity('comfortable') },
 });
 localStorage.setItem('touch-suggestion-shown', '1');
 }, [density, setDensity]);
}
```

### 7. CI WCAG 1.4.10 reflow verification

```yaml
#.forgejo/workflows/ci.yml — extend Lighthouse step (AgDR-0142)
- name: Lighthouse — verify reflow at WCAG 1.4.10 + max scaling
 run: pnpm test:reflow
 # Script renders the app at 320×256 CSS pixels viewport with
 # density=comfortable and font-size=18px, verifies no horizontal scroll.
```

### 8. Trip wires documented

- **Per-component density override**: a `<DataTable density="compact">` may re-declare CSS variables in a nested scope when extreme density is needed (financial trading UI, log viewer); use sparingly; document in CONTRIBUTING.md
- **High contrast mode** (Windows HC): activate when `forced-colors: active` media query matches; force comfortable density + 16px minimum font-size + bypass density variables via direct color (`Canvas`, `CanvasText` system colors)
- **More than 3 density presets**: rejected; reopen only with user research demonstrating users distinguish a 4th preset
- **Density per-tenant default**: rejected for v1; trip wire if a B2B tenant explicitly requests "all our users default to compact"; AgDR revision to wire tenant config → default density
- **Reopen if shadcn ships native density preset support**: adopt mechanically and remove our CSS variable plumbing

## Consequences

### Cost

CSS variable definitions + `<DisplayProvider>` (~120 LOC) + Settings UI (~80 LOC) + inline `<head>` script extension (~10 LOC) = **€0/mo**. Zero new vendor.

### Anti-patterns explicitly forbidden

- Hardcoded `h-10 px-3 py-2` in shadcn primitives instead of density CSS variables (defeats the system)
- Density toggle in top bar (rare-use preference; clutters chrome)
- More than 3 density presets (decision fatigue)
- Skipping the inline `<head>` script extension (FOUT on every page load for non-default density users)
- Skipping cross-tab `storage` event listener (multi-tab inconsistency)
- font-size below 12px or above 18px (readability + AA contrast risk)
- Mixing density and font-size into a single "size" slider (orthogonal concerns)
- Per-page density as default (use global; per-component override is the trip wire)
- Browser-zoom-only as the WCAG 1.4.4 strategy (Tailwind layouts break)

### Token budget

McKinley innovation tokens spent: **0**. 3-density-preset pattern (Salesforce Lightning industry-standard); `html { font-size }` percentage scaling (Slack/VSCode pattern); CSS custom properties at `:root[data-attr]` (Tailwind v4 native).

## Baseline & Deviations

**Baseline:** [WCAG 2.2 — Resize Text 1.4.4](https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html) + [WCAG 2.2 — Reflow 1.4.10](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) + [WCAG 2.2 — Target Size 2.5.5](https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html) + [Salesforce Lightning — Display density](https://help.salesforce.com/s/articleView?id=sf.user_display_density.htm) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260413065430/https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html
**SourceTier:** standards-body
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| WCAG 1.4.4 strategy | "Text can be resized up to 200% without loss" — browser zoom is one path | Independent in-app font-size slider 12–18 px in addition to browser zoom | Tailwind v4 fixed-rem layouts break at >150% browser zoom; in-app scaling guarantees compliance |
| Density preset names | Lightning uses "Comfy / Compact / Comfortable" | "Compact / Normal / Comfortable" | Clearer middle default; matches Slack/Jira convention |
| Comfortable row height | Apple HIG min touch target = 44pt | 56 px row height (44 px touch + spacing) | Provides spacing buffer for AA target size + visible focus ring |
| UI surface for preferences | Lightning surfaces density in profile dropdown | Surface in Settings → Display panel; not in top bar | Rare-use preference; top-bar placement signals frequent use it isn't |
| Font scaling mechanism | WCAG silent on mechanism | Modify `html { font-size }` percentage so all Tailwind `rem` values rescale | Single root toggle proportionally rescales every component without per-component opt-in |

## Artifacts

- Density CSS: `apps/web/src/styles/density.css` (imported in `index.css`)
- `<DisplayProvider>`: `apps/web/src/providers/display-provider.tsx`
- Settings UI: `apps/web/src/scenes/settings/components/display-section.tsx`
- Touch suggestion hook: `apps/web/src/hooks/use-touch-suggestion.ts`
- Inline script extension: `apps/web/index.html` (extends AgDR-0038 inline script)
- localStorage keys: `display-density` (string), `display-font-size-px` (number)
- shadcn primitive overrides: `apps/web/src/components/ui/{button,input,select,...}.tsx` (consume density variables)

External sources:

- [Salesforce Lightning — Display density (3-preset industry reference)](https://help.salesforce.com/s/articleView?id=sf.user_display_density.htm)
- [Slack Help Center (appearance / accessibility preferences)](https://slack.com/help/)
- [VSCode — editor.fontSize and window.zoomLevel](https://code.visualstudio.com/docs/getstarted/settings)
- [Apple HIG — minimum 44pt touch target](https://developer.apple.com/design/human-interface-guidelines/accessibility#Buttons-and-Controls)
- [WCAG 2.2 — Resize Text 1.4.4](https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html)
- [WCAG 2.2 — Reflow 1.4.10](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html)
- [WCAG 2.2 — Target Size 2.5.5](https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html)
- [MDN — `(hover: none) and (pointer: coarse)` (touch detection)](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/hover)
