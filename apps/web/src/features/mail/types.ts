// ═══════════════════════════════════════════════════════════════════════════
// MAIL TYPES — Messagerie interne OLS
//
// Read shapes are the orval-generated contract types (AgDR-0080). Send/reply
// carry File[] (multipart) so they stay hand-typed + on the fetch client.
// ═══════════════════════════════════════════════════════════════════════════

export type {
  MailAttachmentDto as MailAttachment,
  MailMessageDto as MailMessage,
  MailParticipantDto as MailParticipant,
  MailThreadDetailDto as MailThreadDetail,
  MailThreadSummaryDto as MailThreadSummary,
  MailUnreadCountDto as MailUnreadCount,
  PagedThreadsDto as PagedThreads,
} from '@/api/generated/schemas';

export interface SendMailRequest {
  subject: string;
  body: string;
  recipientIds: number[];
  files?: File[];
}

export interface ReplyMailRequest {
  body: string;
  extraRecipientIds?: number[];
  files?: File[];
}

export function participantFullName(p: { firstName: string; lastName: string }): string {
  return `${p.firstName} ${p.lastName}`;
}
