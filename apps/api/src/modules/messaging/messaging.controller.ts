import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  Res,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiConsumes,
  ApiOperation,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';

import { CurrentUser } from '../../auth/current-user.decorator';
import { DenyGuestGuard } from '../../auth/deny-guest.guard';
import type { AuthUser } from '../../auth/jwt.strategy';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import {
  ApiCollectionResponse,
  type Collection,
  toCollection,
} from '../../common/dto/collection.dto';
import { ApiPageResponse, type Page, toPage } from '../../common/dto/page.dto';
import { sendFile } from '../../common/storage/file-delivery';
import { MAX_CHAT_ATTACHMENTS_PER_MESSAGE } from '../../common/storage/file-policies';
import {
  IdPipe,
  PagePipe,
  ParseBoundedIntPipe,
} from '../../common/validation/parse-bounded-int.pipe';
import { Idempotent } from '../idempotency/idempotent.decorator';
import {
  AddMembersDto,
  AddReactionDto,
  BlockUserDto,
  ConversationDto,
  CreateChannelDto,
  CreateDirectConversationDto,
  CreateGroupConversationDto,
  EditMessageDto,
  MessageDto,
  MessageEditDto,
  NotificationPreferencesDto,
  SendMessageDto,
  UnreadCountDto,
  UpdateConversationDto,
  UpdateMemberRoleDto,
  UserBlockDto,
} from './dto/messaging.dto';
import { MessagingGateway } from './messaging.gateway';
import { MessagingService } from './messaging.service';

const SAFE_KEY_RE = /^[\w.-]+$/;

// Conversation messages page size defaults to 50 (vs the collection-wide 20).
const MessagesSizePipe = new ParseBoundedIntPipe({
  min: 1,
  max: 200,
  defaultValue: 50,
});

@ApiTags('Messaging')
@ApiBearerAuth()
@ApiResponse({ status: 401, description: 'Not authenticated' })
@ApiResponse({
  status: 403,
  description: 'Access forbidden (guest not authorized)',
})
@Controller('messaging')
@UseGuards(JwtAuthGuard)
export class MessagingController {
  constructor(
    private readonly messagingService: MessagingService,
    private readonly messagingGateway: MessagingGateway,
  ) {}

  // ─── Conversations ────────────────────────────────────────────────────────

  @Post('conversations/direct')
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(DenyGuestGuard)
  @ApiOperation({ summary: 'Get or create a direct conversation (DM)' })
  @ApiResponse({ status: 201, type: ConversationDto })
  async getOrCreateDirect(
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateDirectConversationDto,
  ): Promise<ConversationDto> {
    const conversation = await this.messagingService.getOrCreateDirect(
      BigInt(user.id),
      BigInt(dto.recipientId),
    );
    await this.messagingGateway.joinConversationRoom(BigInt(user.id), BigInt(conversation.id));
    return conversation;
  }

  @Post('conversations/group')
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(DenyGuestGuard)
  @ApiOperation({ summary: 'Create a group conversation' })
  @ApiResponse({ status: 201, type: ConversationDto })
  async createGroup(
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateGroupConversationDto,
  ): Promise<ConversationDto> {
    return this.messagingService.createGroup(BigInt(user.id), dto);
  }

  @Post('conversations/channel')
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(DenyGuestGuard)
  @ApiOperation({ summary: 'Create a channel' })
  @ApiResponse({ status: 201, type: ConversationDto })
  async createChannel(
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateChannelDto,
  ): Promise<ConversationDto> {
    return this.messagingService.createChannel(BigInt(user.id), dto);
  }

  @Get('conversations')
  @ApiOperation({ summary: 'List my conversations' })
  @ApiCollectionResponse(ConversationDto)
  async getMyConversations(@CurrentUser() user: AuthUser): Promise<Collection<ConversationDto>> {
    return toCollection(await this.messagingService.getMyConversations(BigInt(user.id)));
  }

  @Get('channels')
  @ApiOperation({ summary: 'List public channels' })
  @ApiCollectionResponse(ConversationDto)
  async getPublicChannels(): Promise<Collection<ConversationDto>> {
    return toCollection(await this.messagingService.getPublicChannels());
  }

  @Get('unread-count')
  @ApiOperation({ summary: 'Number of unread messages' })
  @ApiResponse({ status: 200, type: UnreadCountDto })
  async getUnreadCount(@CurrentUser() user: AuthUser): Promise<UnreadCountDto> {
    return this.messagingService.getUnreadCount(BigInt(user.id));
  }

  @Patch('conversations/:id')
  @UseGuards(DenyGuestGuard)
  @ApiOperation({ summary: 'Update name / color / description' })
  @ApiResponse({ status: 200, type: ConversationDto })
  async updateConversation(
    @CurrentUser() user: AuthUser,
    @Param('id', IdPipe) id: number,
    @Body() dto: UpdateConversationDto,
  ): Promise<ConversationDto> {
    const conversation = await this.messagingService.updateConversation(
      BigInt(user.id),
      BigInt(id),
      dto,
    );
    this.messagingGateway.emitConversationUpdate(conversation);
    return conversation;
  }

  @Delete('conversations/:id')
  @UseGuards(DenyGuestGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a conversation' })
  @ApiResponse({ status: 204 })
  async deleteConversation(
    @CurrentUser() user: AuthUser,
    @Param('id', IdPipe) id: number,
  ): Promise<void> {
    return this.messagingService.deleteConversation(BigInt(user.id), BigInt(id));
  }

  @Post('conversations/:id/join')
  @UseGuards(DenyGuestGuard)
  @ApiOperation({ summary: 'Join a public channel' })
  @ApiResponse({ status: 200, type: ConversationDto })
  async joinChannel(
    @CurrentUser() user: AuthUser,
    @Param('id', IdPipe) id: number,
  ): Promise<ConversationDto> {
    const conversation = await this.messagingService.joinChannel(BigInt(user.id), BigInt(id));
    await this.messagingGateway.joinConversationRoom(BigInt(user.id), BigInt(id));
    return conversation;
  }

  @Post('conversations/:id/leave')
  @UseGuards(DenyGuestGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Leave a group conversation' })
  @ApiResponse({ status: 204 })
  async leaveConversation(
    @CurrentUser() user: AuthUser,
    @Param('id', IdPipe) id: number,
  ): Promise<void> {
    return this.messagingService.leaveConversation(BigInt(user.id), BigInt(id));
  }

  @Patch('conversations/:id/read')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Mark all messages as read' })
  @ApiResponse({ status: 204 })
  async markAsRead(@CurrentUser() user: AuthUser, @Param('id', IdPipe) id: number): Promise<void> {
    return this.messagingService.markAsRead(BigInt(user.id), BigInt(id));
  }

  @Patch('conversations/:id/notification-preferences')
  @UseGuards(DenyGuestGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Update notification preferences' })
  @ApiResponse({ status: 204 })
  async updateNotificationPreferences(
    @CurrentUser() user: AuthUser,
    @Param('id', IdPipe) id: number,
    @Body() dto: NotificationPreferencesDto,
  ): Promise<void> {
    return this.messagingService.updateNotificationPreferences(BigInt(user.id), BigInt(id), dto);
  }

  // ─── Members ──────────────────────────────────────────────────────────────

  @Post('conversations/:id/members')
  @UseGuards(DenyGuestGuard)
  @ApiOperation({ summary: 'Add members to a group' })
  @ApiResponse({ status: 200, type: ConversationDto })
  async addMembers(
    @CurrentUser() user: AuthUser,
    @Param('id', IdPipe) id: number,
    @Body() dto: AddMembersDto,
  ): Promise<ConversationDto> {
    return this.messagingService.addMembers(BigInt(user.id), BigInt(id), dto.memberIds);
  }

  @Delete('conversations/:id/members/:userId')
  @UseGuards(DenyGuestGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remove a member from the group' })
  @ApiResponse({ status: 204 })
  async removeMember(
    @CurrentUser() user: AuthUser,
    @Param('id', IdPipe) id: number,
    @Param('userId', IdPipe) targetUserId: number,
  ): Promise<void> {
    return this.messagingService.removeMember(BigInt(user.id), BigInt(id), BigInt(targetUserId));
  }

  @Patch('conversations/:id/members/:userId/role')
  @UseGuards(DenyGuestGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Update a member's role" })
  @ApiResponse({ status: 204 })
  async updateMemberRole(
    @CurrentUser() user: AuthUser,
    @Param('id', IdPipe) id: number,
    @Param('userId', IdPipe) targetUserId: number,
    @Body() dto: UpdateMemberRoleDto,
  ): Promise<void> {
    return this.messagingService.updateMemberRole(
      BigInt(user.id),
      BigInt(id),
      BigInt(targetUserId),
      dto.role,
    );
  }

  // ─── Messages ─────────────────────────────────────────────────────────────

  @Get('conversations/:id/messages')
  @ApiOperation({ summary: 'Paginated messages of a conversation' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'size', required: false, type: Number })
  @ApiPageResponse(MessageDto)
  async getMessages(
    @CurrentUser() user: AuthUser,
    @Param('id', IdPipe) id: number,
    @Query('page', PagePipe) page: number,
    @Query('size', MessagesSizePipe) size: number,
  ): Promise<Page<MessageDto>> {
    const { messages, totalElements } = await this.messagingService.getMessages(
      BigInt(user.id),
      BigInt(id),
      page,
      size,
    );
    return toPage(messages, { totalElements, page, size });
  }

  @Post('conversations/:id/messages')
  @Idempotent()
  @UseGuards(DenyGuestGuard)
  @ApiOperation({ summary: 'Send a message' })
  @ApiResponse({ status: 201, type: MessageDto })
  async sendMessage(
    @CurrentUser() user: AuthUser,
    @Param('id', IdPipe) id: number,
    @Body() dto: SendMessageDto,
  ): Promise<MessageDto> {
    const message = await this.messagingService.sendMessage(BigInt(user.id), BigInt(id), dto);
    this.messagingGateway.emitNewMessage(BigInt(id), message);
    return message;
  }

  @Post('conversations/:id/messages/attachments')
  @UseGuards(DenyGuestGuard)
  @UseInterceptors(
    FilesInterceptor('files', MAX_CHAT_ATTACHMENTS_PER_MESSAGE, {
      limits: { fileSize: 25 * 1024 * 1024 },
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Send a message with file attachments (multipart)' })
  @ApiResponse({ status: 201, type: MessageDto })
  async sendMessageWithAttachments(
    @CurrentUser() user: AuthUser,
    @Param('id', IdPipe) id: number,
    @UploadedFiles() files: Express.Multer.File[],
    @Body() body: Record<string, unknown>,
  ): Promise<MessageDto> {
    const content = typeof body.content === 'string' ? body.content : '';
    const replyToRaw = body.replyToId;
    const replyToId =
      typeof replyToRaw === 'string' && replyToRaw.length > 0 ? BigInt(replyToRaw) : null;
    const message = await this.messagingService.sendMessageWithAttachments(
      BigInt(user.id),
      BigInt(id),
      content,
      replyToId,
      (files ?? []).map((f) => ({
        buffer: f.buffer,
        originalname: f.originalname,
        mimetype: f.mimetype,
      })),
    );
    this.messagingGateway.emitNewMessage(BigInt(id), message);
    return message;
  }

  @Patch('conversations/:id/messages/:msgId')
  @UseGuards(DenyGuestGuard)
  @ApiOperation({ summary: 'Edit a message' })
  @ApiResponse({ status: 200, type: MessageDto })
  async editMessage(
    @CurrentUser() user: AuthUser,
    @Param('id', IdPipe) id: number,
    @Param('msgId', IdPipe) msgId: number,
    @Body() dto: EditMessageDto,
  ): Promise<MessageDto> {
    const message = await this.messagingService.editMessage(
      BigInt(user.id),
      BigInt(id),
      BigInt(msgId),
      dto,
    );
    this.messagingGateway.emitEditedMessage(BigInt(id), message);
    return message;
  }

  @Get('conversations/:id/messages/:msgId/edits')
  @ApiOperation({ summary: 'Edit history of a message' })
  @ApiCollectionResponse(MessageEditDto)
  async getMessageEdits(
    @CurrentUser() user: AuthUser,
    @Param('id', IdPipe) id: number,
    @Param('msgId', IdPipe) msgId: number,
  ): Promise<Collection<MessageEditDto>> {
    return toCollection(
      await this.messagingService.getMessageEdits(BigInt(user.id), BigInt(id), BigInt(msgId)),
    );
  }

  @Delete('conversations/:id/messages/:msgId')
  @UseGuards(DenyGuestGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a message' })
  @ApiResponse({ status: 204 })
  async deleteMessage(
    @CurrentUser() user: AuthUser,
    @Param('id', IdPipe) id: number,
    @Param('msgId', IdPipe) msgId: number,
  ): Promise<void> {
    await this.messagingService.deleteMessage(BigInt(user.id), BigInt(id), BigInt(msgId));
    this.messagingGateway.emitDeletedMessage(BigInt(id), msgId);
  }

  @Post('conversations/:id/messages/:msgId/reactions')
  @UseGuards(DenyGuestGuard)
  @ApiOperation({ summary: 'Toggle an emoji reaction' })
  @ApiResponse({ status: 200, type: MessageDto })
  async toggleReaction(
    @CurrentUser() user: AuthUser,
    @Param('id', IdPipe) id: number,
    @Param('msgId', IdPipe) msgId: number,
    @Body() dto: AddReactionDto,
  ): Promise<MessageDto> {
    const message = await this.messagingService.toggleReaction(
      BigInt(user.id),
      BigInt(id),
      BigInt(msgId),
      dto.emoji,
    );
    this.messagingGateway.emitReactionUpdate(BigInt(id), message);
    return message;
  }

  // ─── Blocks ───────────────────────────────────────────────────────────────

  @Get('blocks')
  @ApiOperation({ summary: 'List blocked users' })
  @ApiCollectionResponse(UserBlockDto)
  async getBlocks(@CurrentUser() user: AuthUser): Promise<Collection<UserBlockDto>> {
    return toCollection(await this.messagingService.getBlocks(BigInt(user.id)));
  }

  @Post('blocks')
  @UseGuards(DenyGuestGuard)
  @ApiOperation({ summary: 'Block a user' })
  @ApiResponse({ status: 201, type: UserBlockDto })
  async blockUser(@CurrentUser() user: AuthUser, @Body() dto: BlockUserDto): Promise<UserBlockDto> {
    return this.messagingService.blockUser(BigInt(user.id), BigInt(dto.blockedUserId));
  }

  @Delete('blocks/:userId')
  @UseGuards(DenyGuestGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Unblock a user' })
  @ApiResponse({ status: 204 })
  async unblockUser(
    @CurrentUser() user: AuthUser,
    @Param('userId', IdPipe) userId: number,
  ): Promise<void> {
    return this.messagingService.unblockUser(BigInt(user.id), BigInt(userId));
  }

  // ─── Chat files ───────────────────────────────────────────────────────────

  @Get('chat-files/:key/download')
  @UseGuards(DenyGuestGuard)
  @ApiOperation({ summary: 'Download a file shared in chat' })
  @ApiResponse({ status: 200 })
  @ApiResponse({ status: 400, description: 'Invalid key' })
  @ApiResponse({
    status: 403,
    description: 'Access forbidden — not a member of the conversation',
  })
  @ApiResponse({ status: 404, description: 'File not found' })
  async downloadChatFile(
    @Param('key') key: string,
    @CurrentUser() user: AuthUser,
    @Res() reply: Response,
  ): Promise<void> {
    if (!SAFE_KEY_RE.test(key)) {
      throw new BadRequestException('Invalid file key');
    }
    const { stream, filename, mimeType } = await this.messagingService.openChatFileStream(
      BigInt(user.id),
      key,
    );
    sendFile(reply, stream, { filename, contentType: mimeType });
  }
}
