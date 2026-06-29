import { createCrudHooks } from '@/hooks/create-crud-hooks';

import { calendarApi } from './api';
import type {
  CalendarEvent,
  CreateCalendarEventRequest,
  UpdateCalendarEventRequest,
} from './types';

// ═══════════════════════════════════════════════════════════════════════════
// CALENDAR HOOKS - Generated via createCrudHooks factory
// ═══════════════════════════════════════════════════════════════════════════

const crud = createCrudHooks<CalendarEvent, CreateCalendarEventRequest, UpdateCalendarEventRequest>(
  calendarApi,
  'calendar',
  {
    optimistic: true,
    events: {
      created: 'calendar:created',
      updated: 'calendar:updated',
      deleted: 'calendar:deleted',
    },
    deleteErrorKey: 'calendar.deleteError',
    moduleId: 'calendar',
  },
);

export const calendarKeys = crud.keys;
export const useMyEvents = crud.useList;
export const useEventDetail = crud.useDetail;
export const useSearchEvents = crud.useSearch;
export const useCreateEvent = crud.useCreate;
export const useUpdateEvent = crud.useUpdate;
export const useDeleteEvent = crud.useDelete;
export const useRestoreEvent = crud.useRestore;
