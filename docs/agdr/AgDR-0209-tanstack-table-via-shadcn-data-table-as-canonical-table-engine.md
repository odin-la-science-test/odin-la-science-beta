---
id: AgDR-0209
timestamp: 2026-05-29T12:00:00Z
agent: claude-code
model: claude-opus-4-8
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

# TanStack Table v8 via shadcn/ui Data Table as the canonical table engine

> In the context of a React + shadcn/ui paved-road rendering tabular data, facing hand-rolled-table drift, I decided TanStack Table v8 via shadcn's Data Table recipe as canonical headless table engine, achieving tested sort/filter/pagination with owned markup, accepting a copy-paste wrapper.

## Context

- **Problem:** tabular data (the `table` view-mode of [AgDR-0207](AgDR-0207-view-mode-toggles-table-cards-timeline-kanban-gantt-per-collection-module.md), plus module list/grid screens) needs sorting, filtering, pagination, column visibility, and row selection. Hand-rolling that logic per screen is duplicated, untested, and drifts.
- **Constraint:** must stay inside the committed React + Tailwind + shadcn ecosystem ([AgDR-0047](AgDR-0047-shadcn-ui-base-ui-as-component-pattern.md)), keep WCAG-compatible semantic `<table>` markup, and compose with the already-adopted [AgDR-0063](AgDR-0063-tanstack-react-virtual-as-list-virtualization.md) (`@tanstack/react-virtual`) for large datasets.
- **Current state:** the table logic is hand-rolled (`apps/web/src/components/modules/shared/data-table.tsx`) while `@tanstack/react-query` + `@tanstack/react-virtual` are already dependencies — i.e. the codebase is already inside the TanStack ecosystem but reinvents the table column/sort/filter model.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **TanStack Table v8 via shadcn Data Table** | Headless = 100% markup control + semantic `<table>` a11y; shadcn-endorsed (official recipe); MIT; React 19; composes with `@tanstack/react-virtual` (0063) + `@tanstack/react-query` (already in); 0 new ecosystem | Recipe is copy-paste (you own/maintain the wrapper), not a drop-in `<DataTable>` |
| Hand-rolled table (status quo) | No dependency | Re-implements sort/filter/pagination/column model per screen; untested; drift; the exact maintenance cost McKinley warns about |
| AG Grid Community | Feature-rich datagrid | Enterprise features (grouping, pivot) behind paid AG Grid Enterprise licence; heavy; own styling ecosystem, no shadcn alignment |
| MUI X Data Grid | Polished | MUI/Emotion ecosystem clashes with Tailwind+shadcn; advanced features gated behind paid Pro/Premium tiers |
| react-table v7 (legacy) | Familiar API | Unmaintained — superseded by and renamed to TanStack Table v8 |

## Decision

Chosen: **TanStack Table v8 (`@tanstack/react-table`) consumed via the shadcn/ui Data Table recipe**, because it is the headless table engine shadcn itself builds its Data Table on (*"Powerful table and datagrids built using TanStack Table"*), gives full control over markup for design-system + WCAG-compatible semantic tables, is MIT/free, supports React 19, and adds **no new ecosystem** — the codebase already ships `@tanstack/react-query` and `@tanstack/react-virtual`, so this is the same vendor's table primitive (0 innovation tokens). The hand-rolled `data-table.tsx` is migrated onto it.

### 1. Install per the shadcn recipe

```bash
pnpm dlx shadcn@latest add table   # the <Table/> primitive
pnpm add @tanstack/react-table      # the headless engine
```

The shadcn Data Table is a **guide**, not a packaged component: the `<DataTable>` wrapper is owned code under `apps/web/src/components/**` (editable), driven by a typed `ColumnDef<T>[]`.

### 2. Column model is the single source of truth

```ts
// columns declared once per entity, typed
import type { ColumnDef } from '@tanstack/react-table';

export const columns: ColumnDef<Strain>[] = [
  { accessorKey: 'name', header: 'Name', enableSorting: true },
  { accessorKey: 'collection', header: 'Collection' },
];
```

Sorting / filtering / pagination / visibility / row-selection state come from `useReactTable` core + row models — never re-implemented by hand in feature code.

### 3. Virtualization composes with AgDR-0063

For large datasets, the row model is fed to `@tanstack/react-virtual` (AgDR-0063) rather than a second virtualization library — one TanStack ecosystem, two cooperating primitives.

### 4. Trip wires documented

- **AG Grid Enterprise** only if a screen genuinely needs server-side row grouping / pivot / range-selection that TanStack + shadcn composition cannot express — and only with a scoped AgDR revision + the paid-licence gate (1 token spend), never a global default.

## Consequences

- **Positive:** sort/filter/pagination/column logic is library-tested, not bespoke per screen; one canonical table pattern across all modules; the `table` view-mode of AgDR-0207 has a defined engine.
- **Positive:** zero new ecosystem / 0 innovation tokens — same vendor as `@tanstack/react-query` + `@tanstack/react-virtual`; MIT, €0/mo.
- **Negative / tradeoff:** the shadcn Data Table is a copy-paste recipe — the `<DataTable>` wrapper is owned code that the team maintains (the cost of headless control).
- **Migration debt:** the existing hand-rolled `apps/web/src/components/modules/shared/data-table.tsx` must be migrated onto `useReactTable` (follow-through, tracked separately).

### Anti-patterns explicitly forbidden

- Re-implementing sorting/filtering/pagination by hand in feature components instead of the column model.
- Adding a second table/datagrid library (AG Grid, MUI X) as a general default.
- Adding a second virtualization library instead of composing with `@tanstack/react-virtual` (AgDR-0063).

## Baseline & Deviations

**Baseline:** [shadcn/ui Data Table (built on TanStack Table)](https://ui.shadcn.com/docs/components/data-table) — **Accessed:** 2026-05-29
**Archived:** https://web.archive.org/web/20260119082648/https://ui.shadcn.com/docs/components/data-table
**SourceTier:** vendor-docs
**Alignment:** Full

**Verified aspects:**
- **Engine identity** — shadcn states its Data Table is *"Powerful table and datagrids built using TanStack Table"*, confirming `@tanstack/react-table` as the underlying engine.
- **Install flow** — `pnpm dlx shadcn@latest add table` + `pnpm add @tanstack/react-table`, matching the shadcn documented installation steps verbatim.
- **Headless / owned-markup philosophy** — shadcn explicitly frames the Data Table as *"a guide on how to build your own"* with full control over markup, matching the headless adoption posture (own the `<DataTable>` wrapper).
- **Typed `ColumnDef<T>` column model** — matches the TanStack Table column-definition API used in the shadcn guide.

## Artifacts

- Canonical engine dependency: `templates/frontend/apps/web/package.json` (`@tanstack/react-table`)
- Owned `<DataTable>` wrapper + column models: `apps/web/src/components/modules/shared/data-table.tsx` (migrated from hand-rolled onto `useReactTable`; renders table markup directly — no separate shadcn `<Table/>` primitive required)
- Sibling TanStack AgDRs: [AgDR-0063](AgDR-0063-tanstack-react-virtual-as-list-virtualization.md) (virtualization), `@tanstack/react-query` (data fetching)
- Consumer: [AgDR-0207](AgDR-0207-view-mode-toggles-table-cards-timeline-kanban-gantt-per-collection-module.md) `table` view-mode; [AgDR-0047](AgDR-0047-shadcn-ui-base-ui-as-component-pattern.md) component pattern

External sources:

- [shadcn/ui Data Table docs (built on TanStack Table)](https://ui.shadcn.com/docs/components/data-table)
- [TanStack Table — official docs (headless, v8, React 19)](https://tanstack.com/table/latest)
- [TanStack Table GitHub repo (MIT, react-table → @tanstack/react-table)](https://github.com/TanStack/table)
- [AG Grid pricing — Community vs paid Enterprise licence](https://www.ag-grid.com/license-pricing/)
- [MUI X Data Grid — MIT Community vs paid Pro/Premium tiers](https://mui.com/x/introduction/licensing/)
