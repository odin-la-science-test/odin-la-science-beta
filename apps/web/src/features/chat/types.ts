// ═══════════════════════════════════════════════════════════════════════════
// CHAT TYPES - Domain types for messaging module
//
// Domain shapes are the orval-generated contract types (AgDR-0080): the REST
// DTOs were reshaped to the flat shape the FE + ws-schemas already use, so REST
// and WebSocket now share one contract. `Message.status` keeps the client-only
// SENDING/ERROR states (optimistic UI) on top of the server enum.
// ═══════════════════════════════════════════════════════════════════════════

import type {
  ConversationDtoType,
  ConversationMemberDtoRole,
  MessageAttachmentDto,
  MessageDto,
  MessageDtoStatus,
  MessageMentionDto,
  MessageReactionDto,
  MessageReplyDto,
} from '@/api/generated/schemas';

export type {
  ConversationDto as Conversation,
  ConversationMemberDto as ConversationMember,
  CreateDirectConversationDto as CreateDirectConversationRequest,
  EditMessageDto as EditMessageRequest,
  MessageMentionDto as MentionDTO,
  MessageEditDto as MessageEdit,
  MessageReactionDto as MessageReactionDTO,
  NotificationPreferencesDto as NotificationPreferencesRequest,
  MessageReplyDto as ReplyDTO,
  SendMessageDto as SendMessageRequest,
  UnreadCountDto as UnreadCount,
  UpdateMemberRoleDto as UpdateMemberRoleRequest,
  UserBlockDto as UserBlock,
} from '@/api/generated/schemas';

// Backend enums come from the generated contract (CONVENTIONS §Types generated
// from the API). MessageStatus additively widens the server enum with the
// client-only optimistic states (SENDING/ERROR).
export type ConversationType = ConversationDtoType;
export type MemberRole = ConversationMemberDtoRole;
export type MessageStatus = MessageDtoStatus | 'SENDING' | 'ERROR';

/** Translate a ConversationType to its i18n key (exhaustive switch — no key interpolation). */
export function getConversationTypeKey(type: ConversationType): string {
  switch (type) {
    case 'DIRECT':
      return 'chat.conversationType.DIRECT';
    case 'GROUP':
      return 'chat.conversationType.GROUP';
    case 'CHANNEL':
      return 'chat.conversationType.CHANNEL';
  }
}

// The generated MessageDto carries the server status enum; the FE widens it
// with the optimistic SENDING/ERROR states and keeps mentions/reactions/replyTo/
// attachments optional (optimistic + WS payloads omit them).
export type Message = Omit<
  MessageDto,
  'status' | 'mentions' | 'reactions' | 'replyTo' | 'attachments'
> & {
  status: MessageStatus;
  mentions?: MessageMentionDto[];
  reactions?: MessageReactionDto[];
  replyTo?: MessageReplyDto | null;
  attachments?: MessageAttachmentDto[];
};

// ─── Request shapes the FE collects but the backend doesn't fully model ──────
// createChannel/createGroup carry extra fields the strict DTOs reject; the api
// layer sends only the supported ones.

export interface CreateGroupConversationRequest {
  name: string;
  memberIds: number[];
  color?: string;
}

export interface CreateChannelRequest {
  name: string;
  description?: string;
  color?: string;
  isPublic?: boolean;
  initialMemberIds?: number[];
}

export interface UpdateChannelRequest {
  name?: string;
  description?: string;
  color?: string;
  isPublic?: boolean;
}

/** Canonical paginated response envelope (AgDR-0076 — `{ data, meta, links }`). */
export interface Page<T> {
  data: T[];
  meta: {
    totalElements: number;
    page: number;
    size: number;
    totalPages: number;
  };
  links: {
    self: string | null;
    next: string | null;
    prev: string | null;
  };
}
