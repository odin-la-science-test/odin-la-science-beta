// ═══════════════════════════════════════════════════════════════════════════
// MEETING TYPES — derived from the truthful OpenAPI contract (AgDR-0080)
//
// organizerName/participantNames are real fields: the backend resolves the
// organizer + participant user ids to display names, which the front renders
// directly in these slots.
// ═══════════════════════════════════════════════════════════════════════════

import type { MeetingDto } from '@/api/generated/schemas';

export type {
  CreateMeetingDto as CreateMeetingRequest,
  MeetingDto as Meeting,
  UpdateMeetingDto as UpdateMeetingRequest,
} from '@/api/generated/schemas';

/** Meeting status — Prisma enum, derived from the contract. */
export type MeetingStatus = MeetingDto['status'];

export function getMeetingStatusLabelKey(status: MeetingStatus): string {
  switch (status) {
    case 'SCHEDULED':
      return 'meeting.status.SCHEDULED';
    case 'IN_PROGRESS':
      return 'meeting.status.IN_PROGRESS';
    case 'COMPLETED':
      return 'meeting.status.COMPLETED';
    case 'CANCELLED':
      return 'meeting.status.CANCELLED';
    default: {
      const _exhaustive: never = status;
      return _exhaustive;
    }
  }
}
