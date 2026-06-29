---
id: AgDR-0203
timestamp: 2026-05-29T02:00:00Z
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
  - subject: code
    mechanism: checklist
    invocation: manual
    checklist: fragments/checklists/lucide-react-plus-custom-svg-dual-channel-icon-system.md
---

# Icon system — Lucide React for shell/module icons (`DynamicIcon` lazy-load) + custom SVG channel for branded items (`public/module-icons/*.svg`), forbid manual `string → component` registries

> In the context of multi-module SaaS shells facing icon-system architecture, I decided Lucide React (tree-shakable + `dynamicIconImports`) for shell + custom SVG channel for branded hub cards + ESLint forbid manual icon maps, accepting two channels to learn.

## Context

- Any multi-module SaaS shell needs **two distinct icon needs**:
  1. **Generic UI icons** for shell chrome, menus, status, actions (~500 icons for a typical app) — must tree-shake, must lazy-load when chosen dynamically by config strings.
  2. **Branded/distinctive icons** for hub cards, marketing surfaces, per-module identity (~10-50 custom SVGs per app) — custom designs not in any library.
- Conflating the two (e.g. shoving custom SVGs into the icon library or shoving every brand asset into Lucide) is a known anti-pattern: bundle bloat (1000 unused icons shipped), design inflexibility (you can't replicate a custom illustration in a stroke-icon family).
- Industry baseline:
  - **Lucide** ([lucide.dev](https://lucide.dev/guide/packages/lucide-react)) — *"tree-shakable"*, *"Only the icons you import are included in your final bundle"*. Fork of Feather, ~1400+ icons, ISC-licensed, the de-facto SaaS icon library (used by shadcn/ui, Linear, Vercel, Coolify, Plausible, …).
  - **Lucide `dynamicIconImports`** — companion export that ships icon names → lazy import map for runtime-selected icons (matches the "module declares icon name as string config" pattern at scale).
  - **shadcn/ui** ([shadcn](https://ui.shadcn.com/)) — defaults to Lucide React; *"Add Lucide icons"* is the standard recipe.
  - **Custom SVG channel** — every product with branding has custom illustrations alongside the icon library (Figma, Notion, Linear all do this). The integration question is *how* to ship them: inline JSX (bundle bloat), `<img src>` (works, simple), or React lazy-imported components.
- The paved road has no AgDR on icon system. Confirmed gap via `grep -i "lucide|svg|icon.system|dynamicIcon" docs/agdr/`. Adjacent: [AgDR-0047](AgDR-0047-shadcn-ui-base-ui-as-component-pattern.md) shadcn (which implies Lucide by inheritance) — but no explicit Lucide decision yet.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **A — Lucide React (named imports + `dynamicIconImports` for runtime-named icons) for shell/module icons + custom SVG channel (`public/module-icons/*.svg` via `<img>` or React lazy) for branded hub cards + ESLint forbid manual `string → component` icon registries (chosen)** | Lucide is canonical (shadcn-default, 1400+ icons, ISC, tree-shakable); `dynamicIconImports` solves the "ModuleDefinition declares `icon: 'flask-conical'` as a string" problem without bundling all 1400; custom SVG channel kept separate = each channel optimised; ESLint enforcement prevents the "developer reinvents a manual map every PR" failure mode; two-channel clarity (icon vs brand asset) is the textbook SaaS architecture | Two channels to learn (devs need to know when to use which); custom SVG channel needs build-time optimisation (SVGO + sprite-sheet or per-file static asset); naming consistency between channels (icon `flask-conical` vs custom `flask-conical-hub.svg`) requires discipline |
| B — Single SVG sprite-sheet (combine Lucide + custom into one inline SVG sprite at build time) | One asset to ship | Loses Lucide tree-shaking (the whole sprite ships even if 5 icons used); sprite-sheet generation is build-step bespoke; loses Lucide's stroke / size / colour props |
| C — Inline JSX icons (each icon manually authored as a React component) | Maximum control | Maintenance disaster at 500+ icons; loses Lucide's curated stroke consistency; reinvents the library |
| D — Material Symbols / Heroicons / Phosphor instead of Lucide | Each is competent | Lucide has the widest SaaS adoption (shadcn-defaulted); Material Symbols leans Google-aesthetic; Heroicons leans Tailwind-aesthetic; Lucide is neutral. Trip-wire (e) if the OLS aesthetic shifts |
| E — Icon library + every icon imported manually (no `DynamicIcon`) | Tree-shaking is mechanical | Doesn't work for "module declares icon as string in its definition"; every module addition requires a static import edit somewhere; defeats the registry pattern |
| F — Allow developers to maintain manual `{ 'flask-conical': FlaskConical, ... }` maps | Familiar | Maintenance burden (every new icon requires editing the central map); contributors invent their own per-module maps → fragmentation; defeats the point of the library. ESLint should forbid |

## Decision

Chosen: **Option A — Lucide React + custom SVG channel + ESLint forbid manual icon maps**, because:

1. **Lucide is the canonical SaaS icon library**: ~1400 icons, ISC-licensed, tree-shakable, shadcn-default ([shadcn/ui](https://ui.shadcn.com/)). It's the boring choice.

2. **`dynamicIconImports` solves the "string-typed icon" problem**: when a `ModuleDefinition` (or any config) declares `icon: 'flask-conical'` as a string, naive static imports require knowing every icon at build time. `dynamicIconImports` ships a lazy import map keyed by icon name — picks only the icons actually used at runtime. Eliminates the temptation to maintain a manual `{ 'flask-conical': FlaskConical }` registry (Option F antipattern).

3. **Two-channel clarity**: Lucide for ~500 generic icons, custom SVG for ~10-50 brand assets. Each channel is optimised for its purpose. The conflation antipatterns (Options B and C) are well-documented.

4. **ESLint forbid manual icon maps** prevents the recurring failure mode: a developer says "I'll just add a quick `string → component` map" → next PR adds another map → cleanup never happens → the codebase grows N inconsistent maps. Lint rule mandates either named import (for static icons) or `<DynamicIcon name={...}>` (for config-passed string).

5. **Composes with [AgDR-0047](AgDR-0047-shadcn-ui-base-ui-as-component-pattern.md) (shadcn/ui)**: shadcn defaults to Lucide; this AgDR makes the implicit explicit and adds the custom SVG channel + lint guardrail.

6. **Boring choice (0 McKinley innovation tokens)**: Lucide is the SaaS-default icon library. Two-channel (icon library + custom SVG) is the universal product-design pattern. Zero invention.

7. **`standard-adoption` synthesis kind**: this AgDR adopts the Lucide stack + the universal two-channel pattern verbatim.

## Consequences

### Canonical contract (tier 3 checklist)

A checklist (`fragments/checklists/lucide-react-plus-custom-svg-dual-channel-icon-system.md`) enumerates the conformance items.

### Two channels

| Channel | Library | Path | Usage |
|---|---|---|---|
| **Generic icons** | `lucide-react` (named imports) + `lucide-react/dynamicIconImports` | (npm package) | Shell chrome, menus, status, action buttons. ~500 icons in a typical app |
| **Branded icons** | Custom SVG | `public/module-icons/*.svg` | Hub cards, marketing surfaces, and **browsing/navigation surfaces** (sidebar lists, tabs, command palette) — per-module brand identity. ~10-50 custom SVGs |

**Surface constraint — only ICON-TINTING surfaces need a single colour.** What matters is **how a surface signals state**, not "hub vs rail":

- A surface that signals state by **recolouring the icon itself** (a VS Code-style tool-rail — opacity on hover, accent on the active item) needs a **single-colour / monochrome** icon so the tint reads. A multi-colour brand SVG must not go there — use a **generic Lucide glyph** or a **monochrome brand variant**. (VS Code: *"icons should use a single color"*, the workbench applies the active colour.)
- A surface that keeps the icon's **own colours** and signals state by a **separate indicator** (a highlight background or accent bar — the **app-switcher** paradigm: Google Workspace, Odoo, Slack) keeps the **full-colour brand icon**: a product's icon is its identity and is not recoloured.

So full-colour brand goes on the hub/marketing, browsing/nav, **and app-switcher rails**; single-colour only on **icon-tinting tool-rails**. A consumer whose left rail is a product app-switcher (not a workbench tool-rail) therefore keeps full-colour product icons there.

### Static vs dynamic import per channel

**Lucide**:
- **Static (named import)** when the icon is known at compile time:
  ```typescript
  import { FlaskConical } from 'lucide-react';
  <FlaskConical />
  ```
- **Dynamic (`DynamicIcon`)** when the icon comes from runtime config (e.g. `ModuleDefinition.icon: 'flask-conical'`):
  ```typescript
  import { DynamicIcon } from '@/components/icons/DynamicIcon';
  <DynamicIcon name={module.icon} />
  // DynamicIcon internally uses lucide-react/dynamicIconImports map + React.lazy
  ```

**Custom SVG**:
- Place file in `public/module-icons/<name>.svg`.
- Render via `<img src={`/module-icons/${moduleKey}.svg`} alt="" />` for simple display.
- Render via React lazy-loaded SVG component for inline interactivity (colour theming, animation).

### ESLint forbid manual registries

ESLint rule (custom or `no-restricted-syntax`) forbids:
- `Record<string, ComponentType>` literals where values are Lucide icons. Force `DynamicIcon` usage instead.
- Manual `switch (iconName)` returning Lucide components. Same reason.

Allowed: per-feature static named imports for icons that ARE compile-time-known.

### Composition with other paved-road AgDRs

- **[AgDR-0047](AgDR-0047-shadcn-ui-base-ui-as-component-pattern.md) (shadcn/ui)** — Lucide is shadcn's default; this AgDR makes it explicit + adds the custom SVG channel + lint guardrail.
- **[AgDR-0046](AgDR-0046-frontend-folder-structure-scenes-pattern-type-based-shared.md) (folder structure)** — `DynamicIcon` lives at `src/components/icons/` shared.
- **[AgDR-0030](AgDR-0030-size-limit-as-bundle-size-budget-tool.md) (size-limit)** — Lucide tree-shaking + `DynamicIcon` lazy loading keep bundle size budget honest.

### Trip-wires

- **(a) Custom SVG growth**: when custom SVGs cross ~50 files, switch to SVG sprite-sheet generation at build time (still per-icon-asset, but bundled as one sprite for HTTP efficiency).
- **(b) Lucide version migration**: Lucide ships periodic icon-name renames (rare but happens). Document a `apps/web/src/lib/icon-aliases.ts` map for backward-compat during version upgrades.
- **(c) `DynamicIcon` bundle inflation**: `dynamicIconImports` ships *all* icon name → import maps, even if only 50 are used at runtime. If the map metadata becomes a bundle-size concern, switch to a build-time codegen that emits only the used icons. Measure first.
- **(d) Stroke / size consistency**: per-product design-system tokens for icon size + stroke width — declared in CSS variables, applied to Lucide via `<DynamicIcon className="icon-size-md" />`.
- **(e) Icon library swap**: if the product's visual identity demands a different library (e.g. Material Symbols for a Google-aesthetic product), the `DynamicIcon` wrapper is the swap point — change one component, propagate. Resist library proliferation (don't mix Lucide + Heroicons + Phosphor in one product).
- **(f) Accessibility**: icons must have `aria-label` or be marked `aria-hidden="true"` when purely decorative. Document in CONVENTIONS.

## Baseline & Deviations

**Baseline:** [Lucide — lucide-react documentation](https://lucide.dev/guide/packages/lucide-react) — **Accessed:** 2026-05-29
**Archived:** https://web.archive.org/web/20260318110020/https://lucide.dev/guide/packages/lucide-react
**SourceTier:** vendor-docs
**Alignment:** Full

**Verified aspects:**
- Tree-shakable named imports per *"Only the icons you import are included in your final bundle"*.
- Dynamic icon import map per Lucide's `dynamicIconImports` API for runtime-selected icons.
- ISC license per Lucide's NPM package metadata.

## Artifacts

- This AgDR
- [Lucide — Guide for lucide-react package](https://lucide.dev/guide/packages/lucide-react) — vendor-docs SourceTier — primary baseline
- [Lucide — Icons catalogue](https://lucide.dev/icons/) — vendor-docs SourceTier — full icon set
- [shadcn/ui — Documentation](https://ui.shadcn.com/) — vendor-docs SourceTier — Lucide as default icon library
- [SVGO — SVG optimiser](https://github.com/svg/svgo) — community-repo SourceTier — custom SVG optimisation pipeline
- [Material Symbols (Google)](https://fonts.google.com/icons) — vendor-docs SourceTier — alternative considered (Option D)
- [Heroicons (Tailwind)](https://heroicons.com/) — vendor-docs SourceTier — alternative considered (Option D)
- Related AgDRs:
  - [AgDR-0030](AgDR-0030-size-limit-as-bundle-size-budget-tool.md) — bundle size budget (tree-shaking + lazy loading hygiene)
  - [AgDR-0042](AgDR-0042-tailwind-as-css-framework.md) — Tailwind (size + colour utility classes for icons)
  - [AgDR-0046](AgDR-0046-frontend-folder-structure-scenes-pattern-type-based-shared.md) — folder structure (`DynamicIcon` location)
  - [AgDR-0047](AgDR-0047-shadcn-ui-base-ui-as-component-pattern.md) — shadcn/ui (Lucide-default inheritance made explicit)
