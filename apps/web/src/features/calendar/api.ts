import {
  calendarControllerCreate,
  calendarControllerDelete,
  calendarControllerFindAll,
  calendarControllerFindById,
  calendarControllerRestore,
  calendarControllerSearch,
  calendarControllerUpdate,
} from '@/api/generated/calendar/calendar';
import { orvalCrudApi } from '@/api/module-api-factory';

import type {
  CalendarEvent,
  CreateCalendarEventRequest,
  UpdateCalendarEventRequest,
} from './types';

// ═══════════════════════════════════════════════════════════════════════════
// CALENDAR API — backed by the orval-generated client (AgDR-0080)
//
// Standard CRUD via orvalCrudApi (no batchDelete: the backend exposes no
// `/calendar/events/batch` route).
// ═══════════════════════════════════════════════════════════════════════════

export const calendarApi = orvalCrudApi<
  CalendarEvent,
  CreateCalendarEventRequest,
  UpdateCalendarEventRequest
>({
  getAll: () => calendarControllerFindAll().then((r) => r.data),
  getById: (id) => calendarControllerFindById(id),
  search: (query) => calendarControllerSearch({ query }).then((r) => r.data),
  create: (data) => calendarControllerCreate(data),
  update: (id, data) => calendarControllerUpdate(id, data),
  delete: (id) => calendarControllerDelete(id),
  restore: (id) => calendarControllerRestore(id),
});
