import { type KeyboardEvent, type MouseEvent, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  type ColumnDef as TanstackColumnDef,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from '@tanstack/react-table';
import { useVirtualizer } from '@tanstack/react-virtual';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';

import { useDensity } from '@/hooks/use-density';
import type { EditableFieldMap } from '@/lib/module-registry/types';
import { toDisplay } from '@/lib/to-display';
import { cn, getNestedValue } from '@/lib/utils';

import type { ColumnDef, SortConfig } from '../types';
import { CollectionEmpty } from './collection-empty';
import { DataTableCell } from './data-table-cell';
import { DataTableSkeleton } from './data-table-skeleton';
import { SelectionCheckbox } from './selection-checkbox';

/** Threshold above which we enable row virtualisation */
const VIRTUAL_THRESHOLD = 200;
/** Estimated row height used by the virtualiser (px) */
const ESTIMATED_ROW_HEIGHT = 40;

/** Per-column presentational metadata carried through TanStack's `meta`. */
interface OlsColumnMeta {
  align?: 'left' | 'center' | 'right';
  width?: string;
  /** Cell overflow: undefined/false → 1-line truncate, 'clamp-2' → 2 lines, true → free wrap. */
  wrap?: boolean | 'clamp-2';
  /** True when the column has no custom render, so the raw value is safe as a hover title. */
  plain?: boolean;
}

// ═══════════════════════════════════════════════════════════════════════════
// DATA TABLE — TanStack Table engine (AgDR-0209) behind the OLS ColumnDef API.
// The module-facing `ColumnDef` (key/header/render/sortable) is translated into
// TanStack column defs; useReactTable owns the column + row model and flexRender
// renders headers/cells. Sorting stays controlled by the caller (manualSorting +
// the `sort`/`onSort` props — collection-layout pre-sorts the data), and large
// lists keep @tanstack/react-virtual row virtualisation.
// ═══════════════════════════════════════════════════════════════════════════

interface DataTableProps<T extends { id: string | number }> {
  data: T[];
  columns: ColumnDef<T>[];
  sort?: SortConfig;
  onSort?: (sort: SortConfig) => void;
  selectedId?: string | number | null;
  onSelect?: (row: T) => void;
  /** Multi-selection mode */
  isSelectionMode?: boolean;
  selectedIds?: Set<string | number>;
  onToggleSelection?: (item: T) => void;
  /** Select every row on the current page (header select-all — AgDR-LOCAL-0025). */
  onSelectAll?: (items: T[]) => void;
  /** Clear the whole selection (header checkbox uncheck). */
  onClearSelection?: () => void;
  isMaxSelectionReached?: boolean;
  /** In-view editing (AgDR-LOCAL-0021 §3) — editable field descriptors keyed by column. */
  editable?: EditableFieldMap;
  /** Commit an in-cell edit through the unified onPatch channel. */
  onPatch?: (row: T, fields: Partial<T>) => void;
  /** Loading & empty states */
  isLoading?: boolean;
  emptyMessage?: string;
  className?: string;
}

export function DataTable<T extends { id: string | number }>({
  data,
  columns,
  sort,
  onSort,
  selectedId,
  onSelect,
  isSelectionMode = false,
  selectedIds = new Set(),
  onToggleSelection,
  onSelectAll,
  onClearSelection,
  isMaxSelectionReached = false,
  editable,
  onPatch,
  isLoading = false,
  emptyMessage,
  className,
}: Readonly<DataTableProps<T>>) {
  const { t } = useTranslation();
  const d = useDensity();
  // In-cell editing state (AgDR-LOCAL-0021 §3): the cell currently in edit mode.
  const [editingCell, setEditingCell] = useState<{ rowId: string | number; key: string } | null>(
    null,
  );

  // Translate the OLS ColumnDef API into TanStack column defs (engine, AgDR-0209).
  const tanstackColumns = useMemo<TanstackColumnDef<T>[]>(
    () =>
      columns.map((col) => {
        const id = String(col.key);
        return {
          id,
          accessorFn: (row: T) => getNestedValue(row, id),
          header: () => col.header,
          cell: (info) =>
            col.render
              ? col.render(info.getValue(), info.row.original)
              : toDisplay(info.getValue(), '-'),
          enableSorting: Boolean(col.sortable),
          meta: {
            align: col.align,
            width: col.width,
            wrap: col.wrap,
            plain: !col.render,
          } satisfies OlsColumnMeta,
        };
      }),
    [columns],
  );

  const table = useReactTable<T>({
    data,
    columns: tanstackColumns,
    getCoreRowModel: getCoreRowModel(),
    getRowId: (row) => String(row.id),
    manualSorting: true,
  });
  const rows = table.getRowModel().rows;
  const leafColumns = table.getVisibleLeafColumns();

  const handleSort = (key: string) => {
    if (!onSort) return;
    if (sort?.key === key) {
      onSort({ key, direction: sort.direction === 'asc' ? 'desc' : 'asc' });
    } else {
      onSort({ key, direction: 'asc' });
    }
  };

  const getSortIcon = (key: string) => {
    if (sort?.key !== key) {
      return <ArrowUpDown className="h-3.5 w-3.5 opacity-50" />;
    }
    return sort.direction === 'asc' ? (
      <ArrowUp className="h-3.5 w-3.5" />
    ) : (
      <ArrowDown className="h-3.5 w-3.5" />
    );
  };

  const handleRowClick = (row: T) => {
    if (isSelectionMode) {
      onToggleSelection?.(row);
    } else {
      onSelect?.(row);
    }
  };

  const handleCheckboxClick = (e: MouseEvent, row: T) => {
    e.stopPropagation();
    onToggleSelection?.(row);
  };

  // Header select-all (AgDR-LOCAL-0025): page-level select-all/clear. Checked only
  // when every row on the page is selected; the click toggles select-all/clear-all.
  const allPageSelected = data.length > 0 && data.every((row) => selectedIds.has(row.id));
  const handleSelectAllClick = (e: MouseEvent) => {
    e.stopPropagation();
    if (allPageSelected) {
      onClearSelection?.();
    } else {
      onSelectAll?.(data);
    }
  };

  const useVirtual = data.length > VIRTUAL_THRESHOLD;

  // Horizontal scroll with the vertical wheel (like VS Code)
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (el.scrollWidth <= el.clientWidth) return;
      e.preventDefault();
      el.scrollBy({ left: e.deltaY * 0.8, behavior: 'auto' });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  // Virtual scroll container ref (doubles as scroll element when virtual)
  const virtualScrollRef = useRef<HTMLDivElement>(null);
  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => virtualScrollRef.current,
    estimateSize: () => ESTIMATED_ROW_HEIGHT,
    overscan: 10,
    enabled: useVirtual,
  });

  const renderRow = (rowIndex: number) => {
    const row = rows[rowIndex]!;
    const item = row.original;
    const isChecked = selectedIds.has(item.id);
    const isSelected = !isSelectionMode && selectedId === item.id;
    const isHighlighted = isSelected || (isSelectionMode && isChecked);
    const isEven = rowIndex % 2 === 1;

    const cellBg = cn(
      isHighlighted
        ? 'bg-primary/5 group-hover:bg-primary/10'
        : [isEven && 'bg-muted/50', 'group-hover:bg-muted'],
    );

    const isActivatable = Boolean(onSelect) || isSelectionMode;

    return (
      <tr
        key={row.id}
        data-index={rowIndex}
        onClick={() => handleRowClick(item)}
        {...(isActivatable
          ? {
              tabIndex: 0,
              onKeyDown: (e: KeyboardEvent<HTMLTableRowElement>) => {
                // Only activate from the row itself — let inner controls (the
                // selection checkbox) handle their own keys without double-firing.
                if (e.target !== e.currentTarget) return;
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleRowClick(item);
                }
              },
            }
          : {})}
        className={cn(
          'group outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset',
          (onSelect ?? isSelectionMode) && 'cursor-pointer',
          isSelectionMode && isMaxSelectionReached && !isChecked && 'opacity-60',
        )}
      >
        {onToggleSelection && (
          <td className={cn(d.tableCheckboxPadding, cellBg)}>
            <SelectionCheckbox
              isSelected={isChecked}
              isDisabled={isMaxSelectionReached}
              onClick={(e) => handleCheckboxClick(e, item)}
              aria-label={t('common.selectRow')}
              size="sm"
              // AgDR-LOCAL-0025: in TABLES the checkbox column is persistent +
              // always visible (standard data-table pattern, e.g. Gmail/Linear) —
              // the column is reserved anyway, so hover-hiding it just left an odd
              // empty cell. Cards keep the hover-reveal (data-card.tsx).
              className="transition-opacity"
            />
          </td>
        )}
        {row.getVisibleCells().map((cell) => {
          const meta = (cell.column.columnDef.meta ?? {}) as OlsColumnMeta;
          // Bound row height (AgDR-0209): single-line truncate by default, 2-line
          // for `clamp-2`, free for `wrap`; `width` becomes a real max-width.
          let wrapClass = 'truncate';
          if (meta.wrap === 'clamp-2') wrapClass = 'line-clamp-2';
          else if (meta.wrap === true) wrapClass = '';
          // Full value stays reachable via an accessible Tooltip inside DataTableCell
          // (replaces the forbidden native `title=`, #323).
          const title = meta.plain ? toDisplay(cell.getValue()) : '';

          // In-cell editing (AgDR-LOCAL-0021 §3): editable iff the column is declared
          // in `editable`, an onPatch channel exists, and the row is not read-only.
          const colKey = cell.column.id;
          const descriptor = editable?.[colKey];
          const canEdit = !!descriptor && !!onPatch && !descriptor.readOnly?.(item);

          return (
            <DataTableCell
              key={cell.id}
              className={cn(
                d.tableCellPadding,
                'text-sm transition-colors',
                meta.align === 'right' && 'text-right',
                meta.align === 'center' && 'text-center',
                cellBg,
              )}
              innerClassName={wrapClass || undefined}
              maxWidth={meta.width}
              title={title}
              content={flexRender(cell.column.columnDef.cell, cell.getContext())}
              edit={
                canEdit && descriptor
                  ? {
                      descriptor,
                      value: getNestedValue(item, colKey),
                      isEditing: editingCell?.rowId === item.id && editingCell.key === colKey,
                      onStart: () => setEditingCell({ rowId: item.id, key: colKey }),
                      onCommit: (value) => {
                        // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- single-field PATCH erased to Partial<T> at the onPatch boundary (same as use-inline-auto-save)
                        onPatch?.(item, { [colKey]: value } as Partial<T>);
                        setEditingCell(null);
                      },
                      onCancel: () => setEditingCell(null),
                      ariaLabel: colKey,
                    }
                  : undefined
              }
            />
          );
        })}
      </tr>
    );
  };

  if (isLoading) {
    return <DataTableSkeleton className={className} />;
  }

  if (data.length === 0) {
    return <CollectionEmpty message={emptyMessage} className={className} />;
  }

  const headerRow = (
    <thead>
      <tr className="border-b border-border bg-muted/30">
        {onToggleSelection && (
          <th scope="col" className={d.tableCheckboxPadding}>
            {onSelectAll ? (
              <SelectionCheckbox
                isSelected={allPageSelected}
                onClick={handleSelectAllClick}
                aria-label={t('common.selectAll')}
                size="sm"
                className="transition-opacity"
              />
            ) : (
              <span className="sr-only">{t('common.selection')}</span>
            )}
          </th>
        )}
        {table.getFlatHeaders().map((header) => {
          const col = header.column;
          const meta = (col.columnDef.meta ?? {}) as OlsColumnMeta;
          const sortable = col.getCanSort();
          let ariaSort: 'ascending' | 'descending' | 'none' | undefined;
          if (sortable && onSort) {
            if (sort?.key === col.id) {
              ariaSort = sort.direction === 'asc' ? 'ascending' : 'descending';
            } else {
              ariaSort = 'none';
            }
          }
          const isSortable = sortable && Boolean(onSort);
          const headerContent = (
            <div className={cn('flex items-center gap-2', meta.align === 'right' && 'justify-end')}>
              <span>{flexRender(col.columnDef.header, header.getContext())}</span>
              {isSortable && getSortIcon(col.id)}
            </div>
          );
          return (
            <th
              key={header.id}
              scope="col"
              aria-sort={ariaSort}
              className={cn(
                d.tableHeaderPadding,
                'text-left text-xs font-semibold tracking-wider text-muted-foreground uppercase',
              )}
              style={{ width: meta.width }}
            >
              {isSortable ? (
                <button
                  type="button"
                  onClick={() => handleSort(col.id)}
                  className="flex w-full items-center transition-colors outline-none select-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {headerContent}
                </button>
              ) : (
                headerContent
              )}
            </th>
          );
        })}
      </tr>
    </thead>
  );

  const colSpan = leafColumns.length + (onToggleSelection ? 1 : 0);

  // Virtualised table (data.length > VIRTUAL_THRESHOLD)
  if (useVirtual) {
    return (
      <div
        data-tour="collection-table"
        className={cn('overflow-hidden rounded-xl bg-card', className)}
      >
        {/* Sticky header */}
        <div ref={scrollRef} className="overflow-x-auto">
          <table className="w-full">{headerRow}</table>
        </div>
        {/* Virtualised body */}
        <div ref={virtualScrollRef} className="max-h-[70vh] overflow-auto">
          <table className="w-full">
            <tbody>
              <tr>
                <td colSpan={colSpan} className="p-0">
                  <div className="relative w-full" style={{ height: virtualizer.getTotalSize() }}>
                    {virtualizer.getVirtualItems().map((vRow) => (
                      <div
                        key={rows[vRow.index]!.id}
                        className="absolute top-0 left-0 w-full"
                        style={{ height: vRow.size, transform: `translateY(${vRow.start}px)` }}
                      >
                        <table className="w-full">
                          <tbody>{renderRow(vRow.index)}</tbody>
                        </table>
                      </div>
                    ))}
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // Standard table (small datasets)
  return (
    <div
      data-tour="collection-table"
      className={cn('overflow-hidden rounded-xl bg-card', className)}
    >
      <div ref={scrollRef} className="overflow-x-auto">
        <table className="w-full">
          {headerRow}
          <tbody>{rows.map((_, index) => renderRow(index))}</tbody>
        </table>
      </div>
    </div>
  );
}
