---
id: AgDR-0058
timestamp: 2026-05-07T16:00:00Z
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

# `@dnd-kit` v6 (`core` + `sortable` + `utilities`) as the canonical drag-and-drop library — distinct from animation stack

> In the context of a React paved-road needing drag-and-drop, where @dnd-kit v6 with core + sortable + utilities is React DnD library, I decided @dnd-kit v6 as drag-and-drop library, to achieve modern accessible DnD, accepting @dnd-kit's smaller community vs older react-dnd.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **`@dnd-kit` v6 (core + sortable + utilities)** | A11y baseline (keyboard + SR); modular tree-shakable; nested tree support; OLS prod-validated; 0 tokens | None for our context |
| `@dnd-kit/react` v0.4.0 (April 2026) | Newer, redesigned event system | Pre-1.0; event-system iterating; React 19 type fixes in flux |
| `react-beautiful-dnd` (Atlassian) | Once de-facto | **Archived Aug 2025**, npm-deprecated, last release 2022 |
| `@hello-pangea/dnd` | Maintained rbd fork, good a11y | Lists-only, no nested tree primitive |
| Pragmatic dnd (Atlassian successor) | Performant, framework-agnostic | Lower-level API; smaller React ecosystem of recipes |
| `react-dnd` | Mature pre-2020 | React 19 unresolved (#3655); HTML5 backend bad mobile/a11y |
| `sortablejs` / `react-sortablejs` | Vanilla port | No keyboard sensor, no SR announcements; fails WCAG AA |
| HTML5 native API | Zero deps | Zero a11y; disqualified for functional dnd |
| shadcn-extension wrappers | Tailwind-aligned | Not in canonical shadcn registry; low adoption |

## Decision

Adopt the following dnd stack (paved road v1) **because** dnd-kit v6 is the only library that ships keyboard sensor + screen-reader announcements out-of-the-box (WCAG 2.2 AA per AgDR-0141), supports the four use cases (sortable, cross-list kanban, nested tree, composable with native file-drop), is production-validated at OLS scale, and stays within already-committed ecosystems (0 token, 0 new vendor).

### 1. Install (already in OLS pattern)

```bash
pnpm add @dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities
```

### 2. Sortable list pattern

```tsx
import { DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors, closestCenter } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { useTranslation } from 'react-i18next';
import { useMutation, useQueryClient } from '@tanstack/react-query';

export function SortableTaskList({ tasks }: { tasks: Task[] }) {
 const { t } = useTranslation();
 const qc = useQueryClient();

 const sensors = useSensors(
 useSensor(PointerSensor),
 useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
 );

 const reorderMutation = useMutation({
 mutationFn: (orderedIds: string[]) => api.tasks.reorder({ orderedIds }),
 onMutate: async (orderedIds) => {
 await qc.cancelQueries({ queryKey: ['tasks'] });
 const prev = qc.getQueryData(['tasks']);
 qc.setQueryData(['tasks'], (old: Task[]) => orderedIds.map(id => old.find(t => t.id === id)!));
 return { prev };
 },
 onError: (_err, _vars, ctx) => qc.setQueryData(['tasks'], ctx?.prev),
 onSettled: () => qc.invalidateQueries({ queryKey: ['tasks'] }),
 });

 return (
 <DndContext
 sensors={sensors}
 collisionDetection={closestCenter}
 accessibility={{
 announcements: {
 onDragStart: ({ active }) => t('dnd.pickedUp', { item: active.id }),
 onDragOver: ({ active, over }) => over ? t('dnd.movedOver', { item: active.id, target: over.id }) : '',
 onDragEnd: ({ active, over }) => over ? t('dnd.droppedOn', { item: active.id, target: over.id }) : t('dnd.droppedOutside', { item: active.id }),
 onDragCancel: ({ active }) => t('dnd.cancelled', { item: active.id }),
 },
 }}
 onDragEnd={(event) => {
 const { active, over } = event;
 if (!over || active.id === over.id) return;
 const oldIndex = tasks.findIndex(t => t.id === active.id);
 const newIndex = tasks.findIndex(t => t.id === over.id);
 const reordered = arrayMove(tasks, oldIndex, newIndex);
 reorderMutation.mutate(reordered.map(t => t.id));
 }}
 >
 <SortableContext items={tasks.map(t => t.id)} strategy={verticalListSortingStrategy}>
 {tasks.map(task => <SortableTaskRow key={task.id} task={task} />)}
 </SortableContext>
 </DndContext>
 );
}
```

### 3. i18n keys (per AgDR-0051)

```json
{
 "dnd": {
 "pickedUp": "Picked up item {{item}}",
 "movedOver": "Item {{item}} moved over {{target}}",
 "droppedOn": "Item {{item}} dropped on {{target}}",
 "droppedOutside": "Item {{item}} dropped outside the list",
 "cancelled": "Drag cancelled for item {{item}}"
 }
}
```

### 4. Strategy per use case

| Use case | SortableContext strategy |
|---|---|
| Vertical list (rows) | `verticalListSortingStrategy` |
| Horizontal list (kanban columns header) | `horizontalListSortingStrategy` |
| Grid layout | `rectSortingStrategy` |
| Cross-list kanban | Multiple `SortableContext` inside one `DndContext` |
| Nested tree | `verticalListSortingStrategy` + custom collision detection per dndkit tree example |

### 5. Trip wires documented

- **Reopen decision** when `@dnd-kit/react` ships stable v1.0 with documented v6→v1 migration guide (NOT before — pre-1.0 is innovation token sink)
- **`react-dropzone` separate AgDR** when file-upload drop zone use case emerges (HTML5 native for file-drop is fine; do NOT pull dnd-kit for file upload)
- **Benchmark virtualization combo** (`@tanstack/react-virtual` per OLS + dnd-kit) before committing to >10k-row sortable; hello-pangea claims 60fps@10k items, dnd-kit needs careful integration
- **Fallback `@hello-pangea/dnd`** if dnd-kit archives or stalls patch releases >6 months (mechanical migration, lists-only — accept loss of nested-tree feature at that point)

## Consequences

### Cost

dnd-kit MIT = **€0/mo**. Zero new vendor.

### Anti-patterns explicitly forbidden

- Adopting `@dnd-kit/react` v0.4.0 in paved road v1 (pre-1.0 stability)
- Adopting `react-beautiful-dnd` (archived Aug 2025)
- Adopting HTML5 native API for functional dnd (sortable/kanban/tree) — zero a11y
- Skipping `KeyboardSensor` (must be in `useSensors` for WCAG AA)
- Default English-only `accessibility.announcements` in i18n app (must route through react-i18next per AgDR-0051)
- Local-only state mutation on drop without TanStack Query mutation (no persistence)
- Default `rectSortingStrategy` for vertical/horizontal lists (must be explicit per use case)
- Adopting `sortablejs` / `react-sortablejs` (no a11y)

### Token budget

McKinley innovation tokens spent: **0**. dnd-kit v6 in OLS production = transitively validated; React + TypeScript + Tailwind already committed.

## Baseline & Deviations

**Baseline:** [dnd-kit documentation](https://dndkit.com/) + [clauderic/dnd-kit GitHub](https://github.com/clauderic/dnd-kit) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260515135643/https://dndkit.com/
**SourceTier:** vendor-docs
**Alignment:** Full

**Verified aspects:**
- **`@dnd-kit/core` v6 + `@dnd-kit/sortable` v10 + `@dnd-kit/utilities` v3** stable line — matches dnd-kit released stable versions; `@dnd-kit/react` v0.4.0 pre-1.0 line intentionally avoided
- **`<DndContext>` with `KeyboardSensor` + `PointerSensor`** via `useSensors` — matches dndkit.com a11y baseline verbatim "keyboard sensor + screen-reader announcements out of the box"
- **`sortableKeyboardCoordinates` coordinate getter** for the `KeyboardSensor` — matches dnd-kit Sortable preset documented integration with arrow-key navigation
- **`<SortableContext strategy={verticalListSortingStrategy}>`** (or `horizontalListSortingStrategy`) explicit per use case — matches dnd-kit Sortable docs guidance to pick strategy per layout
- **`accessibility.announcements` prop** with localized strings via react-i18next per AgDR-0051 — matches dnd-kit a11y docs documented announcement override mechanism
- **`closestCenter` collision detection** for vertical/horizontal lists — matches dnd-kit collision-detection docs default for sortable list scenarios

## Artifacts

- DnD primitives consumed in: `apps/web/src/scenes/<feature>/components/sortable-*.tsx` (per AgDR-0046 scenes pattern)
- i18n keys: `apps/web/src/i18n/locales/{en,fr}/dnd.json` (per AgDR-0051)
- Mutation pattern: `apps/web/src/scenes/<feature>/api/use-reorder-*.ts` (TanStack Query per AgDR-0049)
- Playwright a11y test: `apps/web/e2e/sortable-keyboard.spec.ts` (per AgDR-0115: tab to handle, arrow keys to move, assert SR announcement live region updated)

External sources:

- [clauderic/dnd-kit GitHub repo (active, 1436+ commits)](https://github.com/clauderic/dnd-kit)
- [dnd-kit releases (v6.x stable, @dnd-kit/react v0.4.0 separate line)](https://github.com/clauderic/dnd-kit/releases)
- [dndkit.com docs (a11y baseline)](https://dndkit.com/)
- [atlassian/react-beautiful-dnd (archived August 2025)](https://github.com/atlassian/react-beautiful-dnd)
- [@hello-pangea/dnd (community rbd fork)](https://github.com/hello-pangea/dnd)
- [Atlassian Pragmatic drag and drop](https://atlassian.design/components/pragmatic-drag-and-drop/about)
- [react-dnd React 19 unresolved issue #3655](https://github.com/react-dnd/react-dnd/issues/3655)
- [SortableJS](https://github.com/SortableJS/Sortable)
- [shadcn/ui components index (no sortable/dnd primitive)](https://ui.shadcn.com/docs/components)
- [WCAG 2.2 — Pointer Gestures (2.5.1)](https://www.w3.org/WAI/WCAG22/Understanding/pointer-gestures.html)
