import * as path from 'node:path';
import type { Readable } from 'node:stream';

import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type {
  InternalMail,
  InternalMailAttachment,
  InternalMailRecipient,
  InternalMailThread,
} from '@prisma/client';

import { StorageBucket } from '../../common/storage/bucket';
import {
  MAIL_ATTACHMENT_POLICY,
  MAX_MAIL_ATTACHMENTS_PER_MAIL,
} from '../../common/storage/file-policies';
import { FileStoragePort } from '../../common/storage/file-storage.port';
import { validateFiles } from '../../common/storage/file-validation';
import { generateObjectKey } from '../../common/storage/object-key';
import { PrismaService } from '../../prisma/prisma.service';
import { NotificationService } from '../notification/notification.service';
import type { CreateMailDto } from './dto/create-mail.dto';
import type { ReplyMailDto } from './dto/reply-mail.dto';

export type MailAttachmentRecord = InternalMailAttachment;

export interface UserSummary {
  id: bigint;
  firstName: string;
  lastName: string;
  avatarId: string | null;
}

export type MailRecipientRecord = InternalMailRecipient & {
  recipient?: UserSummary;
};

export type MailMessageRecord = InternalMail & {
  attachments: MailAttachmentRecord[];
  recipients: MailRecipientRecord[];
  sender?: UserSummary;
};

export type MailThreadRecord = InternalMailThread & {
  mails: MailMessageRecord[];
};

export interface IncomingFile {
  buffer: Buffer;
  originalFilename: string;
  contentType: string;
}

// Effective page-size ceiling for mail thread listings — the single source of
// truth the controller also reflects in `meta.size` so the paging metadata never
// over-reports a size the service silently caps (#458).
export const MAIL_MAX_PAGE_SIZE = 50;

@Injectable()
export class MailService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: FileStoragePort,
    private readonly notifications: NotificationService,
  ) {}

  async getInbox(
    userId: bigint,
    page: number,
    size: number,
  ): Promise<{ content: MailThreadRecord[]; totalElements: number }> {
    const cappedSize = Math.min(size, MAIL_MAX_PAGE_SIZE);

    const where = {
      mails: {
        some: {
          recipients: {
            some: { recipientId: userId, deletedAt: null },
          },
        },
      },
    };

    const [threads, totalElements] = await this.prisma.$transaction([
      this.prisma.internalMailThread.findMany({
        where,
        include: this.threadInclude(),
        orderBy: { updatedAt: 'desc' },
        skip: page * cappedSize,
        take: cappedSize,
      }),
      this.prisma.internalMailThread.count({ where }),
    ]);

    return { content: threads, totalElements };
  }

  async getSent(
    userId: bigint,
    page: number,
    size: number,
  ): Promise<{ content: MailThreadRecord[]; totalElements: number }> {
    const cappedSize = Math.min(size, MAIL_MAX_PAGE_SIZE);

    const where = {
      mails: {
        some: { senderId: userId, senderDeletedAt: null },
      },
    };

    const [threads, totalElements] = await this.prisma.$transaction([
      this.prisma.internalMailThread.findMany({
        where,
        include: this.threadInclude(),
        orderBy: { updatedAt: 'desc' },
        skip: page * cappedSize,
        take: cappedSize,
      }),
      this.prisma.internalMailThread.count({ where }),
    ]);

    return { content: threads, totalElements };
  }

  async getUnreadCount(userId: bigint): Promise<number> {
    return this.prisma.internalMailRecipient.count({
      where: { recipientId: userId, readAt: null, deletedAt: null },
    });
  }

  async getThread(threadId: bigint, userId: bigint): Promise<MailThreadRecord> {
    const thread = await this.prisma.internalMailThread.findFirst({
      where: {
        id: threadId,
        mails: {
          some: {
            OR: [
              { senderId: userId, senderDeletedAt: null },
              {
                recipients: {
                  some: { recipientId: userId, deletedAt: null },
                },
              },
            ],
          },
        },
      },
      include: this.threadInclude(),
    });

    if (!thread) throw new NotFoundException(`Thread ${threadId} not found`);

    // mark all recipient entries for this user as read
    await this.prisma.internalMailRecipient.updateMany({
      where: {
        recipientId: userId,
        readAt: null,
        mail: { threadId },
      },
      data: { readAt: new Date() },
    });

    return thread;
  }

  async sendMail(
    senderId: bigint,
    dto: CreateMailDto,
    files: IncomingFile[],
  ): Promise<MailThreadRecord> {
    const recipientIds = dto.recipientIds.map(BigInt);
    await this.ensureUsersExist(recipientIds);

    const thread = await this.prisma.internalMailThread.create({
      data: {
        subject: dto.subject,
        mails: {
          create: {
            senderId,
            body: dto.body,
            recipients: {
              create: recipientIds.map((id) => ({ recipientId: id })),
            },
          },
        },
      },
      include: this.threadInclude(),
    });

    const mail = thread.mails[0]!;
    if (files.length > 0) {
      await this.attachFiles(mail.id, files);
    }

    await this.emitNotifications(senderId, thread.id, dto.subject, recipientIds);

    return this.getThread(thread.id, senderId);
  }

  async replyToThread(
    threadId: bigint,
    senderId: bigint,
    dto: ReplyMailDto,
    files: IncomingFile[],
  ): Promise<MailThreadRecord> {
    const thread = await this.prisma.internalMailThread.findFirst({
      where: {
        id: threadId,
        mails: {
          some: {
            OR: [{ senderId }, { recipients: { some: { recipientId: senderId } } }],
          },
        },
      },
      include: {
        mails: {
          include: { recipients: true },
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    });

    if (!thread) throw new NotFoundException(`Thread ${threadId} not found`);

    const lastMail = thread.mails[0];

    // build recipient set: all prior participants except the new sender
    const existingRecipientIds = await this.getThreadParticipants(threadId, senderId);
    const extraIds = (dto.extraRecipientIds ?? []).map(BigInt);
    const allRecipientIds = [...new Set([...existingRecipientIds, ...extraIds])];

    if (extraIds.length > 0) {
      await this.ensureUsersExist(extraIds);
    }

    const reply = await this.prisma.internalMail.create({
      data: {
        threadId,
        senderId,
        body: dto.body,
        replyToId: lastMail?.id ?? null,
        recipients: {
          create: allRecipientIds.map((id) => ({ recipientId: id })),
        },
      },
    });

    await this.prisma.internalMailThread.update({
      where: { id: threadId },
      data: { updatedAt: new Date() },
    });

    if (files.length > 0) {
      await this.attachFiles(reply.id, files);
    }

    await this.emitNotifications(senderId, threadId, thread.subject, allRecipientIds);

    return this.getThread(threadId, senderId);
  }

  async deleteThread(threadId: bigint, userId: bigint): Promise<void> {
    const thread = await this.prisma.internalMailThread.findFirst({
      where: { id: threadId },
      include: {
        mails: { include: { recipients: { where: { recipientId: userId } } } },
      },
    });

    if (!thread) throw new NotFoundException(`Thread ${threadId} not found`);

    const isParticipant = thread.mails.some(
      (m) => m.senderId === userId || m.recipients.length > 0,
    );
    if (!isParticipant) throw new ForbiddenException('User is not a participant in this thread');

    await this.prisma.$transaction([
      // soft-delete recipient entries for this user
      this.prisma.internalMailRecipient.updateMany({
        where: { recipientId: userId, mail: { threadId } },
        data: { deletedAt: new Date() },
      }),
      // soft-delete sender entries for this user
      this.prisma.internalMail.updateMany({
        where: { threadId, senderId: userId },
        data: { senderDeletedAt: new Date() },
      }),
    ]);
  }

  async downloadAttachment(
    mailId: bigint,
    attachmentId: bigint,
    userId: bigint,
  ): Promise<{
    stream: Readable;
    contentType: string;
    originalFilename: string;
  }> {
    // Verify user has access to this mail. The access predicate matches the
    // listing visibility predicate: a user who soft-deleted the thread (as
    // recipient or sender) can no longer download its attachments.
    const mail = await this.prisma.internalMail.findFirst({
      where: {
        id: mailId,
        OR: [
          { senderId: userId, senderDeletedAt: null },
          { recipients: { some: { recipientId: userId, deletedAt: null } } },
        ],
      },
    });
    if (!mail) throw new NotFoundException('Email not found');

    const attachment = await this.prisma.internalMailAttachment.findFirst({
      where: { id: attachmentId, mailId },
    });
    if (!attachment) throw new NotFoundException('Attachment not found');

    const stream = await this.storage.loadStream(StorageBucket.Mail, attachment.storedFilename);
    return {
      stream,
      contentType: attachment.mimeType,
      originalFilename: attachment.originalFilename,
    };
  }

  // ── private helpers ──────────────────────────────────────────────────────

  private threadInclude() {
    return {
      mails: {
        include: {
          attachments: true,
          recipients: {
            include: {
              recipient: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  avatarId: true,
                },
              },
            },
          },
          sender: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              avatarId: true,
            },
          },
        },
        orderBy: { createdAt: 'asc' as const },
      },
    };
  }

  private async getThreadParticipants(threadId: bigint, excludeId: bigint): Promise<bigint[]> {
    const mails = await this.prisma.internalMail.findMany({
      where: { threadId },
      include: { recipients: true },
    });

    const ids = new Set<bigint>();
    for (const m of mails) {
      if (m.senderId !== excludeId) ids.add(m.senderId);
      for (const r of m.recipients) {
        if (r.recipientId !== excludeId) ids.add(r.recipientId);
      }
    }
    return [...ids];
  }

  private async ensureUsersExist(ids: bigint[]): Promise<void> {
    const count = await this.prisma.user.count({ where: { id: { in: ids } } });
    if (count !== ids.length) {
      throw new BadRequestException('One or more recipients were not found');
    }
  }

  private async attachFiles(mailId: bigint, files: IncomingFile[]): Promise<void> {
    validateFiles(
      files.map((f) => ({
        originalname: f.originalFilename,
        mimetype: f.contentType,
        size: f.buffer.length,
        buffer: f.buffer,
      })),
      MAIL_ATTACHMENT_POLICY,
      MAX_MAIL_ATTACHMENTS_PER_MAIL,
    );

    const records: {
      mailId: bigint;
      originalFilename: string;
      storedFilename: string;
      mimeType: string;
      size: bigint;
    }[] = [];

    for (const file of files) {
      const safeName = path.basename(file.originalFilename);
      const storedFilename = generateObjectKey(safeName);
      await this.storage.store(StorageBucket.Mail, storedFilename, file.buffer, file.contentType);

      records.push({
        mailId,
        originalFilename: safeName,
        storedFilename,
        mimeType: file.contentType,
        size: BigInt(file.buffer.length),
      });
    }

    await this.prisma.internalMailAttachment.createMany({ data: records });
  }

  private async emitNotifications(
    senderId: bigint,
    threadId: bigint,
    subject: string,
    recipientIds: bigint[],
  ): Promise<void> {
    const sender = await this.prisma.user.findUnique({
      where: { id: senderId },
      select: { firstName: true, lastName: true },
    });

    const senderName = sender ? `${sender.firstName} ${sender.lastName}` : 'Someone';

    // Title/message are localized on the client from `type` + `metadata` in the
    // recipient's own language (i18n). The stored `title` is an English fallback
    // for any surface that renders without resolving i18n; `message` is the
    // subject (user content, not translated). Routed through the canonical
    // NotificationService writer (#626) rather than touching Prisma directly.
    await this.notifications.createMany(recipientIds, {
      type: 'INTERNAL_MAIL_RECEIVED',
      title: `New mail from ${senderName}`,
      message: subject,
      metadata: { sender: senderName },
      actionUrl: `/lab/mail?thread=${threadId}`,
    });
  }
}
