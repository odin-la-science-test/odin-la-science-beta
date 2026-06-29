import {
  meetingControllerBatchDelete,
  meetingControllerCreate,
  meetingControllerDelete,
  meetingControllerFindAll,
  meetingControllerFindById,
  meetingControllerRestore,
  meetingControllerSearch,
  meetingControllerUpdate,
} from '@/api/generated/meetings/meetings';
import { orvalCrudApi } from '@/api/module-api-factory';

import type { CreateMeetingRequest, Meeting, UpdateMeetingRequest } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// MEETING API — backed by the orval-generated client (AgDR-0080)
// ═══════════════════════════════════════════════════════════════════════════

export const meetingApi = orvalCrudApi<Meeting, CreateMeetingRequest, UpdateMeetingRequest>({
  getAll: () => meetingControllerFindAll().then((r) => r.data),
  getById: (id) => meetingControllerFindById(id),
  search: (query) => meetingControllerSearch({ query }).then((r) => r.data),
  create: (data) => meetingControllerCreate(data),
  update: (id, data) => meetingControllerUpdate(id, data),
  delete: (id) => meetingControllerDelete(id),
  restore: (id) => meetingControllerRestore(id),
  batchDelete: (ids) => meetingControllerBatchDelete({ ids }),
});
