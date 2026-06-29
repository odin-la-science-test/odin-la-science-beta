import { useTranslation } from 'react-i18next';

import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

import { barGeometry, buildDayWindow, dayOffset, statusTint } from './date-window';
import { fieldValue, type ViewRendererProps } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// TIMELINE VIEW (AgDR-0207 catalogue, AgDR-LOCAL-0021). Generic, read-only,
// horizontal Gantt-style renderer: a 30-day-from-today window where every item
// carrying a start + end range gets a bar positioned by day offset. Items
// missing the range are skipped; without start/end field mappings the view is
// not applicable and renders an empty-state.
// ═══════════════════════════════════════════════════════════════════════════

const DAYS_TO_SHOW = 30;

/** Narrow an unknown mapped field to a printable string, without base-to-string. */
function toText(value: unknown): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return '';
}

/** A single positioned timeline row, after the range has been resolved. */
interface TimelineRow<T extends { id: number }> {
  item: T;
  label: string;
  leftPct: number;
  widthPct: number;
  barClass: string;
}

export function TimelineView<T extends { id: number }>(props: Readonly<ViewRendererProps<T>>) {
  const { t } = useTranslation();
  const { data, fields, cardConfig, selectedId, onSelect } = props;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const days = buildDayWindow(today, DAYS_TO_SHOW);

  const titleField = cardConfig?.titleField as string | undefined;

  if (!fields?.start || !fields?.end) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">
        {t('common.noResults')}
      </div>
    );
  }

  const rows: TimelineRow<T>[] = [];
  for (const item of data) {
    const start = toText(fieldValue(item, fields.start));
    const end = toText(fieldValue(item, fields.end));
    if (!start || !end) continue;

    const geometry = barGeometry(dayOffset(start, today), dayOffset(end, today), DAYS_TO_SHOW);
    if (!geometry) continue;

    const title = toText(fieldValue(item, titleField));
    rows.push({
      item,
      label: title || String(item.id),
      leftPct: geometry.leftPct,
      widthPct: geometry.widthPct,
      barClass: statusTint(fieldValue(item, fields.status)),
    });
  }

  return (
    <div className="min-h-0 flex-1 overflow-auto p-4">
      <div className="min-w-[600px]">
        {/* Header — day labels */}
        <div className="mb-1 flex">
          <div className="w-36 shrink-0" />
          <div className="relative flex-1">
            <div className="flex">
              {days.map((d) => {
                const isToday = d.toDateString() === today.toDateString();
                return (
                  <div
                    key={d.toISOString()}
                    className={`flex-1 border-r border-border/20 px-0 py-0.5 text-center text-[10px] ${
                      isToday
                        ? 'font-semibold text-[var(--module-accent)]'
                        : 'text-muted-foreground'
                    }`}
                  >
                    {d.getDate()}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Rows */}
        {rows.length === 0 ? (
          <div className="flex">
            <div className="w-36 shrink-0" />
            <div className="flex-1 py-12 text-center text-sm text-muted-foreground">
              {t('common.noResults')}
            </div>
          </div>
        ) : (
          rows.map((row) => (
            <button
              key={row.item.id}
              type="button"
              onClick={() => onSelect(row.item)}
              className={`mb-1 flex h-8 w-full items-center gap-2 rounded text-left ${
                row.item.id === selectedId ? 'bg-[var(--module-accent)]/10' : ''
              }`}
            >
              <div className="w-36 shrink-0 truncate pr-2 text-right text-xs text-muted-foreground">
                {row.label}
              </div>
              <div className="relative h-full flex-1 rounded bg-muted/20">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div
                      className={`absolute top-1 h-6 truncate rounded px-1 text-[10px] leading-6 ${row.barClass}`}
                      style={{ left: `${row.leftPct}%`, width: `${row.widthPct}%` }}
                    >
                      {row.label}
                    </div>
                  </TooltipTrigger>
                  <TooltipContent>{row.label}</TooltipContent>
                </Tooltip>
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );
}
