import { z } from 'zod';

// ═══════════════════════════════════════════════════════════════════════════
// MEETING FORM SCHEMA - Zod validation for the meeting form
// ═══════════════════════════════════════════════════════════════════════════

export const meetingFormSchema = z.object({
  title: z.string().min(1, 'meeting.validation.titleRequired'),
  description: z.string().default(''),
  date: z.string().min(1, 'meeting.validation.dateRequired'),
  startTime: z.string().min(1, 'meeting.validation.startTimeRequired'),
  endTime: z.string().default(''),
  duration: z.coerce.number().min(0).or(z.literal('')).default(''),
  location: z.string().default(''),
  participantIds: z.string().default(''),
  notes: z.string().default(''),
});

export type MeetingFormData = z.infer<typeof meetingFormSchema>;
