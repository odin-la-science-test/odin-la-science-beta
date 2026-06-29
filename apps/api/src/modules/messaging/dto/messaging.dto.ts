import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ConversationMemberRole, ConversationType, MessageStatus } from '@prisma/client';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

// ─── Response DTOs ───────────────────────────────────────────────────────────

// AgDR-0080 — flat shapes matching the FE types + ws-schemas (the gateway emits
// these DTOs over the socket, so REST and WS now share one canonical shape).

export class MessageReactionDto {
  @ApiProperty() userId!: number;
  @ApiProperty() userFullName!: string;
  @ApiProperty() emoji!: string;
}

export class MessageMentionDto {
  @ApiProperty() userId!: number;
  @ApiProperty() fullName!: string;
}

export class MessageEditDto {
  @ApiProperty() id!: number;
  @ApiProperty() previousContent!: string;
  @ApiProperty() editedAt!: Date;
}

export class MessageReplyDto {
  @ApiProperty() id!: number;
  @ApiProperty() senderName!: string;
  @ApiProperty() contentPreview!: string;
}

export class MessageAttachmentDto {
  @ApiProperty() id!: number;
  @ApiProperty() filename!: string;
  @ApiProperty() mimeType!: string;
  @ApiProperty() size!: number;
  /** Relative API path of the authenticated download endpoint. */
  @ApiProperty() downloadUrl!: string;
}

export class MessageDto {
  @ApiProperty() id!: number;
  @ApiProperty() conversationId!: number;
  @ApiProperty() senderId!: number;
  @ApiProperty() senderName!: string;
  @ApiPropertyOptional({ type: String, nullable: true }) senderAvatarId!: string | null;
  @ApiProperty() content!: string;
  @ApiProperty({ enum: MessageStatus }) status!: MessageStatus;
  @ApiProperty() createdAt!: Date;
  @ApiPropertyOptional({ type: Date, nullable: true }) editedAt!: Date | null;
  @ApiProperty({ type: [MessageMentionDto] }) mentions!: MessageMentionDto[];
  @ApiProperty({ type: [MessageReactionDto] }) reactions!: MessageReactionDto[];
  @ApiPropertyOptional({ type: MessageReplyDto, nullable: true })
  replyTo!: MessageReplyDto | null;
  @ApiProperty({ type: [MessageAttachmentDto] })
  attachments!: MessageAttachmentDto[];
}

export class ConversationMemberDto {
  @ApiProperty() userId!: number;
  @ApiProperty() fullName!: string;
  @ApiProperty() email!: string;
  @ApiPropertyOptional({ type: String, nullable: true }) avatarId!: string | null;
  @ApiProperty({ enum: ConversationMemberRole }) role!: ConversationMemberRole;
  @ApiProperty() mutedMessages!: boolean;
  @ApiProperty() mutedMentions!: boolean;
}

export class ConversationDto {
  @ApiProperty() id!: number;
  @ApiProperty({ enum: ConversationType }) type!: ConversationType;
  @ApiPropertyOptional({ type: String, nullable: true }) name!: string | null;
  @ApiPropertyOptional({ type: String, nullable: true }) color!: string | null;
  @ApiPropertyOptional({ type: String, nullable: true }) description!: string | null;
  @ApiPropertyOptional({ type: Boolean, nullable: true }) isPublic!: boolean | null;
  @ApiProperty({ type: [ConversationMemberDto] })
  members!: ConversationMemberDto[];
  @ApiPropertyOptional({ type: MessageDto, nullable: true })
  lastMessage!: MessageDto | null;
  @ApiProperty() unreadCount!: number;
  @ApiProperty() mentionCount!: number;
  @ApiProperty() updatedAt!: Date;
}

export class UnreadCountDto {
  @ApiProperty() count!: number;
}

export class UserBlockDto {
  @ApiProperty() userId!: number;
  @ApiProperty() fullName!: string;
  @ApiProperty() email!: string;
  @ApiProperty() blockedAt!: Date;
}

// ─── Input DTOs (AgDR-0065 — Zod, migrated from class-validator) ─────────────

// `.int().positive()` on every id (#738): the service feeds these to `BigInt(...)`
// (and on to Prisma `int8` columns), where a fractional value throws a
// `RangeError` → unhandled 500. `.int()` rejects fractions at the edge with a 400;
// `.positive()` rejects 0/negatives that can never match a real row.
export const CreateDirectConversationSchema = z.strictObject({
  recipientId: z.int().positive(),
});

export class CreateDirectConversationDto extends createZodDto(CreateDirectConversationSchema) {}

export const CreateGroupConversationSchema = z.strictObject({
  name: z.string().min(1).max(255),
  memberIds: z.array(z.int().positive()).optional(),
});

export class CreateGroupConversationDto extends createZodDto(CreateGroupConversationSchema) {}

export const CreateChannelSchema = z.strictObject({
  name: z.string().min(1).max(255),
  description: z.string().max(1000).optional(),
  isPublic: z.boolean().optional(),
});

export class CreateChannelDto extends createZodDto(CreateChannelSchema) {}

export const SendMessageSchema = z.strictObject({
  content: z.string().min(1).max(10000),
  replyToId: z.int().positive().optional(),
});

export class SendMessageDto extends createZodDto(SendMessageSchema) {}

export const EditMessageSchema = z.strictObject({
  content: z.string().min(1).max(10000),
});

export class EditMessageDto extends createZodDto(EditMessageSchema) {}

export const AddReactionSchema = z.strictObject({
  emoji: z.string().min(1).max(50),
});

export class AddReactionDto extends createZodDto(AddReactionSchema) {}

export const UpdateConversationSchema = z.strictObject({
  name: z.string().max(255).optional(),
  color: z.string().max(50).optional(),
  description: z.string().max(1000).optional(),
  // Channel visibility — the FE updates channels via this endpoint (AgDR-0080).
  isPublic: z.boolean().optional(),
});

export class UpdateConversationDto extends createZodDto(UpdateConversationSchema) {}

export const NotificationPreferencesSchema = z.strictObject({
  mutedMessages: z.boolean().optional(),
  mutedMentions: z.boolean().optional(),
});

export class NotificationPreferencesDto extends createZodDto(NotificationPreferencesSchema) {}

export const BlockUserSchema = z.strictObject({
  blockedUserId: z.int().positive(),
});

export class BlockUserDto extends createZodDto(BlockUserSchema) {}

export const AddMembersSchema = z.strictObject({
  memberIds: z.array(z.int().positive()),
});

export class AddMembersDto extends createZodDto(AddMembersSchema) {}

export const UpdateMemberRoleSchema = z.strictObject({
  role: z.enum(ConversationMemberRole),
});

export class UpdateMemberRoleDto extends createZodDto(UpdateMemberRoleSchema) {}
