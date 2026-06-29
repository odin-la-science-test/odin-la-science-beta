import {
  messagingControllerAddMembers,
  messagingControllerBlockUser,
  messagingControllerCreateChannel,
  messagingControllerCreateGroup,
  messagingControllerDeleteConversation,
  messagingControllerDeleteMessage,
  messagingControllerEditMessage,
  messagingControllerGetBlocks,
  messagingControllerGetMessageEdits,
  messagingControllerGetMessages,
  messagingControllerGetMyConversations,
  messagingControllerGetOrCreateDirect,
  messagingControllerGetPublicChannels,
  messagingControllerGetUnreadCount,
  messagingControllerJoinChannel,
  messagingControllerLeaveConversation,
  messagingControllerMarkAsRead,
  messagingControllerRemoveMember,
  messagingControllerSendMessage,
  messagingControllerToggleReaction,
  messagingControllerUnblockUser,
  messagingControllerUpdateConversation,
  messagingControllerUpdateMemberRole,
  messagingControllerUpdateNotificationPreferences,
} from '@/api/generated/messaging/messaging';
import api from '@/api/http';
import { type ApiResult } from '@/api/module-api-factory';

import type {
  Conversation,
  CreateChannelRequest,
  CreateDirectConversationRequest,
  CreateGroupConversationRequest,
  EditMessageRequest,
  MemberRole,
  Message,
  MessageEdit,
  NotificationPreferencesRequest,
  Page,
  SendMessageRequest,
  UnreadCount,
  UpdateChannelRequest,
  UserBlock,
} from './types';

// ═══════════════════════════════════════════════════════════════════════════
// CHAT API — backed by the orval-generated client (AgDR-0080)
//
// The REST messaging contract was reshaped to the flat FE/ws-schemas shape, so
// REST and WebSocket now share one shape. Methods return the `{ data }` shape
// the hooks unwrap. rename/updateColor/updateChannel all map to the single
// `updateConversation` PATCH (the granular routes never existed); createGroup/
// createChannel send only backend-supported fields.
// ═══════════════════════════════════════════════════════════════════════════

export const chatApi = {
  getConversations: (): Promise<ApiResult<Conversation[]>> =>
    messagingControllerGetMyConversations().then((r) => ({ data: r.data })),

  getMessages: (conversationId: number, page = 0): Promise<ApiResult<Page<Message>>> =>
    messagingControllerGetMessages(conversationId, { page, size: 50 }).then((data) => ({ data })),

  sendMessage: (conversationId: number, data: SendMessageRequest): Promise<ApiResult<Message>> =>
    messagingControllerSendMessage(conversationId, data).then((m) => ({ data: m })),

  // Multipart upload+send. The generated orval helper omits the multipart body
  // (orval can't model file fields), so — like mail.sendMail / fileStorage.upload
  // (AgDR-0080) — this goes through the fetch client directly. A message may be
  // attachment-only (empty content).
  sendMessageWithAttachments: (
    conversationId: number,
    files: File[],
    content: string,
    replyToId?: number,
  ): Promise<ApiResult<Message>> => {
    const form = new FormData();
    for (const file of files) form.append('files', file);
    if (content) form.append('content', content);
    if (replyToId != null) form.append('replyToId', String(replyToId));
    return api.post<Message>(
      `/messaging/conversations/${conversationId}/messages/attachments`,
      form,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
      },
    );
  },

  createDirectConversation: (
    data: CreateDirectConversationRequest,
  ): Promise<ApiResult<Conversation>> =>
    messagingControllerGetOrCreateDirect(data).then((c) => ({ data: c })),

  markAsRead: (conversationId: number) => messagingControllerMarkAsRead(conversationId),

  getUnreadCount: (): Promise<ApiResult<UnreadCount>> =>
    messagingControllerGetUnreadCount().then((data) => ({ data })),

  deleteConversation: (conversationId: number) =>
    messagingControllerDeleteConversation(conversationId),

  leaveConversation: (conversationId: number) =>
    messagingControllerLeaveConversation(conversationId),

  updateNotificationPreferences: (conversationId: number, data: NotificationPreferencesRequest) =>
    messagingControllerUpdateNotificationPreferences(conversationId, data),

  // ─── User blocks ───

  blockUser: (blockedUserId: number): Promise<ApiResult<UserBlock>> =>
    messagingControllerBlockUser({ blockedUserId }).then((b) => ({ data: b })),

  unblockUser: (userId: number) => messagingControllerUnblockUser(userId),

  getBlockedUsers: (): Promise<ApiResult<UserBlock[]>> =>
    messagingControllerGetBlocks().then((r) => ({ data: r.data })),

  // ─── Group management ───

  createGroupConversation: (
    data: CreateGroupConversationRequest,
  ): Promise<ApiResult<Conversation>> =>
    messagingControllerCreateGroup({ name: data.name, memberIds: data.memberIds }).then((c) => ({
      data: c,
    })),

  renameConversation: (conversationId: number, name: string): Promise<ApiResult<Conversation>> =>
    messagingControllerUpdateConversation(conversationId, { name }).then((c) => ({ data: c })),

  addMembers: (conversationId: number, userIds: number[]): Promise<ApiResult<Conversation>> =>
    messagingControllerAddMembers(conversationId, { memberIds: userIds }).then((c) => ({
      data: c,
    })),

  removeMember: (conversationId: number, userId: number) =>
    messagingControllerRemoveMember(conversationId, userId),

  updateMemberRole: (conversationId: number, userId: number, role: MemberRole) =>
    messagingControllerUpdateMemberRole(conversationId, userId, { role }),

  updateColor: (conversationId: number, color: string): Promise<ApiResult<Conversation>> =>
    messagingControllerUpdateConversation(conversationId, { color }).then((c) => ({ data: c })),

  // ─── Message edit / delete / react ───

  editMessage: (
    conversationId: number,
    messageId: number,
    data: EditMessageRequest,
  ): Promise<ApiResult<Message>> =>
    messagingControllerEditMessage(conversationId, messageId, data).then((m) => ({ data: m })),

  getMessageEdits: (conversationId: number, messageId: number): Promise<ApiResult<MessageEdit[]>> =>
    messagingControllerGetMessageEdits(conversationId, messageId).then((r) => ({ data: r.data })),

  deleteMessage: (conversationId: number, messageId: number) =>
    messagingControllerDeleteMessage(conversationId, messageId),

  toggleReaction: (
    conversationId: number,
    messageId: number,
    emoji: string,
  ): Promise<ApiResult<Message>> =>
    messagingControllerToggleReaction(conversationId, messageId, { emoji }).then((m) => ({
      data: m,
    })),

  // ─── Channels ───

  createChannel: (data: CreateChannelRequest): Promise<ApiResult<Conversation>> =>
    messagingControllerCreateChannel({
      name: data.name,
      description: data.description,
      isPublic: data.isPublic,
    }).then((c) => ({ data: c })),

  joinChannel: (conversationId: number) => messagingControllerJoinChannel(conversationId),

  getPublicChannels: (): Promise<ApiResult<Conversation[]>> =>
    messagingControllerGetPublicChannels().then((r) => ({ data: r.data })),

  updateChannel: (
    conversationId: number,
    data: UpdateChannelRequest,
  ): Promise<ApiResult<Conversation>> =>
    messagingControllerUpdateConversation(conversationId, {
      name: data.name,
      description: data.description,
      color: data.color,
      isPublic: data.isPublic,
    }).then((c) => ({ data: c })),
};
