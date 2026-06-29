import { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronLeft, ChevronRight } from 'lucide-react';

import { Button, IconButtonWithTooltip } from '@/components/ui';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

import { fieldValue, type ViewRendererProps } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// CALENDAR VIEW (AgDR-LOCAL-0021)
// Generic, read-only month-grid renderer. Places each item on the day derived
// from `fields.date`. Plain CSS grid (no react-big-calendar); items come from
// props, not any data hook.
// ═══════════════════════════════════════════════════════════════════════════

const MAX_ITEMS_PER_DAY = 3;
const WEEKDAY_SAMPLE_YEAR = 2024; // 2024-01-07 is a Sunday → 7-day weekday labels

/** Number of days in the given month (month is 0-indexed). */
function daysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

/** Weekday index (0 = Sunday) of the first day of the given month. */
function startWeekday(year: number, month: number): number {
  return new Date(year, month, 1).getDay();
}

/** Stable `YYYY-MM-DD` key for a Date (local time). */
function toDayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Coerce an unknown field value (string | Date | other) into a day key, or null. */
function valueToDayKey(value: unknown): string | null {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : toDayKey(value);
  if (typeof value === 'string' && value.length > 0) {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : toDayKey(parsed);
  }
  return null;
}

/**
 * Drag-as-edit (AgDR-LOCAL-0021 §3 / AgDR-0202): a target day with the original
 * value's time-of-day preserved, as an ISO string for the date field PATCH.
 */
function rescheduledValue(original: unknown, targetDay: Date): string {
  let base: Date | null = null;
  if (original instanceof Date) base = original;
  else if (typeof original === 'string') base = new Date(original);
  const d = new Date(targetDay.getFullYear(), targetDay.getMonth(), targetDay.getDate());
  if (base && !Number.isNaN(base.getTime())) {
    d.setHours(base.getHours(), base.getMinutes(), base.getSeconds(), base.getMilliseconds());
  }
  return d.toISOString();
}

/** The cells of a month grid: leading nulls for empty slots, then each day. */
function monthCells(year: number, month: number): (Date | null)[] {
  const cells: (Date | null)[] = [];
  const lead = startWeekday(year, month);
  for (let i = 0; i < lead; i++) cells.push(null);
  const total = daysInMonth(year, month);
  for (let d = 1; d <= total; d++) cells.push(new Date(year, month, d));
  return cells;
}

/** Stringify an unknown title value without tripping no-base-to-string. */
function stringifyTitle(value: unknown, fallback: number): string {
  if (value === null || value === undefined) return String(fallback);
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return JSON.stringify(value);
}

function itemLabel<T extends { id: number }>(
  item: T,
  props: Readonly<ViewRendererProps<T>>,
): string {
  return stringifyTitle(fieldValue(item, props.cardConfig?.titleField as string), item.id);
}

export function CalendarView<T extends { id: number }>(props: Readonly<ViewRendererProps<T>>) {
  const { t, i18n } = useTranslation();
  const dateField = props.fields?.date;
  const today = new Date();

  // Drag-as-edit: drag an event onto another day → patch its date field. The
  // detail panel remains the keyboard-accessible path to the same field.
  const { onPatch } = props;
  const draggedRef = useRef<T | null>(null);
  const canDrag = !!onPatch && !!dateField;

  const [view, setView] = useState({ year: today.getFullYear(), month: today.getMonth() });

  const goPrev = () =>
    setView((v) =>
      v.month === 0 ? { year: v.year - 1, month: 11 } : { ...v, month: v.month - 1 },
    );
  const goNext = () =>
    setView((v) =>
      v.month === 11 ? { year: v.year + 1, month: 0 } : { ...v, month: v.month + 1 },
    );
  const goToday = () => setView({ year: today.getFullYear(), month: today.getMonth() });

  const itemsByDay = useMemo(() => {
    const map = new Map<string, T[]>();
    if (!dateField) return map;
    for (const item of props.data) {
      const key = valueToDayKey(fieldValue(item, dateField));
      if (!key) continue;
      const bucket = map.get(key);
      if (bucket) bucket.push(item);
      else map.set(key, [item]);
    }
    return map;
  }, [props.data, dateField]);

  if (!dateField) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">
        {t('common.noResults')}
      </div>
    );
  }

  const locale = i18n.language || undefined;
  const monthTitle = new Date(view.year, view.month, 1).toLocaleDateString(locale, {
    month: 'long',
    year: 'numeric',
  });
  const prevLabel = new Date(view.year, view.month - 1, 1).toLocaleDateString(locale, {
    month: 'long',
    year: 'numeric',
  });
  const nextLabel = new Date(view.year, view.month + 1, 1).toLocaleDateString(locale, {
    month: 'long',
    year: 'numeric',
  });
  const prevTooltip = t('common.prevMonth', { month: prevLabel });
  const nextTooltip = t('common.nextMonth', { month: nextLabel });
  const weekDays = Array.from({ length: 7 }, (_, i) =>
    new Date(WEEKDAY_SAMPLE_YEAR, 0, i + 7).toLocaleDateString(locale, { weekday: 'short' }),
  );
  const cells = monthCells(view.year, view.month);
  const todayKey = toDayKey(today);

  return (
    <div className="min-h-0 flex-1 overflow-auto p-4">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold capitalize">{monthTitle}</h2>
        <div className="flex items-center gap-1">
          <Button type="button" variant="outline" size="sm" onClick={goToday}>
            {t('common.today')}
          </Button>
          <IconButtonWithTooltip
            icon={<ChevronLeft strokeWidth={1.5} />}
            tooltip={prevTooltip}
            onClick={goPrev}
            className="h-9 w-9"
          />
          <IconButtonWithTooltip
            icon={<ChevronRight strokeWidth={1.5} />}
            tooltip={nextTooltip}
            onClick={goNext}
            className="h-9 w-9"
          />
        </div>
      </div>

      <div className="grid grid-cols-7 gap-px overflow-hidden rounded-lg border border-border/40 bg-border/40">
        {weekDays.map((d) => (
          <div
            key={d}
            className="bg-muted/40 px-2 py-1.5 text-center text-xs font-medium text-muted-foreground"
          >
            {d}
          </div>
        ))}

        {cells.map((day, idx) => {
          if (!day) {
            return (
              <div
                key={`empty-${view.year}-${view.month}-${idx}`}
                className="min-h-[80px] bg-card"
              />
            );
          }

          const dayKey = toDayKey(day);
          const isToday = dayKey === todayKey;
          const dayItems = itemsByDay.get(dayKey) ?? [];
          const overflow = dayItems.length - MAX_ITEMS_PER_DAY;

          return (
            // eslint-disable-next-line jsx-a11y/no-static-element-interactions -- drag-and-drop day cell (onDragOver/onDrop); the keyboard-reorder alternative for the DnD views is tracked in #307, not a per-cell concern
            <div
              key={dayKey}
              className={`min-h-[80px] bg-card p-1.5 ${
                isToday ? 'ring-1 ring-[var(--module-accent)] ring-inset' : ''
              }`}
              onDragOver={canDrag ? (e) => e.preventDefault() : undefined}
              onDrop={
                canDrag
                  ? () => {
                      const dragged = draggedRef.current;
                      draggedRef.current = null;
                      if (!dragged) return;
                      // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- single date-field patch erased to Partial<T> at the onPatch boundary
                      onPatch?.(dragged, {
                        [dateField]: rescheduledValue(fieldValue(dragged, dateField), day),
                      } as Partial<T>);
                    }
                  : undefined
              }
            >
              <span
                className={`mb-1 inline-flex h-5 w-5 items-center justify-center rounded-full text-xs font-medium ${
                  isToday ? 'bg-[var(--module-accent)] text-white' : 'text-foreground'
                }`}
              >
                {day.getDate()}
              </span>

              <div className="space-y-0.5">
                {dayItems.slice(0, MAX_ITEMS_PER_DAY).map((item) => {
                  const isSelected = item.id === props.selectedId;
                  const label = itemLabel(item, props);
                  return (
                    <Tooltip key={item.id}>
                      <TooltipTrigger asChild>
                        <button
                          type="button"
                          draggable={canDrag}
                          onDragStart={() => {
                            draggedRef.current = item;
                          }}
                          onClick={() => props.onSelect(item)}
                          className={`block w-full truncate rounded px-1 py-0.5 text-left text-[10px] ${
                            canDrag ? 'cursor-grab' : ''
                          }${
                            isSelected
                              ? 'bg-[var(--module-accent)] text-white'
                              : 'bg-muted/40 text-foreground hover:bg-muted'
                          }`}
                        >
                          {label}
                        </button>
                      </TooltipTrigger>
                      <TooltipContent>{label}</TooltipContent>
                    </Tooltip>
                  );
                })}
                {overflow > 0 && (
                  <div className="px-1 text-[10px] text-muted-foreground">+{overflow}</div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
