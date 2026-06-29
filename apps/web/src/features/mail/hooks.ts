// ═══════════════════════════════════════════════════════════════════════════
// MAIL HOOKS — React Query
// ═══════════════════════════════════════════════════════════════════════════

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { mailApi } from './api';
import type { ReplyMailRequest, SendMailRequest } from './types';

export const mailKeys = {
  all: ['mail'] as const,
  inbox: (page: number, size: number) => ['mail', 'inbox', page, size] as const,
  sent: (page: number, size: number) => ['mail', 'sent', page, size] as const,
  unreadCount: () => ['mail', 'unread-count'] as const,
  thread: (id: number) => ['mail', 'thread', id] as const,
};

export function useMailInbox(page = 0, size = 20) {
  return useQuery({
    queryKey: mailKeys.inbox(page, size),
    queryFn: () => mailApi.getInbox(page, size).then((r) => r.data),
    staleTime: 30_000,
  });
}

export function useMailSent(page = 0, size = 20) {
  return useQuery({
    queryKey: mailKeys.sent(page, size),
    queryFn: () => mailApi.getSent(page, size).then((r) => r.data),
    staleTime: 30_000,
  });
}

export function useMailUnreadCount() {
  return useQuery({
    queryKey: mailKeys.unreadCount(),
    queryFn: () => mailApi.getUnreadCount().then((r) => r.data.count),
    refetchInterval: 60_000,
    staleTime: 30_000,
  });
}

export function useMailThread(threadId: number | null) {
  return useQuery({
    queryKey: mailKeys.thread(threadId!),
    queryFn: () => mailApi.getThread(threadId!).then((r) => r.data),
    enabled: threadId != null,
    staleTime: 0,
  });
}

export function useSendMail() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (req: SendMailRequest) => mailApi.sendMail(req).then((r) => r.data),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['mail'] });
    },
  });
}

export function useReplyMail(threadId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (req: ReplyMailRequest) => mailApi.replyToThread(threadId, req).then((r) => r.data),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['mail'] });
    },
  });
}

export function useDeleteThread() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (threadId: number) => mailApi.deleteThread(threadId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['mail'] });
    },
  });
}
