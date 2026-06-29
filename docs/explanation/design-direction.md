# Design Direction — OLS

Professional SaaS style. Subtle, elegant, clean. No flashy effects.

## Colour system

**Source of truth**: Material Design 3 (HCT algorithm via `@material/material-color-utilities`). Each theme is generated from a single seed colour — zero invented colours, WCAG AA contrast mathematically guaranteed.

**7 families**: Odin (`#78767b` neutral), Rose (`#e93d82`), Jade (`#29a383`), Ocean (`#0088cc`), Amber (`#f59e0b`), Coral (`#e54d2e`), Slate (`#64748b`).

**4 brightness modes**: Dark, Dim, Light, Onyx (AMOLED). Each family x each mode = 28 presets.

**Gradient**: body AND surfaces use the same M3 tokens (primary→secondary→tertiary) at different tones per layer. `background-attachment: fixed` for a continuous viewport-wide gradient. The HUE changes, LIGHTNESS is constant per layer → M3 contrasts guaranteed.

**3 intensity levels** (`data-intensity` on `<html>`):

- **Vivid** (default) — full gradient primary→secondary→tertiary, all M3 hues visible.
- **Subtle** — neutral→primary gradient only. The background starts from the theme's neutral colour and ends on the primary hue. Result: a touch of colour without saturating the screen.
- **Neutral** — entirely neutral gradient, quasi-monochrome. No colour hue in the backgrounds.

**Odin = neutral**: grey seed, primary/tertiary quasi-identical → invisible gradient. Colours come only from platform accents (Atlas violet, Lab emerald).

## Visual identity

**Munin Atlas** (catalog + Atlas modules):

- Primary: violet `hsl(262, 70%, 60%)`
- Accent: purple `hsl(280, 70%, 50%)`

**Hugin Lab** (catalog + Lab modules):

- Primary: emerald `hsl(160, 65%, 45%)`
- Accent: teal `hsl(160, 70%, 55%)`

**System** (Settings, Profile, Home, Workspace):

- Accent: neutral `hsl(var(--foreground))` — no module colour
- In the shell (tab bar, status bar, etc.): neutral elements (muted/foreground), no coloured stripe

Dark mode first.

## Visual style (OLS choices)

- Fine borders (1px, `border/30-50` opacity)
- Glass effects via the **utility tiers** (see `apps/web/CONVENTIONS.md` for the tier tables)
- Minimal shadows
- Smooth transitions (300ms ease-out)
- Animations present but subtle

## Why this system

### M3 as foundation

Using Material Design 3 as a colour engine (not as a complete design system) guarantees:

- WCAG AA contrasts without manual calculation — the HCT algorithm handles it
- Automatic consistency across 28 presets (7 families x 4 modes) — zero maintenance
- Independence from Tailwind/shadcn presets — we generate our own tokens

### Glass design

The choice of glassmorphism for overlays and interactive components (and not for the layout) creates a clear visual hierarchy:

- **Layout** = solid (M3 surfaces with gradient) → stability, permanent visual anchors
- **Overlays** = glass (semi-transparent + blur) → light, temporary, clearly superimposed
- **Content** = `bg-card` → readable, neutral

### Accent = state, not decoration

Limiting the accent colour to states (selected, active, in progress) keeps the interface subtle and readable. If the accent is everywhere, it no longer means anything. This is what differentiates a "pro SaaS" design from a "colourful startup app" design.

### Segmented chips vs colour

Selection chips use a segmented style (solid background vs. plain text) rather than different colours for each state. Reason: colours are reserved for scientific classifications (Gram, morphology) where visual domain conventions exist. For everything else, the selected/unselected distinction is sufficient.
