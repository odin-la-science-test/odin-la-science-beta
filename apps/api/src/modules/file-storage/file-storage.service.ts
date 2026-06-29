import type { Readable } from 'node:stream';

import { Injectable, NotFoundException, PayloadTooLargeException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Prisma, StoredFile } from '@prisma/client';

import { StorageBucket } from '../../common/storage/bucket';
import { GENERIC_FILE_POLICY } from '../../common/storage/file-policies';
import { FileStoragePort } from '../../common/storage/file-storage.port';
import { validateFile } from '../../common/storage/file-validation';
import { generateObjectKey } from '../../common/storage/object-key';
import { PrismaService } from '../../prisma/prisma.service';
import type { StorageStatsDto } from './dto/storage-stats.dto';
import { UpdateFileDto } from './dto/update-file.dto';

@Injectable()
export class FileStorageService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: FileStoragePort,
    private readonly configService: ConfigService,
  ) {}

  async findAllByOwner(ownerId: bigint, pathFilter?: string): Promise<StoredFile[]> {
    return this.prisma.storedFile.findMany({
      where: {
        ownerId,
        deletedAt: null,
        ...(pathFilter ? { path: pathFilter } : {}),
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findPagedByOwner(
    ownerId: bigint,
    page: number,
    size: number,
    pathFilter?: string,
  ): Promise<{ content: StoredFile[]; totalElements: number }> {
    const where: Prisma.StoredFileWhereInput = {
      ownerId,
      deletedAt: null,
      ...(pathFilter ? { path: pathFilter } : {}),
    };
    const [content, totalElements] = await this.prisma.$transaction([
      this.prisma.storedFile.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: page * size,
        take: size,
      }),
      this.prisma.storedFile.count({ where }),
    ]);
    return { content, totalElements };
  }

  async findById(id: bigint, ownerId: bigint): Promise<StoredFile> {
    const file = await this.prisma.storedFile.findFirst({
      where: { id, ownerId, deletedAt: null },
    });
    if (!file) {
      throw new NotFoundException(`File ${id} not found`);
    }
    return file;
  }

  async getStorageStats(ownerId: bigint): Promise<StorageStatsDto> {
    const result = await this.prisma.storedFile.aggregate({
      where: { ownerId, deletedAt: null },
      _sum: { size: true },
    });
    const usedBytes = Number(result._sum.size ?? 0n);
    const quotaBytes = this.configService.get<number>('STORAGE_QUOTA_BYTES_PER_USER')!;
    return {
      usedBytes,
      quotaBytes,
      formattedUsed: this.formatSize(usedBytes),
      formattedQuota: this.formatSize(quotaBytes),
      percentUsed: Math.min(100, Math.round((usedBytes / quotaBytes) * 100)),
    };
  }

  async create(
    buffer: Buffer,
    originalFilename: string,
    mimeType: string | null,
    ownerId: bigint,
    name?: string,
    filePath?: string,
  ): Promise<StoredFile> {
    validateFile(
      {
        originalname: originalFilename,
        mimetype: mimeType ?? 'application/octet-stream',
        size: buffer.length,
        buffer,
      },
      GENERIC_FILE_POLICY,
    );

    const stats = await this.getStorageStats(ownerId);
    if (stats.usedBytes + buffer.length > stats.quotaBytes) {
      throw new PayloadTooLargeException(
        `Quota exceeded: ${stats.formattedUsed} used of ${stats.formattedQuota}`,
      );
    }

    const storedFilename = generateObjectKey(originalFilename);

    await this.storage.store(StorageBucket.Files, storedFilename, buffer, mimeType ?? undefined);

    return this.prisma.storedFile.create({
      data: {
        name: name ?? originalFilename,
        originalFilename,
        storedFilename,
        path: filePath ?? null,
        size: BigInt(buffer.length),
        mimeType: mimeType ?? null,
        ownerId,
      },
    });
  }

  async update(id: bigint, dto: UpdateFileDto, ownerId: bigint): Promise<StoredFile> {
    await this.findById(id, ownerId);
    return this.prisma.storedFile.update({
      where: { id },
      data: {
        name: dto.name,
        path: dto.path,
        description: dto.description,
      },
    });
  }

  /**
   * Soft delete — the object is intentionally kept so {@link restore} works.
   * Physical objects are reclaimed by the GDPR erasure cascade (user deletion)
   * or a future soft-delete grace-period purge, never on soft delete itself.
   */
  async delete(id: bigint, ownerId: bigint): Promise<void> {
    await this.findById(id, ownerId);
    await this.prisma.storedFile.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  async restore(id: bigint, ownerId: bigint): Promise<StoredFile> {
    const file = await this.prisma.storedFile.findFirst({
      where: { id, ownerId, deletedAt: { not: null } },
    });
    if (!file) {
      throw new NotFoundException(`Deleted file ${id} not found`);
    }
    return this.prisma.storedFile.update({
      where: { id },
      data: { deletedAt: null },
    });
  }

  async search(ownerId: bigint, query: string): Promise<StoredFile[]> {
    const where: Prisma.StoredFileWhereInput = {
      ownerId,
      deletedAt: null,
      OR: [
        { name: { contains: query, mode: 'insensitive' } },
        { originalFilename: { contains: query, mode: 'insensitive' } },
        { path: { contains: query, mode: 'insensitive' } },
        { description: { contains: query, mode: 'insensitive' } },
      ],
    };
    return this.prisma.storedFile.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
  }

  /** Opens a streaming read of the stored object for HTTP delivery. */
  async openDownloadStream(storedFilename: string): Promise<Readable> {
    return this.storage.loadStream(StorageBucket.Files, storedFilename);
  }

  formatSize(bytes: bigint | number): string {
    const b = typeof bytes === 'bigint' ? Number(bytes) : bytes;
    if (b < 1024) return `${b} B`;
    if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
    if (b < 1024 * 1024 * 1024) return `${(b / (1024 * 1024)).toFixed(1)} MB`;
    return `${(b / (1024 * 1024 * 1024)).toFixed(1)} GB`;
  }
}
