import type { TFunction } from 'i18next';

import type { CardConfig, ColumnDef } from '@/components/modules/types';
import { formatDateTime } from '@/lib/format';

import type { CalendarEvent } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// CALENDAR CONFIG — collection-layout column config (AgDR-LOCAL-0021).
// The events render through the shared `calendar` + `table` views; this is the
// table column set. (The calendar view reads `startAt` via collection.calendar.)
// ═══════════════════════════════════════════════════════════════════════════

export function getEventColumns(_data: CalendarEvent[], t: TFunction): ColumnDef<CalendarEvent>[] {
  return [
    {
      key: 'title',
      header: t('calendar.titleLabel'),
      sortable: true,
      render: (_value, row) => <span className="font-medium">{row.title}</span>,
    },
    {
      key: 'startAt',
      header: t('calendar.startAt'),
      sortable: true,
      width: '180px',
      render: (_value, row) => <span className="text-sm">{formatDateTime(row.startAt)}</span>,
    },
    {
      key: 'endAt',
      header: t('calendar.endAt'),
      width: '180px',
      render: (_value, row) =>
        row.endAt ? (
          <span className="text-sm">{formatDateTime(row.endAt)}</span>
        ) : (
          <span className="text-muted-foreground">—</span>
        ),
    },
    {
      key: 'location',
      header: t('calendar.location'),
      width: '160px',
      render: (_value, row) =>
        row.location ? (
          <span className="truncate text-sm">{row.location}</span>
        ) : (
          <span className="text-muted-foreground">—</span>
        ),
    },
  ];
}

// Card config — also drives the label the shared calendar/cards views show for
// each event (the renderers read `cardConfig.titleField`; without it they fall
// back to the row id).
export function getEventCardConfig(_t: TFunction): CardConfig<CalendarEvent> {
  return {
    titleField: 'title',
    subtitleField: 'location',
    descriptionField: 'description',
  };
}
