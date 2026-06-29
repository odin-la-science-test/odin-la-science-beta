import * as path from 'node:path';
import type { Readable } from 'node:stream';

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type {
  Conversation,
  ConversationMember,
  Message,
  MessageAttachment,
  MessageMention,
  MessageReaction,
  User,
  UserBlock,
} from '@prisma/client';
import { ConversationMemberRole, ConversationType, MessageStatus, Prisma } from '@prisma/client';

import { StorageBucket } from '../../common/storage/bucket';
import {
  CHAT_ATTACHMENT_POLICY,
  MAX_CHAT_ATTACHMENTS_PER_MESSAGE,
} from '../../common/storage/file-policies';
import { FileStoragePort } from '../../common/storage/file-storage.port';
import { validateFiles } from '../../common/storage/file-validation';
import { generateObjectKey } from '../../common/storage/object-key';
import { PrismaService } from '../../prisma/prisma.service';
import { NotificationService } from '../notification/notification.service';
import {
  ConversationDto,
  ConversationMemberDto,
  CreateChannelDto,
  CreateGroupConversationDto,
  EditMessageDto,
  MessageDto,
  MessageEditDto,
  MessageReplyDto,
  NotificationPreferencesDto,
  SendMessageDto,
  UnreadCountDto,
  UpdateConversationDto,
  UserBlockDto,
} from './dto/messaging.dto';

// Matches @email@domain.tld mentions in message content
const MENTION_REGEX = /@([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g;

// @soft-delete-no-leak-exempt — a DELETED Message is tombstone-retained by
// design: deleteMessage() sets status=DELETED + deletedAt but the message stays
// in the conversation, rendered client-side as "[message deleted]" (the
// Slack/Discord pattern, preserving thread continuity + the audit trail). Read
// paths therefore intentionally include DELETED messages, so the AgDR-0067 §6
// no-leak verifier does not apply to this service (#111).
@Injectable()
export class MessagingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: FileStoragePort,
    private readonly notifications: NotificationService,
  ) {}

  // ─── Conversations ────────────────────────────────────────────────────────

  async getOrCreateDirect(userId: bigint, recipientId: bigint): Promise<ConversationDto> {
    if (userId === recipientId) {
      throw new BadRequestException('Cannot create a conversation with yourself');
    }

    const recipient = await this.prisma.user.findUnique({
      where: { id: recipientId },
    });
    if (!recipient) throw new NotFoundException(`User ${recipientId} not found`);

    // A block must block (OWASP ASVS V4 — enforce the access decision consistently,
    // not only on the read path): if either user has blocked the other, neither may
    // open a DM with them. This is the universal messaging convention (WhatsApp /
    // Signal / Slack): a block prevents contact, it does not merely hide content.
    await this.assertNotBlocked(userId, recipientId);

    const existing = await this.prisma.conversation.findFirst({
      where: {
        type: ConversationType.DIRECT,
        AND: [
          { members: { some: { userId, leftAt: null } } },
          { members: { some: { userId: recipientId, leftAt: null } } },
        ],
      },
      include: {
        members: { where: { leftAt: null }, include: { user: true } },
      },
    });

    if (existing) return this.toConversationDto(existing, userId);

    const conversation = await this.prisma.conversation.create({
      data: {
        type: ConversationType.DIRECT,
        members: {
          create: [
            { userId, role: ConversationMemberRole.OWNER },
            { userId: recipientId, role: ConversationMemberRole.MEMBER },
          ],
        },
      },
      include: { members: { include: { user: true } } },
    });

    return this.toConversationDto(conversation, userId);
  }

  async getMyConversations(userId: bigint): Promise<ConversationDto[]> {
    const memberships = await this.prisma.conversationMember.findMany({
      where: { userId, leftAt: null },
      include: {
        conversation: {
          include: {
            members: { where: { leftAt: null }, include: { user: true } },
          },
        },
      },
    });

    const conversationIds = memberships.map((m) => m.conversationId);
    if (conversationIds.length === 0) return [];

    const lastMessages = await this.prisma.message.findMany({
      where: {
        conversationId: { in: conversationIds },
        status: { not: MessageStatus.DELETED },
      },
      orderBy: { createdAt: 'desc' },
      distinct: ['conversationId'],
      include: {
        sender: true,
        reactions: { include: { user: true } },
        mentions: { include: { mentionedUser: true } },
        replyTo: { include: { sender: true } },
      },
    });

    const lastMessageMap = new Map(lastMessages.map((m) => [m.conversationId.toString(), m]));

    return memberships.map((membership) => {
      const conv = membership.conversation;
      const lastMsg = lastMessageMap.get(conv.id.toString());

      const dto = this.toConversationDto(conv, userId);
      dto.lastMessage = lastMsg ? this.toMessageDto(lastMsg, userId, new Set()) : null;
      return dto;
    });
  }

  async getMessages(
    userId: bigint,
    conversationId: bigint,
    page: number,
    size: number,
  ): Promise<{ messages: MessageDto[]; totalElements: number }> {
    await this.verifyMembership(conversationId, userId);

    const blockedIds = await this.getBlockedIds(userId);

    const [messages, total] = await this.prisma.$transaction([
      this.prisma.message.findMany({
        where: { conversationId, status: { not: MessageStatus.DELETED } },
        orderBy: { createdAt: 'desc' },
        skip: page * size,
        take: size,
        include: {
          sender: true,
          reactions: { include: { user: true } },
          mentions: { include: { mentionedUser: true } },
          replyTo: { include: { sender: true } },
          attachments: true,
        },
      }),
      this.prisma.message.count({
        where: { conversationId, status: { not: MessageStatus.DELETED } },
      }),
    ]);

    const messageDtos = messages.map((m) => {
      const dto = this.toMessageDto(m, userId, blockedIds);
      if (m.senderId !== null && blockedIds.has(m.senderId)) {
        dto.content = '******';
        dto.senderName = 'Utilisateur bloqué';
        dto.senderAvatarId = null;
      }
      return dto;
    });

    return { messages: messageDtos, totalElements: total };
  }

  async sendMessage(
    userId: bigint,
    conversationId: bigint,
    dto: SendMessageDto,
  ): Promise<MessageDto> {
    await this.verifyMembership(conversationId, userId);
    await this.assertNoDirectBlock(conversationId, userId);

    // Chat messages are plain text rendered as Markdown on the client
    // (react-markdown + rehype-sanitize, no rehype-raw) — that render layer is
    // the XSS boundary (react-markdown is "secure by default"; links are
    // URL-guarded in message-markdown-content.tsx). The raw text is therefore
    // stored verbatim and NOT run through an HTML sanitizer here: AgDR-0074
    // scopes sanitize-html to rich-text HTML fields, and applying it to plain
    // text entity-encoded `&`/`<`/`>` (the `&amp;` of #145) and silently ate
    // `<tag>`-shaped text. Length is bounded by the DTO (min(1).max(10000)).
    const content = dto.content.trimEnd();
    if (!content) throw new BadRequestException('Le contenu du message ne peut pas être vide');

    const replyToId = dto.replyToId ? BigInt(dto.replyToId) : null;
    if (replyToId) {
      const replyMsg = await this.prisma.message.findFirst({
        where: { id: replyToId, conversationId },
      });
      if (!replyMsg) throw new NotFoundException(`Reply message ${replyToId} not found`);
    }

    const mentionedUsers = await this.resolveMentionedUsers(content);

    const message = await this.prisma.message.create({
      data: {
        conversationId,
        senderId: userId,
        content,
        status: MessageStatus.SENT,
        replyToId,
        mentions: {
          create: mentionedUsers.map((u) => ({ mentionedUserId: u.id })),
        },
      },
      include: {
        sender: true,
        reactions: { include: { user: true } },
        mentions: { include: { mentionedUser: true } },
        replyTo: { include: { sender: true } },
        attachments: true,
      },
    });

    await this.prisma.conversation.update({
      where: { id: conversationId },
      data: { updatedAt: new Date() },
    });

    await this.emitMentionNotifications(userId, conversationId, message);

    return this.toMessageDto(message, userId, new Set());
  }

  async sendMessageWithAttachments(
    userId: bigint,
    conversationId: bigint,
    content: string,
    replyToId: bigint | null,
    files: { buffer: Buffer; originalname: string; mimetype: string }[],
  ): Promise<MessageDto> {
    await this.verifyMembership(conversationId, userId);

    if (files.length === 0) {
      throw new BadRequestException('No file provided');
    }
    validateFiles(
      files.map((f) => ({
        originalname: f.originalname,
        mimetype: f.mimetype,
        size: f.buffer.length,
        buffer: f.buffer,
      })),
      CHAT_ATTACHMENT_POLICY,
      MAX_CHAT_ATTACHMENTS_PER_MESSAGE,
    );

    // Content may be empty when a message carries only files. Plain text stored
    // verbatim; XSS-safe at the Markdown render layer (#145, see sendMessage).
    // No HTML sanitizer (AgDR-0074 is rich-text-HTML-scoped).
    const trimmedContent = (content ?? '').trimEnd();

    if (replyToId) {
      const replyMsg = await this.prisma.message.findFirst({
        where: { id: replyToId, conversationId },
      });
      if (!replyMsg) throw new NotFoundException(`Reply message ${replyToId} not found`);
    }

    const mentionedUsers = await this.resolveMentionedUsers(trimmedContent);

    // Upload the objects first; roll them back if the DB insert fails.
    const uploadedKeys: string[] = [];
    try {
      const attachments: {
        minioKey: string;
        filename: string;
        mimeType: string;
        size: number;
      }[] = [];
      for (const f of files) {
        const minioKey = generateObjectKey(f.originalname);
        await this.storage.store(StorageBucket.Chat, minioKey, f.buffer, f.mimetype);
        uploadedKeys.push(minioKey);
        attachments.push({
          minioKey,
          filename: path.basename(f.originalname),
          mimeType: f.mimetype,
          size: f.buffer.length,
        });
      }

      const message = await this.prisma.message.create({
        data: {
          conversationId,
          senderId: userId,
          content: trimmedContent,
          status: MessageStatus.SENT,
          replyToId,
          mentions: {
            create: mentionedUsers.map((u) => ({ mentionedUserId: u.id })),
          },
          attachments: { create: attachments },
        },
        include: {
          sender: true,
          reactions: { include: { user: true } },
          mentions: { include: { mentionedUser: true } },
          replyTo: { include: { sender: true } },
          attachments: true,
        },
      });

      await this.prisma.conversation.update({
        where: { id: conversationId },
        data: { updatedAt: new Date() },
      });

      await this.emitMentionNotifications(userId, conversationId, message);

      return this.toMessageDto(message, userId, new Set());
    } catch (err) {
      await this.storage.removeMany(StorageBucket.Chat, uploadedKeys).catch(() => undefined);
      throw err;
    }
  }

  async markAsRead(userId: bigint, conversationId: bigint): Promise<void> {
    await this.verifyMembership(conversationId, userId);
    await this.prisma.conversationMember.updateMany({
      where: { conversationId, userId },
      data: { lastReadAt: new Date() },
    });
  }

  async getUnreadCount(userId: bigint): Promise<UnreadCountDto> {
    // Prisma.sql used here: COUNT with GROUP BY + HAVING is not supported by fluent queries.
    // Prisma.$queryRaw is acceptable per the OLS conventions — documented explicitly.
    const rows = await this.prisma.$queryRaw<{ unread_count: bigint }[]>(Prisma.sql`
      SELECT COUNT(m.id)::bigint AS unread_count
      FROM conversation_members cm
      LEFT JOIN messages m
        ON  m."conversationId" = cm."conversationId"
        AND (m."senderId" IS NULL OR m."senderId" != ${userId})
        AND m.status           != ${MessageStatus.DELETED}::"MessageStatus"
        AND m."createdAt"      >  COALESCE(cm."lastReadAt", '1970-01-01'::timestamptz)
      WHERE cm."userId" = ${userId}
        AND cm."leftAt" IS NULL
      GROUP BY cm."conversationId"
      HAVING COUNT(m.id) > 0
    `);

    return {
      count: rows.reduce((sum, r) => sum + Number(r.unread_count), 0),
    };
  }

  async deleteConversation(userId: bigint, conversationId: bigint): Promise<void> {
    const conv = await this.getConversationOrFail(conversationId);
    const membership = await this.getMembershipOrFail(conversationId, userId);

    if (conv.type !== ConversationType.DIRECT && membership.role !== ConversationMemberRole.OWNER) {
      throw new ForbiddenException('Only the owner can delete this group');
    }

    await this.prisma.conversation.delete({ where: { id: conversationId } });
  }

  async leaveConversation(userId: bigint, conversationId: bigint): Promise<void> {
    const conv = await this.getConversationOrFail(conversationId);
    if (conv.type === ConversationType.DIRECT) {
      throw new BadRequestException('Cannot leave a direct conversation');
    }
    await this.getMembershipOrFail(conversationId, userId);
    await this.prisma.conversationMember.updateMany({
      where: { conversationId, userId },
      data: { leftAt: new Date() },
    });
  }

  async updateNotificationPreferences(
    userId: bigint,
    conversationId: bigint,
    dto: NotificationPreferencesDto,
  ): Promise<void> {
    await this.verifyMembership(conversationId, userId);
    const now = new Date();
    const data: Record<string, Date | null> = {};
    if (dto.mutedMessages !== undefined) data.mutedMessagesAt = dto.mutedMessages ? now : null;
    if (dto.mutedMentions !== undefined) data.mutedMentionsAt = dto.mutedMentions ? now : null;
    await this.prisma.conversationMember.updateMany({
      where: { conversationId, userId },
      data,
    });
  }

  async updateConversation(
    userId: bigint,
    conversationId: bigint,
    dto: UpdateConversationDto,
  ): Promise<ConversationDto> {
    await this.verifyAdminOrOwner(conversationId, userId);
    const conv = await this.prisma.conversation.update({
      where: { id: conversationId },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.color !== undefined && { color: dto.color }),
        ...(dto.description !== undefined && { description: dto.description }),
        ...(dto.isPublic !== undefined && { isPublic: dto.isPublic }),
      },
      include: {
        members: { where: { leftAt: null }, include: { user: true } },
      },
    });
    return this.toConversationDto(conv, userId);
  }

  // ─── Messages ─────────────────────────────────────────────────────────────

  async editMessage(
    userId: bigint,
    conversationId: bigint,
    messageId: bigint,
    dto: EditMessageDto,
  ): Promise<MessageDto> {
    await this.verifyMembership(conversationId, userId);
    const msg = await this.getMessageOrFail(messageId, conversationId);

    if (msg.senderId !== userId) {
      throw new ForbiddenException('You can only edit your own messages');
    }
    if (msg.status === MessageStatus.DELETED) {
      throw new BadRequestException('Cannot edit a deleted message');
    }

    // Plain text stored verbatim; XSS-safe at the Markdown render layer (#145,
    // see sendMessage). No HTML sanitizer (AgDR-0074 is rich-text-HTML-scoped).
    const content = dto.content.trimEnd();
    if (!content) throw new BadRequestException('Le contenu ne peut pas être vide');

    await this.prisma.messageEdit.create({
      data: { messageId, previousContent: msg.content },
    });

    const mentionedUsers = await this.resolveMentionedUsers(content);
    await this.prisma.messageMention.deleteMany({ where: { messageId } });

    const updated = await this.prisma.message.update({
      where: { id: messageId },
      data: {
        content,
        editedAt: new Date(),
        mentions: {
          create: mentionedUsers.map((u) => ({ mentionedUserId: u.id })),
        },
      },
      include: {
        sender: true,
        reactions: { include: { user: true } },
        mentions: { include: { mentionedUser: true } },
        replyTo: { include: { sender: true } },
      },
    });

    return this.toMessageDto(updated, userId, new Set());
  }

  async getMessageEdits(
    userId: bigint,
    conversationId: bigint,
    messageId: bigint,
  ): Promise<MessageEditDto[]> {
    await this.verifyMembership(conversationId, userId);
    await this.getMessageOrFail(messageId, conversationId);

    const edits = await this.prisma.messageEdit.findMany({
      where: { messageId },
      orderBy: { editedAt: 'asc' },
    });

    return edits.map((e) => ({
      id: Number(e.id),
      previousContent: e.previousContent,
      editedAt: e.editedAt,
    }));
  }

  async deleteMessage(userId: bigint, conversationId: bigint, messageId: bigint): Promise<void> {
    await this.verifyMembership(conversationId, userId);
    const msg = await this.getMessageOrFail(messageId, conversationId);

    const membership = await this.getMembershipOrFail(conversationId, userId);
    const adminRoles: string[] = [ConversationMemberRole.OWNER, ConversationMemberRole.ADMIN];
    const isOwnerOrAdmin = adminRoles.includes(membership.role);

    if (msg.senderId !== userId && !isOwnerOrAdmin) {
      throw new ForbiddenException('You can only delete your own messages');
    }

    // Soft delete (AgDR-0205): mark deleted + timestamp, but PRESERVE the
    // original content for the audit trail. The placeholder is a render concern —
    // the client shows t('chat.messageDeleted') for DELETED messages and never
    // displays the stored body.
    await this.prisma.message.update({
      where: { id: messageId },
      data: {
        status: MessageStatus.DELETED,
        deletedAt: new Date(),
      },
    });
  }

  async toggleReaction(
    userId: bigint,
    conversationId: bigint,
    messageId: bigint,
    emoji: string,
  ): Promise<MessageDto> {
    await this.verifyMembership(conversationId, userId);
    await this.getMessageOrFail(messageId, conversationId);

    const existing = await this.prisma.messageReaction.findFirst({
      where: { messageId, userId, emoji },
    });

    if (existing) {
      await this.prisma.messageReaction.delete({ where: { id: existing.id } });
    } else {
      await this.prisma.messageReaction.create({
        data: { messageId, userId, emoji },
      });
    }

    const updated = await this.prisma.message.findUnique({
      where: { id: messageId },
      include: {
        sender: true,
        reactions: { include: { user: true } },
        mentions: { include: { mentionedUser: true } },
        replyTo: { include: { sender: true } },
      },
    });

    return this.toMessageDto(updated!, userId, new Set());
  }

  // ─── Groups & Channels ────────────────────────────────────────────────────

  async createGroup(userId: bigint, dto: CreateGroupConversationDto): Promise<ConversationDto> {
    const extraIds = (dto.memberIds ?? []).map(BigInt).filter((id) => id !== userId);
    const memberIds = [userId, ...extraIds];

    const conv = await this.prisma.conversation.create({
      data: {
        type: ConversationType.GROUP,
        name: dto.name,
        members: {
          create: memberIds.map((id, i) => ({
            userId: id,
            role: i === 0 ? ConversationMemberRole.OWNER : ConversationMemberRole.MEMBER,
          })),
        },
      },
      include: { members: { include: { user: true } } },
    });

    return this.toConversationDto(conv, userId);
  }

  async createChannel(userId: bigint, dto: CreateChannelDto): Promise<ConversationDto> {
    const conv = await this.prisma.conversation.create({
      data: {
        type: ConversationType.CHANNEL,
        name: dto.name,
        description: dto.description,
        isPublic: dto.isPublic ?? true,
        members: {
          create: [{ userId, role: ConversationMemberRole.OWNER }],
        },
      },
      include: { members: { include: { user: true } } },
    });

    return this.toConversationDto(conv, userId);
  }

  async getPublicChannels(): Promise<ConversationDto[]> {
    // AgDR-0133 data-minimisation: the "browse public channels to join" view is
    // reachable by ANY authenticated principal (incl. a GUEST JWT) who is not a
    // member, so it must NOT disclose the member roster — every member's email is
    // PII. We expose only the channel metadata; the roster (toMemberDto → email)
    // is intentionally omitted (empty members array, contract unchanged).
    const channels = await this.prisma.conversation.findMany({
      where: { type: ConversationType.CHANNEL, isPublic: true },
      orderBy: { createdAt: 'desc' },
    });

    return channels.map((c) => {
      const dto = new ConversationDto();
      dto.id = Number(c.id);
      dto.type = c.type;
      dto.name = c.name;
      dto.color = c.color;
      dto.description = c.description;
      dto.isPublic = c.isPublic;
      dto.updatedAt = c.updatedAt;
      // No roster, no PII.
      dto.members = [];
      dto.lastMessage = null;
      dto.unreadCount = 0;
      dto.mentionCount = 0;
      return dto;
    });
  }

  async joinChannel(userId: bigint, conversationId: bigint): Promise<ConversationDto> {
    const conv = await this.getConversationOrFail(conversationId);
    if (conv.type !== ConversationType.CHANNEL) {
      throw new BadRequestException("Cette conversation n'est pas un channel");
    }
    if (!conv.isPublic) throw new ForbiddenException('This channel is private');

    const existing = await this.prisma.conversationMember.findUnique({
      where: { conversationId_userId: { conversationId, userId } },
    });

    if (existing?.leftAt) {
      await this.prisma.conversationMember.update({
        where: { id: existing.id },
        data: { leftAt: null, joinedAt: new Date() },
      });
    } else if (!existing) {
      await this.prisma.conversationMember.create({
        data: { conversationId, userId, role: ConversationMemberRole.MEMBER },
      });
    }

    const updated = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
      include: {
        members: { where: { leftAt: null }, include: { user: true } },
      },
    });

    return this.toConversationDto(updated!, userId);
  }

  async addMembers(
    userId: bigint,
    conversationId: bigint,
    memberIds: number[],
  ): Promise<ConversationDto> {
    await this.verifyAdminOrOwner(conversationId, userId);

    await this.prisma.$transaction(async (tx) => {
      for (const id of memberIds) {
        const memberId = BigInt(id);
        const existing = await tx.conversationMember.findUnique({
          where: {
            conversationId_userId: { conversationId, userId: memberId },
          },
        });
        if (existing?.leftAt) {
          await tx.conversationMember.update({
            where: { id: existing.id },
            data: { leftAt: null },
          });
        } else if (!existing) {
          await tx.conversationMember.create({
            data: {
              conversationId,
              userId: memberId,
              role: ConversationMemberRole.MEMBER,
            },
          });
        }
      }
    });

    const conv = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
      include: {
        members: { where: { leftAt: null }, include: { user: true } },
      },
    });

    return this.toConversationDto(conv!, userId);
  }

  async removeMember(userId: bigint, conversationId: bigint, targetUserId: bigint): Promise<void> {
    await this.verifyAdminOrOwner(conversationId, userId);
    if (userId === targetUserId)
      throw new BadRequestException('Use /leave to leave the conversation');

    const membership = await this.prisma.conversationMember.findUnique({
      where: {
        conversationId_userId: { conversationId, userId: targetUserId },
      },
    });
    if (!membership) throw new NotFoundException('Member not found');

    await this.prisma.conversationMember.update({
      where: { id: membership.id },
      data: { leftAt: new Date() },
    });
  }

  async updateMemberRole(
    userId: bigint,
    conversationId: bigint,
    targetUserId: bigint,
    role: ConversationMemberRole,
  ): Promise<void> {
    const membership = await this.getMembershipOrFail(conversationId, userId);
    if (membership.role !== ConversationMemberRole.OWNER) {
      throw new ForbiddenException('Only the owner can change roles');
    }
    if (userId === targetUserId) {
      throw new BadRequestException('Cannot change your own role');
    }

    const target = await this.prisma.conversationMember.findUnique({
      where: {
        conversationId_userId: { conversationId, userId: targetUserId },
      },
    });
    if (!target) throw new NotFoundException('Member not found');

    await this.prisma.conversationMember.update({
      where: { id: target.id },
      data: { role },
    });
  }

  // ─── Blocks ───────────────────────────────────────────────────────────────

  async blockUser(userId: bigint, blockedId: bigint): Promise<UserBlockDto> {
    if (userId === blockedId) throw new BadRequestException('Cannot block yourself');

    const user = await this.prisma.user.findUnique({
      where: { id: blockedId },
    });
    if (!user) throw new NotFoundException(`User ${blockedId} not found`);

    const existing = await this.prisma.userBlock.findUnique({
      where: { blockerId_blockedId: { blockerId: userId, blockedId } },
    });
    if (existing) throw new ConflictException('User already blocked');

    const block = await this.prisma.userBlock.create({
      data: { blockerId: userId, blockedId },
      include: { blocked: true },
    });

    return this.toUserBlockDto(block);
  }

  async unblockUser(userId: bigint, blockedId: bigint): Promise<void> {
    const block = await this.prisma.userBlock.findUnique({
      where: { blockerId_blockedId: { blockerId: userId, blockedId } },
    });
    if (!block) throw new NotFoundException('Block not found');
    await this.prisma.userBlock.delete({ where: { id: block.id } });
  }

  async getBlocks(userId: bigint): Promise<UserBlockDto[]> {
    const blocks = await this.prisma.userBlock.findMany({
      where: { blockerId: userId },
      include: { blocked: true },
      orderBy: { createdAt: 'desc' },
    });
    return blocks.map((b) => this.toUserBlockDto(b));
  }

  // ─── Private helpers ──────────────────────────────────────────────────────

  private async verifyMembership(conversationId: bigint, userId: bigint): Promise<void> {
    const conv = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
    });
    if (!conv) throw new NotFoundException('Conversation not found');
    const m = await this.prisma.conversationMember.findFirst({
      where: { conversationId, userId, leftAt: null },
    });
    if (!m) throw new ForbiddenException('You are not a member of this conversation');
  }

  private async getMembershipOrFail(
    conversationId: bigint,
    userId: bigint,
  ): Promise<ConversationMember> {
    const m = await this.prisma.conversationMember.findFirst({
      where: { conversationId, userId, leftAt: null },
    });
    if (!m) throw new ForbiddenException('You are not a member of this conversation');
    return m;
  }

  private async verifyAdminOrOwner(conversationId: bigint, userId: bigint): Promise<void> {
    const m = await this.getMembershipOrFail(conversationId, userId);
    if (m.role !== ConversationMemberRole.OWNER && m.role !== ConversationMemberRole.ADMIN) {
      throw new ForbiddenException('Insufficient permissions');
    }
  }

  private async getConversationOrFail(conversationId: bigint): Promise<Conversation> {
    const conv = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
    });
    if (!conv) throw new NotFoundException(`Conversation ${conversationId} not found`);
    return conv;
  }

  private async getMessageOrFail(messageId: bigint, conversationId: bigint): Promise<Message> {
    const msg = await this.prisma.message.findFirst({
      where: { id: messageId, conversationId },
    });
    if (!msg) throw new NotFoundException(`Message ${messageId} not found`);
    return msg;
  }

  async openChatFileStream(
    userId: bigint,
    minioKey: string,
  ): Promise<{ stream: Readable; filename: string; mimeType: string }> {
    const attachment = await this.prisma.messageAttachment.findUnique({
      where: { minioKey },
      select: {
        filename: true,
        mimeType: true,
        message: { select: { conversationId: true } },
      },
    });
    if (!attachment) throw new ForbiddenException('Unauthorized access');
    const member = await this.prisma.conversationMember.findFirst({
      where: {
        conversationId: attachment.message.conversationId,
        userId,
        leftAt: null,
      },
    });
    if (!member) throw new ForbiddenException('Unauthorized access');

    const exists = await this.storage.exists(StorageBucket.Chat, minioKey);
    if (!exists) throw new NotFoundException('File not found');

    return {
      stream: await this.storage.loadStream(StorageBucket.Chat, minioKey),
      filename: attachment.filename,
      mimeType: attachment.mimeType,
    };
  }

  private async getBlockedIds(userId: bigint): Promise<Set<bigint>> {
    const blocks = await this.prisma.userBlock.findMany({
      where: { blockerId: userId },
      select: { blockedId: true },
    });
    return new Set(blocks.map((b) => b.blockedId));
  }

  /**
   * Reject contact between two users when a block exists in EITHER direction.
   * A block must block (OWASP ASVS V4 — enforce the access decision consistently):
   * the blocker must not be reachable, and the blocked user must not be able to
   * reach the blocker. Mirrors WhatsApp/Signal/Slack semantics — block prevents
   * contact, it does not merely hide content (the read-side masking in
   * {@link getMessages} is the complement, not a substitute).
   */
  private async assertNotBlocked(userA: bigint, userB: bigint): Promise<void> {
    const block = await this.prisma.userBlock.findFirst({
      where: {
        OR: [
          { blockerId: userA, blockedId: userB },
          { blockerId: userB, blockedId: userA },
        ],
      },
      select: { id: true },
    });
    if (block) throw new ForbiddenException('Messaging is blocked between these users');
  }

  /**
   * For a DIRECT conversation, enforce the block on the send path against the
   * other participant. No-op for GROUP/CHANNEL conversations (a block is a
   * one-to-one relationship; group membership is governed separately).
   */
  private async assertNoDirectBlock(conversationId: bigint, userId: bigint): Promise<void> {
    const conv = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
      select: { type: true },
    });
    if (conv?.type !== ConversationType.DIRECT) return;

    const others = await this.prisma.conversationMember.findMany({
      where: { conversationId, userId: { not: userId }, leftAt: null },
      select: { userId: true },
    });
    for (const other of others) {
      await this.assertNotBlocked(userId, other.userId);
    }
  }

  /**
   * Notify each @-mentioned user (excluding the sender) that they were
   * mentioned in a message. Routed through the canonical NotificationService
   * writer (#626); the client localizes from `type` + `metadata`.
   */
  private async emitMentionNotifications(
    senderId: bigint,
    conversationId: bigint,
    message: Message & {
      sender: User | null;
      mentions: (MessageMention & { mentionedUser: User })[];
    },
  ): Promise<void> {
    const recipientIds = message.mentions
      .map((m) => m.mentionedUserId)
      .filter((id) => id !== senderId);
    if (recipientIds.length === 0) return;
    const senderName = this.fullName(message.sender) || 'Someone';
    await this.notifications.createMany(recipientIds, {
      type: 'MENTION_RECEIVED',
      title: `${senderName} mentioned you`,
      message: message.content,
      metadata: { sender: senderName },
      actionUrl: `/lab/messaging?conversation=${conversationId}`,
    });
  }

  private async resolveMentionedUsers(content: string): Promise<User[]> {
    const emails = [...content.matchAll(MENTION_REGEX)].map((m) => m[1]!);
    const unique = [...new Set(emails)];
    if (unique.length === 0) return [];
    return this.prisma.user.findMany({ where: { email: { in: unique } } });
  }

  // ─── Mappers ──────────────────────────────────────────────────────────────

  private fullName(user?: { firstName: string; lastName: string } | null): string {
    return user ? `${user.firstName} ${user.lastName}`.trim() : '';
  }

  private toConversationDto(
    conv: Conversation & { members: (ConversationMember & { user: User })[] },
    _userId: bigint,
  ): ConversationDto {
    const dto = new ConversationDto();
    dto.id = Number(conv.id);
    dto.type = conv.type;
    dto.name = conv.name;
    dto.color = conv.color;
    dto.description = conv.description;
    dto.isPublic = conv.isPublic;
    dto.updatedAt = conv.updatedAt;
    dto.members = conv.members.map((m) => this.toMemberDto(m));
    dto.lastMessage = null;
    dto.unreadCount = 0;
    dto.mentionCount = 0;
    return dto;
  }

  private toMemberDto(m: ConversationMember & { user: User }): ConversationMemberDto {
    const dto = new ConversationMemberDto();
    dto.userId = Number(m.userId);
    dto.fullName = this.fullName(m.user);
    dto.email = m.user.email;
    dto.avatarId = m.user.avatarId;
    dto.role = m.role;
    dto.mutedMessages = m.mutedMessagesAt !== null;
    dto.mutedMentions = m.mutedMentionsAt !== null;
    return dto;
  }

  private toMessageDto(
    msg: Message & {
      sender: User | null;
      reactions: (MessageReaction & { user: User })[];
      mentions: (MessageMention & { mentionedUser: User })[];
      replyTo?: (Message & { sender: User | null }) | null;
      attachments?: MessageAttachment[];
    },
    _currentUserId: bigint,
    _blockedIds: Set<bigint>,
  ): MessageDto {
    const dto = new MessageDto();
    dto.id = Number(msg.id);
    dto.conversationId = Number(msg.conversationId);
    dto.senderId = msg.senderId ? Number(msg.senderId) : 0;
    dto.senderName = msg.sender ? this.fullName(msg.sender) : 'Système';
    dto.senderAvatarId = msg.sender ? msg.sender.avatarId : null;
    // AgDR-0205: never expose a deleted message's preserved body to clients —
    // the audit copy stays in the DB; the client renders the [deleted] placeholder.
    dto.content = msg.status === MessageStatus.DELETED ? '' : msg.content;
    dto.status = msg.status;
    dto.editedAt = msg.editedAt;
    dto.createdAt = msg.createdAt;

    if (msg.replyTo) {
      const reply = new MessageReplyDto();
      reply.id = Number(msg.replyTo.id);
      reply.senderName = this.fullName(msg.replyTo.sender);
      reply.contentPreview =
        msg.replyTo.status === MessageStatus.DELETED ? '' : msg.replyTo.content.slice(0, 100);
      dto.replyTo = reply;
    } else {
      dto.replyTo = null;
    }

    dto.reactions = msg.reactions.map((r) => ({
      userId: Number(r.userId),
      userFullName: this.fullName(r.user),
      emoji: r.emoji,
    }));

    dto.mentions = msg.mentions.map((m) => ({
      userId: Number(m.mentionedUserId),
      fullName: this.fullName(m.mentionedUser),
    }));

    dto.attachments = (msg.attachments ?? []).map((a) => ({
      id: Number(a.id),
      filename: a.filename,
      mimeType: a.mimeType,
      size: a.size,
      downloadUrl: `messaging/chat-files/${a.minioKey}/download`,
    }));
    return dto;
  }

  private toUserBlockDto(block: UserBlock & { blocked: User }): UserBlockDto {
    const dto = new UserBlockDto();
    dto.userId = Number(block.blockedId);
    dto.fullName = this.fullName(block.blocked);
    dto.email = block.blocked.email;
    dto.blockedAt = block.createdAt;
    return dto;
  }
}
