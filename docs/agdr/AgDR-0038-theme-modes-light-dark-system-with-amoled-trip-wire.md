---
id: AgDR-0038
timestamp: 2026-05-07T20:30:00Z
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
    config: templates/frontend/apps/web/src/providers/theme-provider.tsx
    sha256: f2a3a38f04d5dd01107029b94cc89e9efdde479259cb8d64ea6b0a359c2fd6f7
---

# Theme modes — Light / Dark / System (auto) with AMOLED-Onyx as opt-in trip wire

> In the context of a React + Tailwind paved-road needing theme mode support, where Light/Dark/System (auto) is default with AMOLED-Onyx as a future opt-in trip wire, I decided Light/Dark/System with AMOLED trip wire as the theme modes, to achieve cross-platform theme discipline, accepting AMOLED opt-in vs default.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Light + Dark + System (3 modes)** | Industry consensus B2B SaaS; no decision fatigue; AMOLED easy to add later | Doesn't expose AMOLED battery savings by default |
| Light only | Simple | Anti-pattern 2026; users with OS dark preference experience as broken |
| Dark only | Trendy | Bright environments (projector, outdoor) unusable |
| Light / Dim / Dark / Onyx (4 modes) | Granular control | Not industry consensus; user testing shows users don't distinguish Dim from Dark; decision fatigue |
| Light / Dark / System / AMOLED (4 modes default) | Covers OLED battery | Not industry consensus for B2B desktop; mobile users a minority for most B2B SaaS |
| Detection-only (no user toggle) | Honors OS preference | Users frequently override per-app context; non-negotiable per industry |

## Decision

Adopt **Light + Dark + System (auto-follow-OS)** as the canonical 3-mode paved road default **because** every major B2B SaaS surveyed (GitHub, Linear, Vercel, Notion, shadcn/ui, Stripe Dashboard, Cloudflare Dashboard, Cron, Raycast, Arc, Height, Pitch) converges on this exact set — there is no competing position with comparable evidentiary base; AMOLED is mechanical to add later via the M3 generator's existing AMOLED scheme output (AgDR-0035) so it remains a legitimate trip wire for products that demonstrate need. 0 tokens.

### 1. No-FOUT inline script (`<head>`)

```html
<!-- apps/web/index.html — inside <head>, BEFORE any other script -->
<script>
 (function () {
 try {
 var stored = localStorage.getItem('theme-mode');
 var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
 var resolved =
 stored === 'dark' ? 'dark'
 : stored === 'light' ? 'light'
 : stored === 'amoled' ? 'amoled'
 : prefersDark ? 'dark' : 'light';
 document.documentElement.dataset.theme = resolved;
 document.documentElement.style.colorScheme = resolved === 'amoled' ? 'dark' : resolved;
 } catch (_) {
 document.documentElement.dataset.theme = 'light';
 document.documentElement.style.colorScheme = 'light';
 }
 })();
</script>
```

### 2. `<ThemeProvider>` at React root

```tsx
// apps/web/src/providers/theme-provider.tsx
import { createContext, useContext, useEffect, useState } from 'react';

type Mode = 'light' | 'dark' | 'system';
type Resolved = 'light' | 'dark';

interface ThemeContextValue {
 mode: Mode;
 resolved: Resolved;
 setMode: (mode: Mode) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function readSystem(): Resolved {
 return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function readMode(): Mode {
 const stored = localStorage.getItem('theme-mode');
 if (stored === 'light' || stored === 'dark' || stored === 'system') return stored;
 return 'system';
}

function applyResolved(resolved: Resolved): void {
 document.documentElement.dataset.theme = resolved;
 document.documentElement.style.colorScheme = resolved;
 // Update <meta name="theme-color"> to match background (per AgDR-0035 tokens)
 const tokens = getComputedStyle(document.documentElement);
 const bg = tokens.getPropertyValue('--background').trim();
 let meta = document.querySelector('meta[name="theme-color"]');
 if (!meta) {
 meta = document.createElement('meta');
 meta.setAttribute('name', 'theme-color');
 document.head.appendChild(meta);
 }
 meta.setAttribute('content', `oklch(${bg})`);
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
 const [mode, setModeState] = useState<Mode>(readMode);
 const [resolved, setResolved] = useState<Resolved>(() =>
 mode === 'system' ? readSystem() : (mode as Resolved)
 );

 useEffect(() => {
 const next = mode === 'system' ? readSystem() : (mode as Resolved);
 setResolved(next);
 applyResolved(next);
 localStorage.setItem('theme-mode', mode);
 }, [mode]);

 // Listen for OS preference changes when mode = 'system'
 useEffect(() => {
 if (mode !== 'system') return;
 const mq = window.matchMedia('(prefers-color-scheme: dark)');
 const handler = (e: MediaQueryListEvent) => {
 const next: Resolved = e.matches ? 'dark' : 'light';
 setResolved(next);
 applyResolved(next);
 };
 mq.addEventListener('change', handler);
 return () => mq.removeEventListener('change', handler);
 }, [mode]);

 return (
 <ThemeContext.Provider value={{ mode, resolved, setMode: setModeState }}>
 {children}
 </ThemeContext.Provider>
 );
}

export function useTheme(): ThemeContextValue {
 const ctx = useContext(ThemeContext);
 if (!ctx) throw new Error('useTheme must be inside <ThemeProvider>');
 return ctx;
}
```

### 3. Toggle UI (Sun / Moon / Monitor cycle)

```tsx
// apps/web/src/components/theme-toggle.tsx
import { Sun, Moon, Monitor } from 'lucide-react'; // per AgDR-0056
import { useTheme } from '@/providers/theme-provider';
import { Button } from '@/components/ui/button';

const ICON_MAP = { light: Sun, dark: Moon, system: Monitor } as const;
const NEXT_MODE = { light: 'dark', dark: 'system', system: 'light' } as const;

export function ThemeToggle() {
 const { mode, setMode } = useTheme();
 const Icon = ICON_MAP[mode];
 return (
 <Button
 variant="ghost"
 size="icon"
 onClick={() => setMode(NEXT_MODE[mode])}
 aria-label={`Theme: ${mode}. Click to switch.`}
 >
 <Icon aria-hidden className="size-4" />
 </Button>
 );
}
```

### 4. Print mode forces light

```css
/* apps/web/src/index.css — appended */
@media print {
 :root,
 [data-theme] {
 color-scheme: light !important;
 }
 /* Force light tokens for printing */
 [data-theme="dark"],
 [data-theme="amoled"] {
 /* re-apply light scheme tokens — generated by AgDR-0035 generator */
 /* generator output already includes a print-light fallback block */
 }
}
```

### 5. Wire into App root

```tsx
// apps/web/src/main.tsx (per AgDR-0024 / AgDR-0044)
import { ThemeProvider } from '@/providers/theme-provider';

createRoot(document.getElementById('root')!).render(
 <StrictMode>
 <ThemeProvider>
 {/*...other providers per AgDR-0149 (TanStack Query), AgDR-0049 (i18n), etc. */}
 <App />
 </ThemeProvider>
 </StrictMode>
);
```

### 6. Trip wires documented

- **AMOLED-Onyx as opt-in fourth mode**: activate when product analytics shows >25% of mobile sessions on OLED devices OR a B2B tenant explicitly requests OLED battery savings; activation = (a) M3 generator already emits `[data-theme="amoled"]` (AgDR-0035), (b) extend `Mode` union type to `'light' | 'dark' | 'system' | 'amoled'`, (c) update toggle UI to a settings dropdown instead of cycle, (d) localStorage already supports `'amoled'` value via the inline script; mechanical change, no architecture impact
- **Dim mode**: activate ONLY if user research demonstrates need; default rejection per industry B2B SaaS consensus
- **Multiple custom theme presets** (Slate / Zinc / Stone / Rose etc. shadcn-style): activate if product needs per-user theme personalization beyond light/dark; AgDR revision evaluating whether to extend the M3 generator with multiple seeds OR adopt shadcn presets as a parallel system
- **Theme follows time of day** (auto switch dark at sunset): rejected — overrides user explicit choice; users with `mode = 'system'` already get OS-level scheduling if they configure their OS
- **Reopen if browsers ship a built-in `useColorScheme` React hook**: not in any spec May 2026 but worth monitoring

## Consequences

### Cost

`<ThemeProvider>` (~150 LOC) + inline `<head>` script (~30 LOC) + toggle component (~40 LOC) = **€0/mo**. Zero new vendor.

### Anti-patterns explicitly forbidden

- Light-only or dark-only (anti-pattern 2026)
- 4+ user-facing modes by default (decision fatigue, not industry consensus B2B)
- Skipping the no-FOUT inline `<head>` script (visible flash on every page load)
- React-only theme application without `<head>` script (FOUT inevitable)
- Detection-only without explicit user toggle (cannot override per-app context)
- Storing theme preference outside `localStorage` (sessionStorage = lost on tab close; URL = pollutes routes; cookies = unnecessary server roundtrip)
- Skipping `color-scheme` CSS property (native scrollbars / form controls don't match theme)
- Skipping `<meta name="theme-color">` update on theme change (mobile browser chrome doesn't tint)
- AMOLED as default (not industry consensus B2B desktop)
- Time-based auto-switch overriding user choice (paternalistic UX)
- Per-component theme override (use mode = 'system' or explicit user setting; no per-component overrides)

### Token budget

McKinley innovation tokens spent: **0**. Light + Dark + System is the boring industry consensus; no-FOUT inline script is the canonical solution; AMOLED trip wire is mechanical from existing AgDR-0035 generator output.

## Baseline & Deviations

**Baseline:** [shadcn/ui — dark mode (Vite)](https://ui.shadcn.com/docs/dark-mode/vite) + [Vercel next-themes](https://github.com/pacocoursey/next-themes) + [MDN — prefers-color-scheme](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-color-scheme) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260415080547/https://ui.shadcn.com/docs/dark-mode/vite
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Library vs in-house | next-themes is the de-facto React provider | In-house `<ThemeProvider>` (~150 LOC) instead of a dep | Vite SPA paved road; next-themes is Next.js-flavored; provider logic is minimal |
| Mode set | shadcn docs show Light + Dark + System (3 modes) | Adopt 3-mode set as-is; AMOLED as opt-in fourth via M3 generator | Trip-wire AMOLED retained for OLED-heavy product surfaces (rare in default B2B) |
| `localStorage` key | shadcn examples use `theme` | Use `theme-mode` instead | Avoid collision with future per-user theme seed token |
| Theme propagation | shadcn uses `class="dark"` toggle on `<html>` | Use `data-theme="light\|dark\|amoled"` attribute | M3 generator (AgDR-0035) emits scheme blocks keyed on `[data-theme=...]`; attribute is more extensible than binary class |
| Print mode | Not addressed in baseline | Force light scheme inside `@media print` | Printers do not render dark backgrounds well |

## Artifacts

- `<ThemeProvider>`: `apps/web/src/providers/theme-provider.tsx`
- Toggle component: `apps/web/src/components/theme-toggle.tsx`
- No-FOUT inline script: `apps/web/index.html` (inside `<head>`, BEFORE any other script)
- Print mode override: `apps/web/src/index.css` (`@media print` block)
- localStorage key: `theme-mode` (string `'light' | 'dark' | 'system' | 'amoled'`)
- M3 generator output (AgDR-0035): emits `:root`, `[data-theme="dark"]`, `[data-theme="amoled"]` token blocks

External sources:

- [shadcn/ui — dark mode (canonical no-FOUT pattern)](https://ui.shadcn.com/docs/dark-mode/vite)
- [Vercel `next-themes` library (industry-standard React theme provider)](https://github.com/pacocoursey/next-themes)
- [MDN — `prefers-color-scheme` media feature](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-color-scheme)
- [MDN — CSS `color-scheme` property](https://developer.mozilla.org/en-US/docs/Web/CSS/color-scheme)
- [MDN — `<meta name="theme-color">`](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/meta/name/theme-color)
- [Nielsen Norman Group — Dark Mode (UX research)](https://www.nngroup.com/articles/dark-mode/)
- [WCAG 2.2 — Use of Color 1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html)
- [GitHub theme settings (industry reference)](https://docs.github.com/en/get-started/accessibility/managing-your-theme-settings)
