// ═══════════════════════════════════════════════════════════════════════════
// MAIL API — Messagerie interne OLS
//
// JSON reads (inbox/sent/thread/unread-count/delete) go through the orval client
// (AgDR-0080). sendMail/replyToThread are multipart (file attachments) and the
// attachment download is binary → those stay on the fetch client.
// ═══════════════════════════════════════════════════════════════════════════

import {
  mailControllerDeleteThread,
  mailControllerGetInbox,
  mailControllerGetSent,
  mailControllerGetThread,
  mailControllerGetUnreadCount,
} from '@/api/generated/internal-mail/internal-mail';
import api from '@/api/http';
import type { ApiResult } from '@/api/module-api-factory';

import type {
  MailThreadDetail,
  MailUnreadCount,
  PagedThreads,
  ReplyMailRequest,
  SendMailRequest,
} from './types';

const BASE = '/mail';

export const mailApi = {
  getInbox: (page = 0, size = 20): Promise<ApiResult<PagedThreads>> =>
    mailControllerGetInbox({ page, size }).then((data) => ({ data })),

  getSent: (page = 0, size = 20): Promise<ApiResult<PagedThreads>> =>
    mailControllerGetSent({ page, size }).then((data) => ({ data })),

  getUnreadCount: (): Promise<ApiResult<MailUnreadCount>> =>
    mailControllerGetUnreadCount().then((data) => ({ data })),

  getThread: (threadId: number): Promise<ApiResult<MailThreadDetail>> =>
    mailControllerGetThread(threadId).then((data) => ({ data })),

  deleteThread: (threadId: number) => mailControllerDeleteThread(threadId),

  // ─── Multipart / binary (fetch) ───

  sendMail: (req: SendMailRequest) => {
    const form = new FormData();
    form.append('subject', req.subject);
    form.append('body', req.body);
    form.append('recipientIds', JSON.stringify(req.recipientIds));
    if (req.files) {
      for (const f of req.files) form.append('files', f);
    }
    return api.post<MailThreadDetail>(BASE, form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  replyToThread: (threadId: number, req: ReplyMailRequest) => {
    const form = new FormData();
    form.append('body', req.body);
    if (req.extraRecipientIds?.length) {
      form.append('extraRecipientIds', JSON.stringify(req.extraRecipientIds));
    }
    if (req.files) {
      for (const f of req.files) form.append('files', f);
    }
    return api.post<MailThreadDetail>(`${BASE}/threads/${threadId}/reply`, form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  getAttachmentUrl: (mailId: number, attachmentId: number) =>
    `${BASE}/${mailId}/attachments/${attachmentId}`,
};

export type { MailThreadSummary } from './types';
export type { UserSearchResult } from '@/api/endpoints/users';
export { usersApi as searchUsersApi } from '@/api/endpoints/users';
