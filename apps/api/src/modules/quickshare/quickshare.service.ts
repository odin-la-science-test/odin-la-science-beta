import { randomBytes } from 'node:crypto';
import type { Readable } from 'node:stream';

import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma, SharedItem } from '@prisma/client';
import { ShareType } from '@prisma/client';

import { AuditService } from '../../common/audit/audit.service';
import {
  BaseCollectionService,
  type CollectionDelegate,
} from '../../common/collection/base-collection.service';
import {
  MAX_QUICKSHARE_FILES_PER_SHARE,
  QUICKSHARE_FILE_POLICY,
} from '../../common/storage/file-policies';
import { validateFiles } from '../../common/storage/file-validation';
import { generateObjectKey } from '../../common/storage/object-key';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateTextShareDto } from './dto/create-text-share.dto';
import { QuickShareStorageService } from './quickshare-storage.service';

export interface SharedFileRecord {
  id: bigint;
  sharedItemId: bigint;
  originalFilename: string;
  storedFilename: string;
  contentType: string | null;
  fileSize: bigint | null;
}

type SharedItemWithFiles = SharedItem & { files: SharedFileRecord[] };

export interface IncomingFile {
  buffer: Buffer;
  originalFilename: string;
  contentType: string;
}

@Injectable()
export class QuickShareService extends BaseCollectionService {
  // QuickShare's record is SharedItem, scoped by the owning USER (a personal
  // sharing tool), not the org — so the AgDR-LOCAL-0032 base's lifecycle/audit
  // scoping keys on ownerId (orgField override). entityType is the canonical
  // morph slug (ALL_MODULE_KEYS); the audit row is org-less (organizationId null).
  protected readonly entityType = 'quickshare';
  protected readonly orgField = 'ownerId';
  protected get delegate(): CollectionDelegate {
    return this.prisma.sharedItem;
  }

  constructor(
    private readonly prisma: PrismaService,
    private readonly qsStorage: QuickShareStorageService,
    audit: AuditService,
  ) {
    super(audit);
  }

  private generateShareCode(): string {
    return randomBytes(6).toString('hex'); // 12 chars hex — VARCHAR(12) schema constraint
  }

  async findAllByOwner(ownerId: bigint): Promise<SharedItemWithFiles[]> {
    return this.prisma.sharedItem.findMany({
      where: { ownerId, deletedAt: null },
      include: { files: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findPagedByOwner(
    ownerId: bigint,
    page: number,
    size: number,
  ): Promise<{ content: SharedItemWithFiles[]; totalElements: number }> {
    const where: Prisma.SharedItemWhereInput = { ownerId, deletedAt: null };
    const [content, totalElements] = await this.prisma.$transaction([
      this.prisma.sharedItem.findMany({
        where,
        include: { files: true },
        orderBy: { createdAt: 'desc' },
        skip: page * size,
        take: size,
      }),
      this.prisma.sharedItem.count({ where }),
    ]);
    return { content, totalElements };
  }

  async findById(id: bigint, ownerId: bigint): Promise<SharedItemWithFiles> {
    const entry = await this.prisma.sharedItem.findFirst({
      where: { id, ownerId, deletedAt: null },
      include: { files: true },
    });
    if (!entry) {
      throw new NotFoundException(`SharedItem ${id} not found`);
    }
    return entry;
  }

  async findByShareCode(shareCode: string): Promise<SharedItemWithFiles> {
    const entry = await this.prisma.sharedItem.findFirst({
      where: { shareCode, deletedAt: null },
      include: { files: true },
    });
    if (!entry) {
      throw new NotFoundException(`Share with code ${shareCode} not found`);
    }

    this.assertShareUsable(entry);
    return entry;
  }

  async findFileByShareCodeAndId(
    shareCode: string,
    fileId: bigint,
  ): Promise<{ file: SharedFileRecord; shareCode: string }> {
    const entry = await this.prisma.sharedItem.findFirst({
      where: { shareCode, deletedAt: null },
      include: { files: true },
    });
    if (!entry) {
      throw new NotFoundException(`Share with code ${shareCode} not found`);
    }
    this.assertShareUsable(entry);

    const file = entry.files.find((f) => f.id === fileId);
    if (!file) {
      throw new NotFoundException(`File ${fileId} not found in this share`);
    }
    return { file, shareCode: entry.shareCode };
  }

  async viewByShareCode(shareCode: string): Promise<SharedItemWithFiles> {
    const entry = await this.findByShareCode(shareCode);

    // Atomic, limit-guarded increment: the conditional UPDATE serializes at the
    // DB, so concurrent views on the public endpoint cannot overrun maxDownloads
    // (the previous check-then-increment was a TOCTOU race).
    const result = await this.prisma.sharedItem.updateMany({
      where: {
        id: entry.id,
        deletedAt: null,
        ...(entry.maxDownloads != null ? { downloadCount: { lt: entry.maxDownloads } } : {}),
      },
      data: { downloadCount: { increment: 1 } },
    });
    if (result.count === 0) {
      throw new BadRequestException('The maximum number of downloads has been reached');
    }

    return { ...entry, downloadCount: entry.downloadCount + 1 };
  }

  async createTextShare(dto: CreateTextShareDto, ownerId: bigint): Promise<SharedItemWithFiles> {
    const shareCode = this.generateShareCode();
    const item = await this.prisma.sharedItem.create({
      data: {
        shareCode,
        title: dto.title ?? null,
        type: ShareType.TEXT,
        textContent: dto.textContent,
        maxDownloads: dto.maxDownloads ?? null,
        expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
        recipientEmail: dto.recipientEmail ?? null,
        ownerId,
      },
      include: { files: true },
    });
    await this.recordActivity('create', ownerId, String(item.id), { type: ShareType.TEXT });
    return item;
  }

  async createFileShare(
    ownerId: bigint,
    title: string | undefined,
    maxDownloads: number | undefined,
    expiresAt: string | undefined,
    recipientEmail: string | undefined,
    incomingFiles: IncomingFile[],
  ): Promise<SharedItemWithFiles> {
    if (incomingFiles.length === 0) {
      throw new BadRequestException('No file provided');
    }

    validateFiles(
      incomingFiles.map((f) => ({
        originalname: f.originalFilename,
        mimetype: f.contentType,
        size: f.buffer.length,
        buffer: f.buffer,
      })),
      QUICKSHARE_FILE_POLICY,
      MAX_QUICKSHARE_FILES_PER_SHARE,
    );

    const shareCode = this.generateShareCode();
    const filesToCreate = incomingFiles.map((f) => ({
      originalFilename: f.originalFilename,
      storedFilename: generateObjectKey(f.originalFilename),
      contentType: f.contentType,
      fileSize: BigInt(f.buffer.length),
      buffer: f.buffer,
    }));

    // Upload the objects before the DB insert (storeAll self-cleans on an upload
    // failure); on a later DB failure we reclaim what was uploaded.
    const uploaded = await this.qsStorage.storeAll(filesToCreate);
    try {
      const item = await this.prisma.sharedItem.create({
        data: {
          shareCode,
          title: title ?? null,
          type: ShareType.FILE,
          maxDownloads: maxDownloads ?? null,
          expiresAt: expiresAt ? new Date(expiresAt) : null,
          recipientEmail: recipientEmail ?? null,
          ownerId,
          files: {
            create: filesToCreate.map((f) => ({
              originalFilename: f.originalFilename,
              storedFilename: f.storedFilename,
              contentType: f.contentType,
              fileSize: f.fileSize,
            })),
          },
        },
        include: { files: true },
      });
      await this.recordActivity('create', ownerId, String(item.id), {
        type: ShareType.FILE,
        fileCount: filesToCreate.length,
      });
      return item;
    } catch (err) {
      await this.qsStorage.removeQuietly(uploaded);
      throw err;
    }
  }

  /** Opens a streaming read of a stored share file for HTTP / archive delivery. */
  async openFileStream(storedFilename: string): Promise<Readable> {
    return this.qsStorage.openStream(storedFilename);
  }

  async delete(id: bigint, ownerId: bigint): Promise<void> {
    const entry = await this.findById(id, ownerId);
    // Quickshare has no restore — the delete is terminal, so reclaim the objects
    // immediately instead of leaking them.
    await this.qsStorage.removeFiles(entry.files);
    await this.prisma.sharedItem.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    await this.recordActivity('delete', ownerId, String(id));
  }

  /**
   * Reclaims storage for file shares that have expired or reached their download
   * limit: removes their objects and soft-deletes the row. Idempotent — once
   * soft-deleted, a share is excluded from the next run.
   */
  async purgeExpired(now: Date): Promise<number> {
    const candidates = await this.prisma.sharedItem.findMany({
      where: {
        type: ShareType.FILE,
        deletedAt: null,
        OR: [{ expiresAt: { lt: now } }, { maxDownloads: { not: null } }],
      },
      include: { files: true },
    });

    const stale = candidates.filter(
      (s) =>
        (s.expiresAt !== null && s.expiresAt < now) ||
        (s.maxDownloads !== null && s.downloadCount >= s.maxDownloads),
    );

    for (const share of stale) {
      await this.qsStorage.removeFiles(share.files);
      await this.prisma.sharedItem.update({
        where: { id: share.id },
        data: { deletedAt: now },
      });
    }
    return stale.length;
  }

  async search(ownerId: bigint, query: string): Promise<SharedItemWithFiles[]> {
    const where = this.buildSearchWhere(ownerId, query);
    return this.prisma.sharedItem.findMany({
      where,
      include: { files: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async searchPaged(
    ownerId: bigint,
    query: string,
    page: number,
    size: number,
  ): Promise<{ content: SharedItemWithFiles[]; totalElements: number }> {
    const where = this.buildSearchWhere(ownerId, query);
    const [content, totalElements] = await this.prisma.$transaction([
      this.prisma.sharedItem.findMany({
        where,
        include: { files: true },
        orderBy: { createdAt: 'desc' },
        skip: page * size,
        take: size,
      }),
      this.prisma.sharedItem.count({ where }),
    ]);
    return { content, totalElements };
  }

  private assertShareUsable(entry: SharedItem): void {
    if (entry.expiresAt && entry.expiresAt < new Date()) {
      throw new BadRequestException('This share has expired');
    }
    if (entry.maxDownloads && entry.downloadCount >= entry.maxDownloads) {
      throw new BadRequestException('The maximum number of downloads has been reached');
    }
  }

  private buildSearchWhere(ownerId: bigint, query: string): Prisma.SharedItemWhereInput {
    return {
      ownerId,
      deletedAt: null,
      OR: [
        { title: { contains: query, mode: 'insensitive' } },
        { textContent: { contains: query, mode: 'insensitive' } },
        { shareCode: { contains: query, mode: 'insensitive' } },
        { recipientEmail: { contains: query, mode: 'insensitive' } },
      ],
    };
  }
}
