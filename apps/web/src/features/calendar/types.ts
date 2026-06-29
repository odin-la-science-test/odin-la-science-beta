// ═══════════════════════════════════════════════════════════════════════════
// CALENDAR TYPES — derived from the truthful OpenAPI contract (AgDR-0080)
//
// `CalendarEvent`/`Create…`/`Update…` alias the orval-generated DTOs, so a
// backend contract change surfaces as a TS error here and in every consumer
// (the AgDR-0080 fitness function). The hand-written interface exposed a
// `deletedAt` the DTO does not return (and nothing read it) — dropped.
// ═══════════════════════════════════════════════════════════════════════════

import type { TFunction } from 'i18next';

import type { EventColor } from '@/api/generated/enums';

export type { EventColor, RecurrenceType } from '@/api/generated/enums';
export type {
  CalendarEventDto as CalendarEvent,
  CreateCalendarEventDto as CreateCalendarEventRequest,
  UpdateCalendarEventDto as UpdateCalendarEventRequest,
} from '@/api/generated/schemas';

/** Hex color for rendering events in the calendar grid */
export const EVENT_COLOR_HEX: Record<EventColor, string> = {
  BLUE: '#3b82f6',
  RED: '#ef4444',
  GREEN: '#10b981',
  YELLOW: '#f59e0b',
  ORANGE: '#f97316',
  PURPLE: '#8b5cf6',
  PINK: '#ec4899',
  GRAY: '#6b7280',
};

export function eventColorLabel(color: EventColor, t: TFunction): string {
  const map: Record<EventColor, string> = {
    BLUE: t('calendar.colors.blue'),
    RED: t('calendar.colors.red'),
    GREEN: t('calendar.colors.green'),
    YELLOW: t('calendar.colors.yellow'),
    ORANGE: t('calendar.colors.orange'),
    PURPLE: t('calendar.colors.purple'),
    PINK: t('calendar.colors.pink'),
    GRAY: t('calendar.colors.gray'),
  };
  return map[color];
}
