import { z } from 'zod';

import {
  ConversationDtoType,
  ConversationMemberDtoRole,
  MessageDtoStatus,
} from '@/api/generated/schemas';

// ═══════════════════════════════════════════════════════════════════════════
// CHAT WS SCHEMAS - Zod validation for WebSocket payloads (issue #235)
// Validate received messages before dispatch to avoid crashes if the
// server sends unexpected data.
//
// Enums come from the generated contract (CONVENTIONS §Types generated from the
// API). The message status spreads the server enum and adds the client-only
// optimistic states (SENDING/ERROR), keeping the server half DRY.
// ═══════════════════════════════════════════════════════════════════════════

const mentionSchema = z.object({
  userId: z.number(),
  fullName: z.string(),
});

const reactionSchema = z.object({
  userId: z.number(),
  userFullName: z.string(),
  emoji: z.string(),
});

const replySchema = z
  .object({
    id: z.number(),
    senderName: z.string(),
    contentPreview: z.string(),
  })
  .nullable();

const attachmentSchema = z.object({
  id: z.number(),
  filename: z.string(),
  mimeType: z.string(),
  size: z.number(),
  downloadUrl: z.string(),
});

export const wsMessageSchema = z.object({
  id: z.number(),
  conversationId: z.number(),
  senderId: z.number(),
  senderName: z.string(),
  senderAvatarId: z.string().nullable().optional(),
  content: z.string(),
  status: z.enum({ ...MessageDtoStatus, SENDING: 'SENDING', ERROR: 'ERROR' }),
  createdAt: z.string(),
  editedAt: z.string().nullable(),
  mentions: z.array(mentionSchema).optional(),
  reactions: z.array(reactionSchema).optional(),
  replyTo: replySchema.optional(),
  attachments: z.array(attachmentSchema).optional(),
});

export const wsMessageDeletedSchema = z.object({
  conversationId: z.number(),
  messageId: z.number(),
});

const conversationMemberSchema = z.object({
  userId: z.number(),
  fullName: z.string(),
  email: z.string(),
  avatarId: z.string().nullable(),
  role: z.enum(ConversationMemberDtoRole),
  mutedMessages: z.boolean(),
  mutedMentions: z.boolean(),
});

export const wsConversationSchema = z.object({
  id: z.number(),
  type: z.enum(ConversationDtoType),
  name: z.string().nullable(),
  color: z.string().nullable(),
  description: z.string().nullable(),
  isPublic: z.boolean().nullable(),
  members: z.array(conversationMemberSchema),
  lastMessage: wsMessageSchema.nullable(),
  unreadCount: z.number(),
  mentionCount: z.number().optional(),
  updatedAt: z.string(),
});
