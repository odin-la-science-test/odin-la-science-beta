import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  Req,
  Res,
  UnsupportedMediaTypeException,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { AnyFilesInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiConsumes,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Request, Response } from 'express';

import { CurrentUser } from '../../auth/current-user.decorator';
import { DenyGuestGuard } from '../../auth/deny-guest.guard';
import type { AuthUser } from '../../auth/jwt.strategy';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { toPage } from '../../common/dto/page.dto';
import { sendFile } from '../../common/storage/file-delivery';
import { IdPipe, PagePipe, SizePipe } from '../../common/validation/parse-bounded-int.pipe';
import { Idempotent } from '../idempotency/idempotent.decorator';
import type { CreateMailDto } from './dto/create-mail.dto';
import {
  MailAttachmentDto,
  MailMessageDto,
  MailParticipantDto,
  MailThreadDetailDto,
  MailThreadSummaryDto,
  MailUnreadCountDto,
  PagedThreadsDto,
} from './dto/mail.dto';
import type { ReplyMailDto } from './dto/reply-mail.dto';
import {
  type IncomingFile,
  MAIL_MAX_PAGE_SIZE,
  MailService,
  type MailThreadRecord,
  type UserSummary,
} from './mail.service';

@ApiTags('Internal Mail')
@ApiBearerAuth()
@Controller('mail')
@UseGuards(JwtAuthGuard)
export class MailController {
  constructor(private readonly mailService: MailService) {}

  @Get('inbox')
  @ApiOperation({ summary: 'Inbox (threads)' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'size', required: false, type: Number })
  @ApiResponse({ status: 200, type: PagedThreadsDto })
  async getInbox(
    @Query('page', PagePipe) page: number,
    @Query('size', SizePipe) size: number,
    @CurrentUser() user: AuthUser,
  ) {
    const result = await this.mailService.getInbox(BigInt(user.id), page, size);
    return toPage(
      result.content.map((t) => this.toThreadSummaryDto(t, BigInt(user.id))),
      { totalElements: result.totalElements, page, size: Math.min(size, MAIL_MAX_PAGE_SIZE) },
    );
  }

  @Get('sent')
  @ApiOperation({ summary: 'Sent mail (threads)' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'size', required: false, type: Number })
  @ApiResponse({ status: 200, type: PagedThreadsDto })
  async getSent(
    @Query('page', PagePipe) page: number,
    @Query('size', SizePipe) size: number,
    @CurrentUser() user: AuthUser,
  ) {
    const result = await this.mailService.getSent(BigInt(user.id), page, size);
    return toPage(
      result.content.map((t) => this.toThreadSummaryDto(t, BigInt(user.id))),
      { totalElements: result.totalElements, page, size: Math.min(size, MAIL_MAX_PAGE_SIZE) },
    );
  }

  @Get('unread-count')
  @ApiOperation({ summary: 'Number of unread messages' })
  @ApiResponse({ status: 200, type: MailUnreadCountDto })
  async getUnreadCount(@CurrentUser() user: AuthUser): Promise<MailUnreadCountDto> {
    const dto = new MailUnreadCountDto();
    dto.count = await this.mailService.getUnreadCount(BigInt(user.id));
    return dto;
  }

  @Get('threads/:threadId')
  @ApiOperation({ summary: 'Thread detail (marks as read)' })
  @ApiParam({ name: 'threadId', type: Number })
  @ApiResponse({ status: 200, type: MailThreadDetailDto })
  async getThread(
    @Param('threadId', IdPipe) threadId: number,
    @CurrentUser() user: AuthUser,
  ): Promise<MailThreadDetailDto> {
    const thread = await this.mailService.getThread(BigInt(threadId), BigInt(user.id));
    return this.toThreadDetailDto(thread, BigInt(user.id));
  }

  @Post()
  @Idempotent()
  @UseGuards(DenyGuestGuard)
  @UseInterceptors(AnyFilesInterceptor({ limits: { fileSize: 50 * 1024 * 1024 } }))
  @ApiOperation({ summary: 'Send a new mail (multipart/form-data)' })
  @ApiConsumes('multipart/form-data')
  @ApiResponse({ status: 201, type: MailThreadDetailDto })
  async sendMail(
    @Req() req: Request,
    @UploadedFiles() uploadedFiles: Express.Multer.File[],
    @Body() body: Record<string, unknown>,
    @CurrentUser() user: AuthUser,
  ): Promise<MailThreadDetailDto> {
    this.assertMultipart(req);
    const { dto, files } = this.parseMailMultipart(uploadedFiles, body);
    const thread = await this.mailService.sendMail(BigInt(user.id), dto, files);
    return this.toThreadDetailDto(thread, BigInt(user.id));
  }

  @Post('threads/:threadId/reply')
  @Idempotent()
  @UseGuards(DenyGuestGuard)
  @UseInterceptors(AnyFilesInterceptor({ limits: { fileSize: 50 * 1024 * 1024 } }))
  @ApiOperation({ summary: 'Reply in a thread (multipart/form-data)' })
  @ApiConsumes('multipart/form-data')
  @ApiParam({ name: 'threadId', type: Number })
  @ApiResponse({ status: 201, type: MailThreadDetailDto })
  async replyToThread(
    @Param('threadId', IdPipe) threadId: number,
    @Req() req: Request,
    @UploadedFiles() uploadedFiles: Express.Multer.File[],
    @Body() body: Record<string, unknown>,
    @CurrentUser() user: AuthUser,
  ): Promise<MailThreadDetailDto> {
    this.assertMultipart(req);
    const { dto: replyDto, files } = this.parseReplyMultipart(uploadedFiles, body);
    const thread = await this.mailService.replyToThread(
      BigInt(threadId),
      BigInt(user.id),
      replyDto,
      files,
    );
    return this.toThreadDetailDto(thread, BigInt(user.id));
  }

  @Delete('threads/:threadId')
  @UseGuards(DenyGuestGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a thread (soft delete for me)' })
  @ApiParam({ name: 'threadId', type: Number })
  @ApiResponse({ status: 204 })
  async deleteThread(
    @Param('threadId', IdPipe) threadId: number,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    await this.mailService.deleteThread(BigInt(threadId), BigInt(user.id));
  }

  @UseGuards(DenyGuestGuard)
  @Get(':mailId/attachments/:attachmentId')
  @ApiOperation({ summary: 'Download an attachment' })
  @ApiParam({ name: 'mailId', type: Number })
  @ApiParam({ name: 'attachmentId', type: Number })
  @ApiResponse({ status: 200, description: 'Binary file' })
  async downloadAttachment(
    @Param('mailId', IdPipe) mailId: number,
    @Param('attachmentId', IdPipe) attachmentId: number,
    @Res() reply: Response,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    const { stream, contentType, originalFilename } = await this.mailService.downloadAttachment(
      BigInt(mailId),
      BigInt(attachmentId),
      BigInt(user.id),
    );
    sendFile(reply, stream, {
      filename: originalFilename,
      contentType,
    });
  }

  // ── multipart parsers ─────────────────────────────────────────────────────

  /**
   * Reject a non-multipart body with 415 instead of letting the multipart
   * parser throw an unhandled error (which the global filter would surface as a
   * 500). multer leaves `uploadedFiles` undefined when the request is not
   * multipart/form-data, so iterating it below would otherwise crash.
   */
  private assertMultipart(req: Request): void {
    if (!req.is('multipart/form-data')) {
      throw new UnsupportedMediaTypeException('This endpoint requires multipart/form-data');
    }
  }

  private parseMailMultipart(
    uploadedFiles: Express.Multer.File[],
    body: Record<string, unknown>,
  ): {
    dto: CreateMailDto;
    files: IncomingFile[];
  } {
    const files: IncomingFile[] = [];
    for (const file of uploadedFiles ?? []) {
      this.collectFilePart(file, files);
    }

    const state: { subject: string; body: string; recipientIds: number[] } = {
      subject: '',
      body: '',
      recipientIds: [],
    };
    for (const [key, raw] of Object.entries(body)) {
      const values = Array.isArray(raw) ? raw : [raw];
      for (const v of values) {
        const value = typeof v === 'string' ? v : '';
        this.applyMailField(key, value, state);
      }
    }

    if (!state.subject) throw new BadRequestException('Le sujet est requis');
    if (!state.body) throw new BadRequestException('Le corps est requis');
    if (state.recipientIds.length === 0)
      throw new BadRequestException('Au moins un destinataire requis');

    return {
      dto: {
        subject: state.subject,
        body: state.body,
        recipientIds: state.recipientIds,
      },
      files,
    };
  }

  private applyMailField(
    fieldname: string,
    value: string,
    state: { subject: string; body: string; recipientIds: number[] },
  ): void {
    if (fieldname === 'subject') {
      state.subject = value;
    } else if (fieldname === 'body') {
      state.body = value;
    } else if (fieldname === 'recipientIds') {
      let parsed: unknown;
      try {
        parsed = JSON.parse(value);
      } catch {
        parsed = value;
      }
      if (Array.isArray(parsed)) {
        for (const v of parsed) state.recipientIds.push(this.parseRecipientId(v));
      } else {
        state.recipientIds.push(this.parseRecipientId(parsed));
      }
    } else if (fieldname === 'recipientIds[]') {
      state.recipientIds.push(this.parseRecipientId(value));
    }
  }

  /**
   * Parse a multipart-supplied recipient id to a positive integer. The multipart
   * send/reply paths bypass AppValidationPipe, so the CreateMailSchema
   * `.int().min(1)` constraint never runs here; without this guard a value like
   * `1.5` / `abc` reaches `BigInt(...)` in mail.service and throws a raw
   * RangeError → 500. Mapping bad input to a 400 keeps the RFC 9457 contract.
   */
  private parseRecipientId(raw: unknown): number {
    const n = typeof raw === 'number' ? raw : Number(raw);
    if (!Number.isInteger(n) || n < 1) {
      throw new BadRequestException('Identifiant de destinataire invalide');
    }
    return n;
  }

  private parseReplyMultipart(
    uploadedFiles: Express.Multer.File[],
    body: Record<string, unknown>,
  ): {
    dto: ReplyMailDto;
    files: IncomingFile[];
  } {
    const files: IncomingFile[] = [];
    for (const file of uploadedFiles ?? []) {
      this.collectFilePart(file, files);
    }

    const state: { body: string; extraRecipientIds: number[] } = {
      body: '',
      extraRecipientIds: [],
    };
    for (const [key, raw] of Object.entries(body)) {
      const values = Array.isArray(raw) ? raw : [raw];
      for (const v of values) {
        const value = typeof v === 'string' ? v : '';
        this.applyReplyField(key, value, state);
      }
    }

    if (!state.body) throw new BadRequestException('Le corps est requis');

    return {
      dto: {
        body: state.body,
        extraRecipientIds: state.extraRecipientIds.length > 0 ? state.extraRecipientIds : undefined,
      },
      files,
    };
  }

  private applyReplyField(
    fieldname: string,
    value: string,
    state: { body: string; extraRecipientIds: number[] },
  ): void {
    if (fieldname === 'body') {
      state.body = value;
    } else if (fieldname === 'extraRecipientIds') {
      let parsed: unknown;
      try {
        parsed = JSON.parse(value);
      } catch {
        parsed = value;
      }
      if (Array.isArray(parsed)) {
        for (const v of parsed) state.extraRecipientIds.push(this.parseRecipientId(v));
      }
    } else if (fieldname === 'extraRecipientIds[]') {
      state.extraRecipientIds.push(this.parseRecipientId(value));
    }
  }

  private collectFilePart(file: Express.Multer.File, files: IncomingFile[]): void {
    // Validation (MIME + extension + size + count) is enforced centrally in
    // MailService.attachFiles via MAIL_ATTACHMENT_POLICY.
    files.push({
      buffer: file.buffer,
      originalFilename: file.originalname,
      contentType: file.mimetype,
    });
  }

  // ── DTO mappers ──────────────────────────────────────────────────────────

  private toThreadSummaryDto(thread: MailThreadRecord, userId: bigint): MailThreadSummaryDto {
    const dto = new MailThreadSummaryDto();
    dto.id = Number(thread.id);
    dto.subject = thread.subject;
    dto.updatedAt = thread.updatedAt;

    const sortedMails = [...thread.mails].sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
    );
    dto.lastMessage = this.toMailMessageDto(sortedMails[0]!, userId);

    dto.unreadCount = thread.mails.reduce((acc, m) => {
      if (m.senderId === userId) return acc;
      const myRecipient = m.recipients.find((r) => r.recipientId === userId);
      if (myRecipient && !myRecipient.readAt) acc++;
      return acc;
    }, 0);

    const participantMap = new Map<string, MailParticipantDto>();
    for (const m of thread.mails) {
      if (m.sender) {
        const key = String(m.senderId);
        if (!participantMap.has(key)) {
          participantMap.set(key, this.toParticipantDto(m.sender));
        }
      }
      for (const r of m.recipients) {
        if (r.recipient) {
          const key = String(r.recipientId);
          if (!participantMap.has(key)) {
            participantMap.set(key, this.toParticipantDto(r.recipient));
          }
        }
      }
    }
    dto.participants = [...participantMap.values()];

    return dto;
  }

  private toThreadDetailDto(thread: MailThreadRecord, userId: bigint): MailThreadDetailDto {
    const dto = new MailThreadDetailDto();
    dto.id = Number(thread.id);
    dto.subject = thread.subject;
    dto.updatedAt = thread.updatedAt;
    dto.mails = thread.mails.map((m) => this.toMailMessageDto(m, userId));
    return dto;
  }

  private toMailMessageDto(mail: MailThreadRecord['mails'][0], userId: bigint): MailMessageDto {
    const dto = new MailMessageDto();
    dto.id = Number(mail.id);
    dto.threadId = Number(mail.threadId);
    dto.body = mail.body;
    dto.replyToId = mail.replyToId ? Number(mail.replyToId) : null;
    dto.createdAt = mail.createdAt;

    dto.sender = mail.sender
      ? this.toParticipantDto(mail.sender)
      : {
          id: Number(mail.senderId),
          firstName: 'Utilisateur',
          lastName: 'inconnu',
          avatarId: null,
        };

    dto.attachments = mail.attachments.map((a) => {
      const att = new MailAttachmentDto();
      att.id = Number(a.id);
      att.originalFilename = a.originalFilename;
      att.mimeType = a.mimeType;
      att.size = Number(a.size);
      att.createdAt = a.createdAt;
      return att;
    });

    if (mail.senderId === userId) {
      dto.isRead = true;
    } else {
      const myRecipient = mail.recipients.find((r) => r.recipientId === userId);
      dto.isRead = myRecipient ? myRecipient.readAt !== null : false;
    }

    return dto;
  }

  private toParticipantDto(user: UserSummary): MailParticipantDto {
    const dto = new MailParticipantDto();
    dto.id = Number(user.id);
    dto.firstName = user.firstName;
    dto.lastName = user.lastName;
    dto.avatarId = user.avatarId ?? null;
    return dto;
  }
}
