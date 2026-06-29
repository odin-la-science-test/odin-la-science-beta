import { createCrudHooks } from '@/hooks/create-crud-hooks';

import { meetingApi } from './api';
import type { CreateMeetingRequest, Meeting, UpdateMeetingRequest } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// MEETING HOOKS - Generated via createCrudHooks factory
// ═══════════════════════════════════════════════════════════════════════════

const crud = createCrudHooks<Meeting, CreateMeetingRequest, UpdateMeetingRequest>(
  meetingApi,
  'meetings',
  {
    optimistic: true,
    events: { created: 'meeting:created', updated: 'meeting:updated', deleted: 'meeting:deleted' },
    deleteErrorKey: 'meeting.deleteError',
    moduleId: 'meeting',
  },
);

export const meetingKeys = crud.keys;
export const useMyMeetings = crud.useList;
export const useMeetingDetail = crud.useDetail;
export const useSearchMeetings = crud.useSearch;
export const useCreateMeeting = crud.useCreate;
export const useUpdateMeeting = crud.useUpdate;
export const useDeleteMeeting = crud.useDelete;
export const useRestoreMeeting = crud.useRestore;
export const useBatchDeleteMeetings = crud.useBatchDelete;
