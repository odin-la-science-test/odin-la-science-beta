<!-- Source: AgDR-0203 -->

- [ ] `lucide-react` is the canonical icon library; declared in package.json (ISC license, tree-shakable per the Lucide docs verbatim _"Only the icons you import are included in your final bundle"_).
- [ ] Static icons use named imports: `import { FlaskConical } from 'lucide-react'`.
- [ ] Runtime-named icons (config strings like `ModuleDefinition.icon: 'flask-conical'`) use `<DynamicIcon name={...}>` wrapping `lucide-react/dynamicIconImports` + `React.lazy`.
- [ ] `DynamicIcon` component lives at `src/components/icons/DynamicIcon.tsx` (per AgDR-0046 folder structure) — single shared point for the dynamic loader.
- [ ] Custom brand SVGs live in `public/module-icons/*.svg` — NOT mixed into the Lucide channel.
- [ ] Custom SVG rendering: `<img src="/module-icons/<name>.svg" />` for simple display; React lazy-loaded SVG component for interactive (themed/animated) needs.
- [ ] All custom SVGs are SVGO-optimised at build time.
- [ ] ESLint rule forbids `Record<string, ComponentType>` literals mapping strings to Lucide components.
- [ ] ESLint rule forbids `switch (iconName)` returning Lucide components.
- [ ] No mix of icon libraries (no `@heroicons/*` or `@material-symbols/*` alongside `lucide-react`) — pick one. Swap is a trip-wire decision per AgDR-0203 (e).
- [ ] Icon size + stroke consistency via per-product CSS variables (e.g. `--icon-size-md`); applied as className on Lucide / `DynamicIcon`.
- [ ] Decorative icons have `aria-hidden="true"`; meaningful icons have `aria-label`.
- [ ] Custom SVG count tracked; trip-wire to sprite-sheet build pipeline when count crosses ~50 files.
- [ ] Bundle size budget (AgDR-0030 size-limit) includes Lucide icons via tree-shaking + `DynamicIcon` lazy import map weight.
- [ ] Lucide version upgrade documented per icon-rename via `lib/icon-aliases.ts` backward-compat map.
