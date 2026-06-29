---
id: AgDR-0060
timestamp: 2026-05-07T16:30:00Z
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

# `react-grid-layout` as the drag-resize dashboard grid library

> In the context of a React paved-road needing a drag-resize dashboard grid, where react-grid-layout is React dashboard grid library with mature drag-resize, I decided react-grid-layout as drag-resize dashboard grid, to achieve mature widget layout UX, accepting react-grid-layout's all-items-in-DOM rendering without built-in virtualization.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **`react-grid-layout` v2.2 (MIT)** | MIT; ~1.1M weekly dl; org-backed; responsive breakpoints; serializable layouts; first-class TS types; OLS production; 0 tokens | `editMode` toggle required for interactive widgets; renders all items in DOM (virtualize >~30 widgets) |
| `Gridstack.js` (`gridstack`) | Feature-rich; drag/resize/float | jQuery-based core; React wrapper is community workaround; imperative event model |
| `Muuri` | Smooth animations; drag+filter+sort | LGPL-2.1 (copyleft risk proprietary SaaS) |
| `react-mosaic` | MIT; tiling window manager | Wrong abstraction for dashboard grids; no `{x,y,w,h}` serializable layout |
| `react-draggable` + `react-resizable` raw | Low-level primitives (same as rgl internals) | No grid snapping / collision / breakpoints — reimplements react-grid-layout |
| `@dnd-kit/core` alone | Already adopted per AgDR-0058 | No 2D grid layout / rowHeight / resize handles — 600+ LOC to reach parity |
| Custom CSS Grid + drag | No dep | 600+ LOC collision detection + breakpoint serialization |

## Decision

Adopt **`react-grid-layout` v2.2.x** as the canonical drag-resize dashboard grid library **because** it is the only MIT-licensed React-native grid layout library at production scale (>1M weekly downloads) that ships responsive breakpoints, 2D collision detection, resize handles, and serializable JSON layout state — all requirements for a configurable B2B SaaS dashboard. No viable MIT competitor exists at this maturity level. 0 tokens.

### 1. Install

```bash
pnpm add react-grid-layout
# v2 ships first-class TypeScript types (no @types/react-grid-layout needed) and bundles
# react-resizable — including its resize-handle CSS — transitively, so no separate install.
```

### 2. Zod layout schema (validate before persist and on load)

```ts
// apps/web/src/lib/dashboard-layout.schema.ts
import { z } from 'zod';

export const LayoutItemSchema = z.object({
 i: z.string(), // widget identifier
 x: z.number().int().min(0),
 y: z.number().int().min(0),
 w: z.number().int().min(1),
 h: z.number().int().min(1),
 minW: z.number().int().optional(),
 minH: z.number().int().optional(),
});

export const DashboardLayoutSchema = z.object({
 version: z.number().int().default(1),
 layouts: z.object({
 lg: z.array(LayoutItemSchema),
 md: z.array(LayoutItemSchema),
 sm: z.array(LayoutItemSchema),
 }),
});

export type DashboardLayout = z.infer<typeof DashboardLayoutSchema>;
```

### 3. Responsive grid component with editMode

```tsx
// apps/web/src/components/dashboard/dashboard-grid.tsx
import 'react-grid-layout/css/styles.css'; // v2 bundles react-resizable's handle CSS — single import
import { ResponsiveGridLayout, useContainerWidth } from 'react-grid-layout';
import type { Layout, ResponsiveLayouts } from 'react-grid-layout';
import { useDebouncedCallback } from 'use-debounce';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api-client';

// Tailwind v4 breakpoints
const BREAKPOINTS = { lg: 1024, md: 768, sm: 640 };
const COLS = { lg: 12, md: 8, sm: 4 };

interface DashboardGridProps {
  layouts: ResponsiveLayouts;
  editMode: boolean;
  children: React.ReactNode;
}

export function DashboardGrid({ layouts, editMode, children }: DashboardGridProps) {
  const queryClient = useQueryClient();
  // v2 no longer auto-measures width: the WidthProvider HOC is replaced by useContainerWidth.
  const { width, containerRef, mounted } = useContainerWidth({ initialWidth: 1024 });

  const persistLayout = useMutation({
    mutationFn: (next: ResponsiveLayouts) => api.put('/dashboard/layout', { layouts: next }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['dashboard-layout'] }),
  });

  const onLayoutChange = useDebouncedCallback((_layout: Layout, allLayouts: ResponsiveLayouts) => {
    persistLayout.mutate(allLayouts);
  }, 500);

  return (
    <div ref={containerRef}>
      {mounted && (
        <ResponsiveGridLayout
          width={width} // required in v2
          layouts={layouts}
          breakpoints={BREAKPOINTS}
          cols={COLS}
          rowHeight={80}
          dragConfig={{ enabled: editMode, handle: '.drag-handle' }}
          resizeConfig={{ enabled: editMode }}
          onLayoutChange={onLayoutChange}
        >
          {children}
        </ResponsiveGridLayout>
      )}
    </div>
  );
}
```

> **v1 → v2 migration note:** v2 dropped width auto-measurement — replace the `WidthProvider(Responsive)` HOC with the `useContainerWidth` hook (attach its `containerRef` to a wrapper and gate render on `mounted`), pass the required `width` prop, and fold the flat `isDraggable` / `isResizable` / `draggableHandle` props into the `dragConfig` / `resizeConfig` objects. The legacy `WidthProvider` flow remains importable from `react-grid-layout/legacy` for incremental migration.

### 4. Widget wrapper with drag handle

```tsx
// apps/web/src/components/dashboard/dashboard-widget.tsx
interface DashboardWidgetProps {
 children: React.ReactNode;
 title: string;
 editMode: boolean;
}

export function DashboardWidget({ children, title, editMode }: DashboardWidgetProps) {
 return (
 <div className="rounded-lg border bg-card overflow-hidden h-full">
 <div className={editMode ? 'drag-handle flex items-center px-3 py-2 border-b cursor-grab' : 'flex items-center px-3 py-2 border-b'}>
 <span className="text-sm font-medium">{title}</span>
 </div>
 <div className="p-3 h-[calc(100%-2.5rem)] overflow-auto">
 {children}
 </div>
 </div>
 );
}
```

### 5. Layout load with validation + unknown widget strip

```ts
// apps/web/src/scenes/dashboard/use-dashboard-layout.ts
import { useQuery } from '@tanstack/react-query';
import { DashboardLayoutSchema } from '@/lib/dashboard-layout.schema';
import { KNOWN_WIDGET_IDS } from '@/scenes/dashboard/widget-registry';

export function useDashboardLayout() {
 return useQuery({
 queryKey: ['dashboard-layout'],
 queryFn: async () => {
 const raw = await api.get('/dashboard/layout');
 const parsed = DashboardLayoutSchema.parse(raw);
 // Strip unknown widget IDs (removed widgets from old layout versions)
 const strip = (items: typeof parsed.layouts.lg) =>
 items.filter((item) => KNOWN_WIDGET_IDS.has(item.i));
 return {
...parsed,
 layouts: {
 lg: strip(parsed.layouts.lg),
 md: strip(parsed.layouts.md),
 sm: strip(parsed.layouts.sm),
 },
 };
 },
 });
}
```

### 6. CSS overrides (Tailwind v4 `@layer`)

```css
/* apps/web/src/index.css — after @import 'tailwindcss' */
@layer components {
.react-grid-item.react-grid-placeholder {
 @apply bg-primary/20 rounded-lg;
 }
.react-resizable-handle {
 @apply opacity-0;
 }
.react-grid-item:hover.react-resizable-handle {
 @apply opacity-100;
 }
.drag-handle {
 @apply select-none;
 }
}
```

### 7. Trip wires documented

- **Layout schema migration**: when widget types change, increment `version` in `DashboardLayoutSchema`; add a migration function `migrateLayout(raw, targetVersion)` in `dashboard-layout.schema.ts` before the Zod parse step; run migration on load, persist migrated layout immediately
- **Virtualization** trip wire: if the dashboard exceeds ~30 widgets, `react-grid-layout` renders all items in DOM simultaneously; evaluate `react-virtual` (TanStack Virtual per [AgDR-0063](AgDR-0063-tanstack-react-virtual-as-list-virtualization.md)) for visible-only rendering at that scale
- **`@dnd-kit` interaction**: if widgets themselves contain sortable lists (e.g., a "tasks" widget with sortable task items), use @dnd-kit inside the widget content area; react-grid-layout's drag sensor uses `draggableHandle` to prevent conflict — ensure the handle class does not overlap with @dnd-kit's sensor targets

## Consequences

### Cost

react-grid-layout MIT + react-resizable MIT = **€0/mo**. Zero new vendor. OLS production validated.

### Anti-patterns explicitly forbidden

- `<GridLayout>` (fixed-width, non-responsive) instead of `<ResponsiveGridLayout>` (breakpoint-aware)
- Always-on `dragConfig.enabled` / `resizeConfig.enabled` without an `editMode` gate (pointer capture breaks widget interactivity)
- Missing the `react-grid-layout/css/styles.css` import (invisible handles, layout artifacts — the resize-handle CSS is bundled in it as of v2, no separate `react-resizable/css` import)
- Persisting layout to `localStorage` only for authenticated users (layout lost on device change)
- Calling server mutation on every `onLayoutChange` without debounce (60 fps × server calls)
- Loading layout without Zod validation (stale/corrupted JSONB crashes `<ResponsiveGridLayout>`)
- Loading layout without unknown `i` strip (removed widgets cause React key errors)
- `Gridstack.js` (jQuery-based core, imperative)
- `Muuri` (LGPL-2.1 copyleft risk)
- Custom CSS Grid + drag (600+ LOC without battle-tested collision detection)

### Token budget

McKinley innovation tokens spent: **0**. react-grid-layout is the MIT boring incumbent for React drag-resize dashboard grids, ~1.1M weekly downloads, OLS production validated.

## Baseline & Deviations

**Baseline:** [react-grid-layout README + Responsive usage docs](https://github.com/react-grid-layout/react-grid-layout) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260515095518/https://github.com/react-grid-layout/react-grid-layout
**SourceTier:** community-repo
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Component variant | Both `<GridLayout>` and `<ResponsiveGridLayout>` documented as valid entry points | Mandatory `<ResponsiveGridLayout>` with Tailwind-aligned breakpoints (`lg/md/sm` mapped to 1024/768/640) | B2B SaaS dashboards span devices; consistency with Tailwind v4 default breakpoints |
| Layout persistence | README leaves persistence strategy to the integrator | Server-side via TanStack Query debounced PUT to PostgreSQL JSONB + Zod schema validation on load + unknown-`i` strip | Authenticated B2B users expect layout to follow account across devices; Zod prevents corrupted state from crashing UI |
| Drag interaction model | Always-on drag/resize is the default example | Gated behind explicit `editMode` toggle via `dragConfig.enabled` / `resizeConfig.enabled`; `dragConfig.handle` confines pointer capture | Always-on drag breaks interactive widget content (charts, inputs); UX consistent with Notion/Grafana edit modes |
| Styling | Default CSS shipped by library (v2 bundles react-resizable's handle styles) | Imports `react-grid-layout/css/styles.css` then overrides `.react-grid-*` / `.react-resizable-handle` via Tailwind `@layer components` | Match shadcn/Tailwind tokens; reveal resize handles only on hover |

## Artifacts

- Layout Zod schema: `apps/web/src/lib/dashboard-layout.schema.ts`
- Grid component: `apps/web/src/components/dashboard/dashboard-grid.tsx`
- Widget wrapper: `apps/web/src/components/dashboard/dashboard-widget.tsx`
- Layout query hook: `apps/web/src/scenes/dashboard/use-dashboard-layout.ts`
- CSS overrides: `apps/web/src/index.css` (`@layer components.react-grid-*`)
- Backend: `apps/api/src/modules/dashboard/dashboard-layout.controller.ts` (PUT `/dashboard/layout` → Prisma JSONB column on `User` or `DashboardConfig` table)

External sources:

- [react-grid-layout/react-grid-layout — GitHub (MIT)](https://github.com/react-grid-layout/react-grid-layout)
- [react-grid-layout on npm (v2.2.x)](https://www.npmjs.com/package/react-grid-layout)
- [react-grid-layout — Responsive usage docs](https://github.com/react-grid-layout/react-grid-layout#responsive-usage)
- [Gridstack.js — jQuery-based core (not React-native)](https://github.com/gridstack/gridstack.js)
- [Muuri — LGPL-2.1 license](https://github.com/haltu/muuri/blob/master/LICENSE.md)
- [use-debounce — debounce hook for React](https://github.com/xnimorz/use-debounce)
