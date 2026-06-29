import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { type ActivityLogConfig, createCrudHooks, logActivity } from '@/hooks/create-crud-hooks';
import { HUGIN_PRIMARY } from '@/lib/accent-colors';

import {
  getAllTickets,
  getStats,
  sendAdminMessage,
  sendMessage,
  supportApi,
  updatePriority,
  updateStatus,
} from './api';
import type {
  CreateTicketRequest,
  SendMessageRequest,
  SupportTicket,
  UpdateTicketRequest,
} from './types';

// ═══════════════════════════════════════════════════════════════════════════
// SUPPORT HOOKS - Standard CRUD via factory + custom admin/message hooks
// ═══════════════════════════════════════════════════════════════════════════

const crud = createCrudHooks<SupportTicket, CreateTicketRequest, UpdateTicketRequest>(
  supportApi,
  'support',
  {
    optimistic: false,
    moduleId: 'support',
  },
);

// ─── Query keys (extend factory keys with admin keys) ───

export const supportKeys = {
  ...crud.keys,
  myTickets: crud.keys.list,
  detail: crud.keys.detail,
  admin: () => [...crud.keys.all, 'admin'] as const,
  adminAll: () => [...crud.keys.all, 'admin', 'all'] as const,
  adminStats: () => [...crud.keys.all, 'admin', 'stats'] as const,
};

// ─── User CRUD hooks (from factory) ───

export const useMyTickets = crud.useList;
export const useTicketDetail = crud.useDetail;
export const useCreateTicket = crud.useCreate;
export const useUpdateTicket = crud.useUpdate;
export const useDeleteTicket = crud.useDelete;
// No restore: the backend exposes no `PATCH /support/:id/restore` route.

const AL: ActivityLogConfig = { translationPrefix: 'activity.support', accentColor: HUGIN_PRIMARY };

// ─── User message hook (custom) ───

/** Send a message (user) */
export const useSendMessage = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: number; data: SendMessageRequest }) => {
      const result = await sendMessage(id, data);
      logActivity(AL, 'sendMessage', 'send');
      return result;
    },
    onSuccess: (_result, { id }) => {
      // Invalidate BOTH the list and the open thread (['support','detail',id]) —
      // the inline detail panel renders from the detail query, so a list-only
      // invalidation left a sent reply invisible until a manual refresh.
      void queryClient.invalidateQueries({ queryKey: supportKeys.list() });
      void queryClient.invalidateQueries({ queryKey: supportKeys.detail(id) });
    },
  });
};

// ─── Admin hooks (custom, not covered by factory) ───

/** All tickets (admin) */
export const useAllTickets = () => {
  return useQuery({
    queryKey: supportKeys.adminAll(),
    queryFn: () => getAllTickets(),
  });
};

/** Ticket statistics (admin) */
export const useTicketStats = () => {
  return useQuery({
    queryKey: supportKeys.adminStats(),
    queryFn: () => getStats(),
    refetchInterval: 60_000,
  });
};

/** Send an admin message */
export const useSendAdminMessage = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: SendMessageRequest }) =>
      sendAdminMessage(id, data),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: supportKeys.adminAll() }),
        queryClient.invalidateQueries({ queryKey: supportKeys.adminStats() }),
      ]),
  });
};

/** Change a ticket's status (admin) */
export const useUpdateTicketStatus = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) => updateStatus(id, status),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: supportKeys.adminAll() }),
        queryClient.invalidateQueries({ queryKey: supportKeys.adminStats() }),
      ]),
  });
};

/** Change a ticket's priority (admin) */
export const useUpdateTicketPriority = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, priority }: { id: number; priority: string }) =>
      updatePriority(id, priority),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: supportKeys.adminAll() }),
        queryClient.invalidateQueries({ queryKey: supportKeys.adminStats() }),
      ]),
  });
};

// ─── Client-side search hooks (custom) ───

/** Client-side search for admin tickets (filters by subject, name, email) */
export const useAdminTicketSearch = (query: string) => {
  const { data: allTickets, isLoading } = useAllTickets();

  const filteredData = useMemo(() => {
    if (!allTickets || query.length < 2) return undefined;
    const q = query.toLowerCase();
    return allTickets.filter(
      (t) =>
        t.subject.toLowerCase().includes(q) ||
        t.ownerName.toLowerCase().includes(q) ||
        t.ownerEmail.toLowerCase().includes(q),
    );
  }, [allTickets, query]);

  return { data: filteredData, isLoading };
};

/** Client-side search for user's own tickets (filters by subject, description) */
export const useMyTicketSearch = (query: string) => {
  const { data: allTickets, isLoading } = useMyTickets();

  const filteredData = useMemo(() => {
    if (!allTickets || query.length < 2) return undefined;
    const q = query.toLowerCase();
    return allTickets.filter(
      (t) => t.subject.toLowerCase().includes(q) || (t.description ?? '').toLowerCase().includes(q),
    );
  }, [allTickets, query]);

  return { data: filteredData, isLoading };
};
