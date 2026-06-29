import type { Readable } from 'node:stream';

import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { Note, Prisma } from '@prisma/client';

import { AuditService } from '../../common/audit/audit.service';
import {
  BaseCollectionService,
  type CollectionDelegate,
} from '../../common/collection/base-collection.service';
import {
  CollectionAccessResolver,
  ownerOrCollectionScope,
} from '../../common/collection/collection-access.resolver';
import { StorageBucket } from '../../common/storage/bucket';
import { NOTE_IMAGE_POLICY } from '../../common/storage/file-policies';
import { FileStoragePort } from '../../common/storage/file-storage.port';
import { validateFile } from '../../common/storage/file-validation';
import { generateObjectKey } from '../../common/storage/object-key';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateNoteDto } from './dto/create-note.dto';
import { UpdateNoteDto } from './dto/update-note.dto';

@Injectable()
export class NoteService extends BaseCollectionService {
  protected readonly entityType = 'note';
  // Personal module (AgDR-LOCAL-0038): the model is owner-scoped, not org-owned,
  // so the base bulk operations scope by `ownerId`.
  protected readonly orgField = 'ownerId';
  protected get delegate(): CollectionDelegate {
    return this.prisma.note;
  }

  /** Catalogue key (module-catalogue.ts) for collection-inheritance resolution. */
  private readonly moduleKey = 'note';

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: FileStoragePort,
    private readonly collectionAccess: CollectionAccessResolver,
    audit: AuditService,
  ) {
    super(audit);
  }

  /** Owner-only lookup — for the mutations that stay strictly owner-scoped. */
  private async findOwned(id: bigint, ownerId: bigint): Promise<Note> {
    const entry = await this.prisma.note.findFirst({
      where: { id, ownerId, deletedAt: null },
    });
    if (!entry) {
      throw new NotFoundException(`Note ${id} not found`);
    }
    return entry;
  }

  /**
   * Owner-scoped lookup with the collection-EDITOR fallback (AgDR-LOCAL-0023): a
   * non-owner caller may mutate a record filed into a collection they can edit.
   * One extra query only on the fallback path.
   */
  private async findEditable(id: bigint, ownerId: bigint, orgIds: bigint[]): Promise<Note> {
    const entry = await this.prisma.note.findFirst({
      where: { id, ownerId, deletedAt: null },
    });
    if (entry) return entry;
    const shared = await this.prisma.note.findFirst({
      where: { id, deletedAt: null },
    });
    if (
      shared &&
      (await this.collectionAccess.canEditCollection(shared.collectionId, ownerId, orgIds))
    ) {
      return shared;
    }
    throw new NotFoundException(`Note ${id} not found`);
  }

  /**
   * Filing a record into a collection is a write to that collection's content
   * (AgDR-LOCAL-0023) — require EDITOR-level access on the target collection.
   */
  private async assertCollectionAssignable(
    collectionId: number | null | undefined,
    userId: bigint,
    orgIds: bigint[],
  ): Promise<void> {
    if (!collectionId) return;
    const allowed = await this.collectionAccess.canEditCollection(
      BigInt(collectionId),
      userId,
      orgIds,
    );
    if (!allowed) {
      throw new BadRequestException('Invalid collection');
    }
  }

  async findAllByOwner(ownerId: bigint, orgIds: bigint[]): Promise<Note[]> {
    const viewable = await this.collectionAccess.viewableCollectionIdsForModule(
      ownerId,
      orgIds,
      this.moduleKey,
    );
    return this.prisma.note.findMany({
      where: { deletedAt: null, AND: [ownerOrCollectionScope(ownerId, viewable)] },
      orderBy: [{ pinned: 'desc' }, { createdAt: 'desc' }],
    });
  }

  async findPagedByOwner(
    ownerId: bigint,
    orgIds: bigint[],
    page: number,
    size: number,
  ): Promise<{ content: Note[]; totalElements: number }> {
    const viewable = await this.collectionAccess.viewableCollectionIdsForModule(
      ownerId,
      orgIds,
      this.moduleKey,
    );
    const where: Prisma.NoteWhereInput = {
      deletedAt: null,
      AND: [ownerOrCollectionScope(ownerId, viewable)],
    };
    const [content, totalElements] = await this.prisma.$transaction([
      this.prisma.note.findMany({
        where,
        orderBy: [{ pinned: 'desc' }, { createdAt: 'desc' }],
        skip: page * size,
        take: size,
      }),
      this.prisma.note.count({ where }),
    ]);
    return { content, totalElements };
  }

  async findById(id: bigint, ownerId: bigint, orgIds: bigint[]): Promise<Note> {
    const entry = await this.prisma.note.findFirst({
      where: { id, ownerId, deletedAt: null },
    });
    if (entry) return entry;
    // AgDR-LOCAL-0023 fallback: visible when filed into a collection the caller may view.
    const shared = await this.prisma.note.findFirst({
      where: { id, deletedAt: null },
    });
    if (
      shared &&
      (await this.collectionAccess.canViewCollection(shared.collectionId, ownerId, orgIds))
    ) {
      return shared;
    }
    throw new NotFoundException(`Note ${id} not found`);
  }

  async create(dto: CreateNoteDto, ownerId: bigint, orgIds: bigint[]): Promise<Note> {
    await this.assertCollectionAssignable(dto.collectionId, ownerId, orgIds);
    const note = await this.prisma.note.create({
      data: {
        title: dto.title,
        content: dto.content ?? null,
        color: dto.color ?? null,
        pinned: dto.pinned ?? false,
        tags: dto.tags && dto.tags.length > 0 ? dto.tags.join(',') : null,
        collectionId: dto.collectionId ? BigInt(dto.collectionId) : null,
        ownerId,
      },
    });
    await this.recordActivity('create', ownerId, String(note.id));
    return note;
  }

  async update(id: bigint, dto: UpdateNoteDto, ownerId: bigint, orgIds: bigint[]): Promise<Note> {
    await this.findEditable(id, ownerId, orgIds);
    let collectionId: bigint | null | undefined;
    if (dto.collectionId !== undefined) {
      await this.assertCollectionAssignable(dto.collectionId, ownerId, orgIds);
      collectionId = dto.collectionId ? BigInt(dto.collectionId) : null;
    }
    let tags: string | null | undefined;
    if (dto.tags !== undefined) {
      tags = dto.tags.length > 0 ? dto.tags.join(',') : null;
    }
    const updated = await this.prisma.note.update({
      where: { id },
      data: {
        title: dto.title,
        content: dto.content,
        color: dto.color,
        pinned: dto.pinned,
        tags,
        collectionId,
      },
    });
    await this.recordActivity('update', ownerId, String(id));
    return updated;
  }

  async togglePin(id: bigint, ownerId: bigint): Promise<Note> {
    const entry = await this.findOwned(id, ownerId);
    const updated = await this.prisma.note.update({
      where: { id },
      data: { pinned: !entry.pinned },
    });
    await this.recordActivity('update', ownerId, String(id));
    return updated;
  }

  async delete(id: bigint, ownerId: bigint, orgIds: bigint[]): Promise<void> {
    await this.findEditable(id, ownerId, orgIds);
    await this.prisma.note.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    await this.recordActivity('delete', ownerId, String(id));
  }

  async restore(id: bigint, ownerId: bigint): Promise<Note> {
    const entry = await this.prisma.note.findFirst({
      where: { id, ownerId, deletedAt: { not: null } },
    });
    if (!entry) {
      throw new NotFoundException(`Note ${id} not found`);
    }
    const restored = await this.prisma.note.update({
      where: { id },
      data: { deletedAt: null },
    });
    await this.recordActivity('restore', ownerId, String(id));
    return restored;
  }

  async search(ownerId: bigint, orgIds: bigint[], query: string): Promise<Note[]> {
    const where = await this.buildSearchWhere(ownerId, orgIds, query);
    return this.prisma.note.findMany({
      where,
      orderBy: [{ pinned: 'desc' }, { createdAt: 'desc' }],
    });
  }

  async searchPaged(
    ownerId: bigint,
    orgIds: bigint[],
    query: string,
    page: number,
    size: number,
  ): Promise<{ content: Note[]; totalElements: number }> {
    const where = await this.buildSearchWhere(ownerId, orgIds, query);
    const [content, totalElements] = await this.prisma.$transaction([
      this.prisma.note.findMany({
        where,
        orderBy: [{ pinned: 'desc' }, { createdAt: 'desc' }],
        skip: page * size,
        take: size,
      }),
      this.prisma.note.count({ where }),
    ]);
    return { content, totalElements };
  }

  async searchByTags(ownerId: bigint, orgIds: bigint[], query: string): Promise<Note[]> {
    const viewable = await this.collectionAccess.viewableCollectionIdsForModule(
      ownerId,
      orgIds,
      this.moduleKey,
    );
    return this.prisma.note.findMany({
      where: {
        deletedAt: null,
        tags: { contains: query, mode: 'insensitive' },
        AND: [ownerOrCollectionScope(ownerId, viewable)],
      },
      orderBy: [{ pinned: 'desc' }, { createdAt: 'desc' }],
    });
  }

  async uploadImage(
    id: bigint,
    ownerId: bigint,
    fileBuffer: Buffer,
    originalName: string,
    contentType: string,
  ): Promise<Note> {
    validateFile(
      {
        originalname: originalName,
        mimetype: contentType,
        size: fileBuffer.length,
        buffer: fileBuffer,
      },
      NOTE_IMAGE_POLICY,
    );

    const entry = await this.findOwned(id, ownerId);

    if (entry.imageFilename) {
      await this.storage.remove(StorageBucket.Notes, entry.imageFilename);
    }

    const storedFilename = generateObjectKey(originalName);
    await this.storage.store(StorageBucket.Notes, storedFilename, fileBuffer, contentType);

    const updated = await this.prisma.note.update({
      where: { id },
      data: {
        imageFilename: storedFilename,
        imageOriginalName: originalName,
        imageContentType: contentType,
      },
    });
    await this.recordActivity('update', ownerId, String(id));
    return updated;
  }

  async openImageStream(
    id: bigint,
    ownerId: bigint,
  ): Promise<{ stream: Readable; contentType: string; originalName: string }> {
    const entry = await this.findOwned(id, ownerId);
    if (!entry.imageFilename) {
      throw new NotFoundException(`No image associated with note ${id}`);
    }

    const exists = await this.storage.exists(StorageBucket.Notes, entry.imageFilename);
    if (!exists) {
      throw new NotFoundException(`Image file not found`);
    }

    return {
      stream: await this.storage.loadStream(StorageBucket.Notes, entry.imageFilename),
      contentType: entry.imageContentType ?? 'application/octet-stream',
      originalName: entry.imageOriginalName ?? entry.imageFilename,
    };
  }

  async deleteImage(id: bigint, ownerId: bigint): Promise<Note> {
    const entry = await this.findOwned(id, ownerId);
    if (entry.imageFilename) {
      await this.storage.remove(StorageBucket.Notes, entry.imageFilename);
    }

    const updated = await this.prisma.note.update({
      where: { id },
      data: {
        imageFilename: null,
        imageOriginalName: null,
        imageContentType: null,
      },
    });
    await this.recordActivity('update', ownerId, String(id));
    return updated;
  }

  private async buildSearchWhere(
    ownerId: bigint,
    orgIds: bigint[],
    query: string,
  ): Promise<Prisma.NoteWhereInput> {
    const viewable = await this.collectionAccess.viewableCollectionIdsForModule(
      ownerId,
      orgIds,
      this.moduleKey,
    );
    return {
      deletedAt: null,
      // AND-composed so the access-scope OR and the text-search OR never merge.
      AND: [
        ownerOrCollectionScope(ownerId, viewable),
        {
          OR: [
            { title: { contains: query, mode: 'insensitive' } },
            { content: { contains: query, mode: 'insensitive' } },
            { tags: { contains: query, mode: 'insensitive' } },
          ],
        },
      ],
    };
  }
}
