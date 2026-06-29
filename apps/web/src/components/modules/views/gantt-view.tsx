import { useRef } from 'react';
import { useTranslation } from 'react-i18next';

import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

import {
  type BarGeometry,
  barGeometry,
  buildDayWindow,
  dayOffset,
  statusTint,
} from './date-window';
import { fieldValue, type ViewRendererProps } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// GANTT VIEW (AgDR-0207 catalogue / AgDR-LOCAL-0021). Generic, read-only
// timeline renderer: one bar per item that has both a start and an end date
// (mapped via props.fields). Items missing either bound are skipped. Status
// (props.fields.status) tints the bar via the shared neutral palette; absent → accent.
// ═══════════════════════════════════════════════════════════════════════════

const DAYS_TO_SHOW = 60;

/** Stringify a title/date field safely; non-primitives fall back to the id. */
function safeLabel(value: unknown, fallback: number): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return String(fallback);
}

/** Drag-as-edit: shift a date value by N whole days (time preserved), as ISO. */
function shiftDays(value: unknown, days: number): string | null {
  if (typeof value !== 'string' && !(value instanceof Date)) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  d.setDate(d.getDate() + days);
  return d.toISOString();
}

type DragMode = 'move' | 'start' | 'end';

interface GanttRowProps {
  label: string;
  tint: string;
  geometry: BarGeometry;
  rangeLabel: string;
  selected: boolean;
  rowIndex: number;
  onSelect: () => void;
  /** Drag-as-edit (AgDR-LOCAL-0021 §3): a bar move/resize commits N whole days. */
  editable: boolean;
  onReschedule: (mode: DragMode, deltaDays: number) => void;
}

function GanttRow({
  label,
  tint,
  geometry,
  rangeLabel,
  selected,
  rowIndex,
  onSelect,
  editable,
  onReschedule,
}: Readonly<GanttRowProps>) {
  const trackRef = useRef<HTMLTableCellElement>(null);

  // Pointer-drag the bar (move) or an edge (resize). On release, the pixel delta
  // is converted to whole days over the visible window and committed via onPatch.
  // Keyboard users edit the start/end fields in the detail panel (row → Enter).
  const beginDrag = (mode: DragMode) => (e: React.PointerEvent) => {
    if (!editable) return;
    e.stopPropagation();
    e.preventDefault();
    const trackW = trackRef.current?.getBoundingClientRect().width ?? 0;
    if (trackW === 0) return;
    const startX = e.clientX;
    const onMove = (me: PointerEvent) => me.preventDefault();
    const onUp = (ue: PointerEvent) => {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onUp);
      const deltaDays = Math.round(((ue.clientX - startX) / trackW) * DAYS_TO_SHOW);
      if (deltaDays !== 0) onReschedule(mode, deltaDays);
    };
    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onUp);
  };

  return (
    <tr
      aria-rowindex={rowIndex + 1}
      aria-selected={selected}
      aria-label={`${label} — ${rangeLabel}`}
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect();
        }
      }}
      className={`mb-1 h-8 cursor-pointer rounded ring-offset-1 outline-none focus-visible:ring-2 focus-visible:ring-ring ${
        selected ? 'bg-muted/40' : ''
      }`}
    >
      <td className="w-36 shrink-0 truncate pr-2 text-right text-xs text-muted-foreground">
        <Tooltip>
          <TooltipTrigger asChild>
            <span className="block truncate">{label}</span>
          </TooltipTrigger>
          <TooltipContent>{label}</TooltipContent>
        </Tooltip>
      </td>
      <td ref={trackRef} className="relative h-8 w-full rounded bg-muted/20">
        <Tooltip>
          <TooltipTrigger asChild>
            <div
              className={`absolute top-1 h-6 truncate rounded px-1 text-[10px] leading-6 ${tint} ${
                editable ? 'cursor-grab' : ''
              }`}
              style={{
                left: `${geometry.leftPct}%`,
                width: `${Math.max(geometry.widthPct, 1)}%`,
              }}
              onPointerDown={editable ? beginDrag('move') : undefined}
            >
              {editable && (
                <>
                  <span
                    className="absolute top-0 left-0 z-10 h-full w-1.5 cursor-ew-resize"
                    onPointerDown={beginDrag('start')}
                  />
                  <span
                    className="absolute top-0 right-0 z-10 h-full w-1.5 cursor-ew-resize"
                    onPointerDown={beginDrag('end')}
                  />
                </>
              )}
              {label}
            </div>
          </TooltipTrigger>
          <TooltipContent>{rangeLabel}</TooltipContent>
        </Tooltip>
      </td>
    </tr>
  );
}

interface GanttBar<T extends { id: number }> {
  item: T;
  label: string;
  tint: string;
  geometry: BarGeometry;
  rangeLabel: string;
}

function buildBars<T extends { id: number }>(
  props: Readonly<ViewRendererProps<T>>,
  today: Date,
): GanttBar<T>[] {
  const { data, fields, cardConfig } = props;
  const titleKey = cardConfig?.titleField as string | undefined;
  const bars: GanttBar<T>[] = [];

  for (const item of data) {
    const geometry = barGeometry(
      dayOffset(fieldValue(item, fields?.start), today),
      dayOffset(fieldValue(item, fields?.end), today),
      DAYS_TO_SHOW,
    );
    if (!geometry) continue;

    const start = safeLabel(fieldValue(item, fields?.start), item.id);
    const end = safeLabel(fieldValue(item, fields?.end), item.id);
    bars.push({
      item,
      label: safeLabel(fieldValue(item, titleKey), item.id),
      tint: statusTint(fieldValue(item, fields?.status)),
      geometry,
      rangeLabel: `${start} → ${end}`,
    });
  }
  return bars;
}

export function GanttView<T extends { id: number }>(props: Readonly<ViewRendererProps<T>>) {
  const { t } = useTranslation();
  const { fields, selectedId, onSelect, onPatch } = props;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (!fields?.start || !fields?.end) {
    return (
      <div className="py-12 text-center text-sm text-muted-foreground">{t('common.noResults')}</div>
    );
  }

  const startField = fields.start;
  const endField = fields.end;
  const canEdit = !!onPatch;
  const days = buildDayWindow(today, DAYS_TO_SHOW);
  const bars = buildBars(props, today);

  return (
    <div className="min-h-0 flex-1 overflow-auto p-4">
      <div className="min-w-[600px]">
        <div className="mb-1 flex">
          <div className="w-36 shrink-0" />
          <div className="relative flex-1">
            <div className="flex">
              {days.map((d) => {
                const isToday = d.toDateString() === today.toDateString();
                const showLabel = d.getDate() === 1 || isToday || d.getDate() % 7 === 0;
                const labelTone = isToday
                  ? 'font-bold text-[var(--module-accent)]'
                  : 'text-muted-foreground';
                return (
                  <div
                    key={d.toISOString()}
                    className={`flex-1 border-r border-border/20 py-0.5 text-center text-[9px] ${labelTone}`}
                  >
                    {showLabel ? d.getDate() : ''}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {bars.length === 0 ? (
          <div className="py-12 text-center text-sm text-muted-foreground">
            {t('common.noResults')}
          </div>
        ) : (
          <table
            // eslint-disable-next-line jsx-a11y/no-noninteractive-element-to-interactive-role -- WAI-ARIA APG grid pattern: a <table> with role="grid" is the canonical accessible interactive-table widget (keyboard cell navigation), table semantics preserved
            role="grid" // NOSONAR — ARIA grid pattern for keyboard navigation, table semantics preserved
            aria-rowcount={bars.length}
            className="w-full border-separate border-spacing-y-1"
          >
            <tbody>
              {bars.map((bar, idx) => (
                <GanttRow
                  key={bar.item.id}
                  label={bar.label}
                  tint={bar.tint}
                  geometry={bar.geometry}
                  rangeLabel={bar.rangeLabel}
                  selected={bar.item.id === selectedId}
                  rowIndex={idx}
                  onSelect={() => onSelect(bar.item)}
                  editable={canEdit}
                  onReschedule={(mode, deltaDays) => {
                    const patch: Record<string, string> = {};
                    if (mode !== 'end') {
                      const s = shiftDays(fieldValue(bar.item, startField), deltaDays);
                      if (s) patch[startField] = s;
                    }
                    if (mode !== 'start') {
                      const e = shiftDays(fieldValue(bar.item, endField), deltaDays);
                      if (e) patch[endField] = e;
                    }
                    if (Object.keys(patch).length > 0) {
                      onPatch?.(bar.item, patch as Partial<T>);
                    }
                  }}
                />
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
