import { useRef } from 'react';
import {
  type InfiniteData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import { formatUserName } from '@/lib/format';
import { useAuthStore } from '@/stores';

import { chatApi } from './api';
import type {
  CreateChannelRequest,
  CreateDirectConversationRequest,
  CreateGroupConversationRequest,
  MemberRole,
  Message,
  NotificationPreferencesRequest,
  Page,
  SendMessageRequest,
  UpdateChannelRequest,
} from './types';

// ═══════════════════════════════════════════════════════════════════════════
// CHAT HOOKS - React Query hooks for messaging
// ═══════════════════════════════════════════════════════════════════════════

export const chatKeys = {
  all: ['chat'] as const,
  conversations: () => [...chatKeys.all, 'conversations'] as const,
  messages: (conversationId: number) => [...chatKeys.all, 'messages', conversationId] as const,
  messageEdits: (conversationId: number, messageId: number) =>
    [...chatKeys.all, 'message-edits', conversationId, messageId] as const,
  unreadCount: () => [...chatKeys.all, 'unread-count'] as const,
  blockedUsers: () => [...chatKeys.all, 'blocked-users'] as const,
  publicChannels: () => [...chatKeys.all, 'public-channels'] as const,
};

/** Fetch all conversations */
export function useConversations() {
  return useQuery({
    queryKey: chatKeys.conversations(),
    queryFn: () => chatApi.getConversations().then((res) => res.data),
  });
}

/**
 * Fetch paginated messages for a conversation using infinite query.
 * Backend returns DESC (newest first), page 0 = most recent 50 messages.
 * getNextPageParam loads older messages (page 1, 2, ...) when scrolling up.
 */
export function useMessages(conversationId: number | null) {
  return useInfiniteQuery({
    queryKey: chatKeys.messages(conversationId ?? 0),
    queryFn: ({ pageParam = 0 }) =>
      chatApi.getMessages(conversationId!, pageParam).then((res) => res.data),
    initialPageParam: 0,
    getNextPageParam: (lastPage) =>
      lastPage.meta.page + 1 < lastPage.meta.totalPages ? lastPage.meta.page + 1 : undefined,
    enabled: !!conversationId,
  });
}

/** Send a message with optimistic updates */
export function useSendMessage(conversationId: number | null) {
  const queryClient = useQueryClient();
  const currentUser = useAuthStore.getState().user;
  // Stable across renders: concurrent optimistic sends must not collide on the
  // same temp id, otherwise retry/error reconciliation corrupts (#262).
  const tempIdCounter = useRef(-1);

  return useMutation({
    mutationFn: (data: SendMessageRequest) =>
      chatApi.sendMessage(conversationId!, data).then((res) => res.data),

    onMutate: async (data: SendMessageRequest) => {
      if (!conversationId || !currentUser) return;

      // Cancel outgoing refetches to avoid overwriting optimistic update
      await queryClient.cancelQueries({ queryKey: chatKeys.messages(conversationId) });

      // Snapshot previous data
      const previousMessages = queryClient.getQueryData<InfiniteData<Page<Message>>>(
        chatKeys.messages(conversationId),
      );

      const tempId = tempIdCounter.current--;
      const optimisticMessage: Message = {
        id: tempId,
        conversationId,
        senderId: Number(currentUser.id),
        senderName: formatUserName(currentUser) || currentUser.email,
        senderAvatarId: currentUser.avatarId ?? null,
        content: data.content,
        status: 'SENDING',
        createdAt: new Date().toISOString(),
        editedAt: null,
      };

      // Inject optimistic message into the first page (most recent)
      queryClient.setQueryData<InfiniteData<Page<Message>>>(
        chatKeys.messages(conversationId),
        (old) => {
          if (!old) return old;
          const newPages = [...old.pages];
          if (newPages.length > 0) {
            const firstPage = { ...newPages[0]! };
            firstPage.data = [optimisticMessage, ...firstPage.data];
            newPages[0] = firstPage;
          }
          return { ...old, pages: newPages };
        },
      );

      return { previousMessages, tempId };
    },

    onError: (_error, _variables, context) => {
      if (!conversationId || !context) return;

      // Mark the optimistic message as ERROR instead of rolling back entirely
      queryClient.setQueryData<InfiniteData<Page<Message>>>(
        chatKeys.messages(conversationId),
        (old) => {
          if (!old) return old;
          const newPages = old.pages.map((page) => ({
            ...page,
            data: page.data.map((msg) =>
              msg.id === context.tempId ? { ...msg, status: 'ERROR' as const } : msg,
            ),
          }));
          return { ...old, pages: newPages };
        },
      );
    },

    onSettled: () => {
      if (conversationId) {
        void queryClient.invalidateQueries({ queryKey: chatKeys.messages(conversationId) });
      }
      void queryClient.invalidateQueries({ queryKey: chatKeys.conversations() });
    },
  });
}

/**
 * Send a message with file attachments (multipart upload+send).
 * No optimistic message (raw File objects aren't trivially renderable); the
 * thread refetches on settle so the persisted message + attachments appear.
 */
export function useSendMessageWithAttachments(conversationId: number | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      files,
      content,
      replyToId,
    }: {
      files: File[];
      content: string;
      replyToId?: number;
    }) =>
      chatApi
        .sendMessageWithAttachments(conversationId!, files, content, replyToId)
        .then((res) => res.data),

    onSettled: () => {
      if (conversationId) {
        void queryClient.invalidateQueries({ queryKey: chatKeys.messages(conversationId) });
      }
      void queryClient.invalidateQueries({ queryKey: chatKeys.conversations() });
    },
  });
}

/** Create a direct (1:1) conversation */
export function useCreateDirectConversation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateDirectConversationRequest) =>
      chatApi.createDirectConversation(data).then((res) => res.data),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: chatKeys.conversations() });
    },
  });
}

/** Mark conversation as read */
export function useMarkAsRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (conversationId: number) => chatApi.markAsRead(conversationId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: chatKeys.conversations() });
      void queryClient.invalidateQueries({ queryKey: chatKeys.unreadCount() });
    },
  });
}

/** Get total unread count (polled every 30s) */
export function useUnreadCount() {
  return useQuery({
    queryKey: chatKeys.unreadCount(),
    queryFn: () => chatApi.getUnreadCount().then((res) => res.data),
    refetchInterval: 30_000,
  });
}

// ─── Conversation management hooks ───

/** Delete a conversation */
export function useDeleteConversation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (conversationId: number) => chatApi.deleteConversation(conversationId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: chatKeys.conversations() });
      void queryClient.invalidateQueries({ queryKey: chatKeys.unreadCount() });
    },
  });
}

/** Leave a group conversation */
export function useLeaveConversation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (conversationId: number) => chatApi.leaveConversation(conversationId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: chatKeys.conversations() });
      void queryClient.invalidateQueries({ queryKey: chatKeys.unreadCount() });
    },
  });
}

/** Update notification preferences for a conversation */
export function useUpdateNotificationPreferences() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      conversationId,
      preferences,
    }: {
      conversationId: number;
      preferences: NotificationPreferencesRequest;
    }) => chatApi.updateNotificationPreferences(conversationId, preferences),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: chatKeys.conversations() });
    },
  });
}

// ─── User block hooks ───

/** Block a user */
export function useBlockUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (blockedUserId: number) => chatApi.blockUser(blockedUserId).then((res) => res.data),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: chatKeys.blockedUsers() });
      void queryClient.invalidateQueries({ queryKey: chatKeys.conversations() });
    },
  });
}

/** Unblock a user */
export function useUnblockUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (userId: number) => chatApi.unblockUser(userId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: chatKeys.blockedUsers() });
    },
  });
}

/** Get blocked users list */
export function useBlockedUsers() {
  return useQuery({
    queryKey: chatKeys.blockedUsers(),
    queryFn: () => chatApi.getBlockedUsers().then((res) => res.data),
  });
}

// ─── Group management hooks ───

/** Create a group conversation */
export function useCreateGroupConversation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateGroupConversationRequest) =>
      chatApi.createGroupConversation(data).then((res) => res.data),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: chatKeys.conversations() });
    },
  });
}

/** Rename a group conversation */
export function useRenameConversation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ conversationId, name }: { conversationId: number; name: string }) =>
      chatApi.renameConversation(conversationId, name).then((res) => res.data),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: chatKeys.conversations() });
    },
  });
}

/** Add members to a group */
export function useAddMembers() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ conversationId, userIds }: { conversationId: number; userIds: number[] }) =>
      chatApi.addMembers(conversationId, userIds).then((res) => res.data),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: chatKeys.conversations() });
    },
  });
}

/** Remove a member from a group */
export function useRemoveMember() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ conversationId, userId }: { conversationId: number; userId: number }) =>
      chatApi.removeMember(conversationId, userId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: chatKeys.conversations() });
    },
  });
}

// ─── Role management hooks ───

/** Update a member's role (ADMIN/MEMBER) — OWNER only */
export function useUpdateMemberRole() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      conversationId,
      userId,
      role,
    }: {
      conversationId: number;
      userId: number;
      role: MemberRole;
    }) => chatApi.updateMemberRole(conversationId, userId, role),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: chatKeys.conversations() });
    },
  });
}

/** Update the color of a group conversation */
export function useUpdateColor() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ conversationId, color }: { conversationId: number; color: string }) =>
      chatApi.updateColor(conversationId, color).then((res) => res.data),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: chatKeys.conversations() });
    },
  });
}

// ─── Message edit / delete hooks ───

/** Edit a message */
export function useEditMessage(conversationId: number | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ messageId, content }: { messageId: number; content: string }) =>
      chatApi.editMessage(conversationId!, messageId, { content }).then((res) => res.data),
    onSuccess: () => {
      if (conversationId) {
        void queryClient.invalidateQueries({ queryKey: chatKeys.messages(conversationId) });
      }
      void queryClient.invalidateQueries({ queryKey: chatKeys.conversations() });
    },
  });
}

/** Delete a message */
export function useDeleteMessage(conversationId: number | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (messageId: number) => chatApi.deleteMessage(conversationId!, messageId),
    onSuccess: () => {
      if (conversationId) {
        void queryClient.invalidateQueries({ queryKey: chatKeys.messages(conversationId) });
      }
      void queryClient.invalidateQueries({ queryKey: chatKeys.conversations() });
    },
  });
}

/** Get edit history for a message */
export function useMessageEdits(conversationId: number | null, messageId: number | null) {
  return useQuery({
    queryKey: chatKeys.messageEdits(conversationId ?? 0, messageId ?? 0),
    queryFn: () => chatApi.getMessageEdits(conversationId!, messageId!).then((res) => res.data),
    enabled: !!conversationId && !!messageId,
  });
}

// ─── Channel hooks ───

/** Create a channel */
export function useCreateChannel() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateChannelRequest) => chatApi.createChannel(data).then((res) => res.data),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: chatKeys.conversations() });
      void queryClient.invalidateQueries({ queryKey: chatKeys.publicChannels() });
    },
  });
}

/** Join a public channel */
export function useJoinChannel() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (conversationId: number) => chatApi.joinChannel(conversationId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: chatKeys.conversations() });
      void queryClient.invalidateQueries({ queryKey: chatKeys.publicChannels() });
    },
  });
}

/** Get public channels user hasn't joined */
export function usePublicChannels() {
  return useQuery({
    queryKey: chatKeys.publicChannels(),
    queryFn: () => chatApi.getPublicChannels().then((res) => res.data),
  });
}

/** Toggle a reaction on a message */
export function useToggleReaction(conversationId: number | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ messageId, emoji }: { messageId: number; emoji: string }) =>
      chatApi.toggleReaction(conversationId!, messageId, emoji).then((res) => res.data),
    onSuccess: () => {
      if (conversationId) {
        void queryClient.invalidateQueries({ queryKey: chatKeys.messages(conversationId) });
      }
    },
  });
}

/** Update channel properties */
export function useUpdateChannel() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      conversationId,
      data,
    }: {
      conversationId: number;
      data: UpdateChannelRequest;
    }) => chatApi.updateChannel(conversationId, data).then((res) => res.data),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: chatKeys.conversations() });
    },
  });
}
