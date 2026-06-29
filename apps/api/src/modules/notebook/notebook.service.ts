import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Notebook, NotebookEntry, SignatureMeaning } from '@prisma/client';
import { NotebookEntryStatus, Prisma } from '@prisma/client';

import type { AuthUser } from '../../auth/jwt.strategy';
import { AuditService } from '../../common/audit/audit.service';
import { resolveOptionalBigInt } from '../../common/coerce-optional';
import {
  BaseCollectionService,
  type CollectionDelegate,
} from '../../common/collection/base-collection.service';
import {
  CollectionAccessResolver,
  orgOrCollectionScope,
} from '../../common/collection/collection-access.resolver';
import { escapeCsvCell } from '../../common/csv/escape-csv';
import { PrismaService } from '../../prisma/prisma.service';
import { SignatureService } from '../signatures/signature.service';
import { CreateNotebookDto } from './dto/create-notebook.dto';
import { CreateNotebookEntryDto, NotebookEntryStatusDto } from './dto/create-notebook-entry.dto';
import { SignEntryDto } from './dto/sign-entry.dto';
import { UpdateNotebookDto } from './dto/update-notebook.dto';
import { UpdateNotebookEntryDto } from './dto/update-notebook-entry.dto';

// Notebook reads carry the entry count so the DTO can report `entryCount`.
const notebookInclude = {
  _count: { select: { entries: true } },
} satisfies Prisma.NotebookInclude;

export type NotebookWithCount = Prisma.NotebookGetPayload<{
  include: typeof notebookInclude;
}>;

// PATCH helper: pass `undefined` through untouched (field absent from the
// update), otherwise normalise the provided value to its persisted shape.
function patch<T, R>(value: T | undefined, transform: (v: T) => R): R | undefined {
  return value === undefined ? undefined : transform(value);
}

@Injectable()
export class NotebookService extends BaseCollectionService {
  protected readonly entityType = 'notebook';
  protected get delegate(): CollectionDelegate {
    return this.prisma.notebook;
  }

  /** Catalogue key (module-catalogue.ts) for collection-inheritance resolution. */
  private readonly moduleKey = 'notebook';

  constructor(
    private readonly prisma: PrismaService,
    private readonly collectionAccess: CollectionAccessResolver,
    audit: AuditService,
    private readonly signatures: SignatureService,
  ) {
    super(audit);
  }

  /**
   * Org-scoped lookup with the collection-EDITOR fallback (AgDR-LOCAL-0023): a
   * non-owner-org caller may mutate a record filed into a collection they can
   * edit. One extra query only on the fallback path.
   */
  private async findEditable(
    id: bigint,
    organizationId: bigint,
    userId: bigint,
  ): Promise<Notebook> {
    const notebook = await this.prisma.notebook.findFirst({
      where: { id, organizationId, deletedAt: null },
    });
    if (notebook) return notebook;
    const shared = await this.prisma.notebook.findFirst({ where: { id, deletedAt: null } });
    if (
      shared &&
      (await this.collectionAccess.canEditCollection(shared.collectionId, userId, [organizationId]))
    ) {
      return shared;
    }
    throw new NotFoundException(`Notebook ${id} not found`);
  }

  /**
   * Filing a record into a collection is a write to that collection's content
   * (AgDR-LOCAL-0023) — require EDITOR-level access on the target collection.
   */
  private async assertCollectionAssignable(
    collectionId: number | null | undefined,
    organizationId: bigint,
    userId: bigint,
  ): Promise<void> {
    if (!collectionId) return;
    const allowed = await this.collectionAccess.canEditCollection(BigInt(collectionId), userId, [
      organizationId,
    ]);
    if (!allowed) {
      throw new BadRequestException('Invalid collection');
    }
  }

  // ──────────────── Notebook ────────────────

  async findAll(organizationId: bigint, userId: bigint): Promise<NotebookWithCount[]> {
    const viewable = await this.collectionAccess.viewableCollectionIdsForModule(
      userId,
      [organizationId],
      this.moduleKey,
    );
    return this.prisma.notebook.findMany({
      where: { deletedAt: null, AND: [orgOrCollectionScope(organizationId, viewable)] },
      orderBy: { createdAt: 'desc' },
      include: notebookInclude,
    });
  }

  async findPaged(
    organizationId: bigint,
    userId: bigint,
    page: number,
    size: number,
  ): Promise<{ content: NotebookWithCount[]; totalElements: number }> {
    const viewable = await this.collectionAccess.viewableCollectionIdsForModule(
      userId,
      [organizationId],
      this.moduleKey,
    );
    const where: Prisma.NotebookWhereInput = {
      deletedAt: null,
      AND: [orgOrCollectionScope(organizationId, viewable)],
    };
    const [content, totalElements] = await this.prisma.$transaction([
      this.prisma.notebook.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: page * size,
        take: size,
        include: notebookInclude,
      }),
      this.prisma.notebook.count({ where }),
    ]);
    return { content, totalElements };
  }

  async findById(id: bigint, organizationId: bigint, userId: bigint): Promise<NotebookWithCount> {
    const notebook = await this.prisma.notebook.findFirst({
      where: { id, organizationId, deletedAt: null },
      include: notebookInclude,
    });
    if (notebook) return notebook;
    // AgDR-LOCAL-0023 fallback: visible when filed into a collection the caller may view.
    const shared = await this.prisma.notebook.findFirst({
      where: { id, deletedAt: null },
      include: notebookInclude,
    });
    if (
      shared &&
      (await this.collectionAccess.canViewCollection(shared.collectionId, userId, [organizationId]))
    ) {
      return shared;
    }
    throw new NotFoundException(`Notebook ${id} not found`);
  }

  private async buildSearchWhere(
    organizationId: bigint,
    userId: bigint,
    query: string,
  ): Promise<Prisma.NotebookWhereInput> {
    const viewable = await this.collectionAccess.viewableCollectionIdsForModule(
      userId,
      [organizationId],
      this.moduleKey,
    );
    return {
      deletedAt: null,
      // AND-composed so the access-scope OR and the text-search OR never merge.
      AND: [
        orgOrCollectionScope(organizationId, viewable),
        {
          OR: [
            { name: { contains: query, mode: 'insensitive' } },
            { description: { contains: query, mode: 'insensitive' } },
          ],
        },
      ],
    };
  }

  async search(
    organizationId: bigint,
    userId: bigint,
    query: string,
  ): Promise<NotebookWithCount[]> {
    return this.prisma.notebook.findMany({
      where: await this.buildSearchWhere(organizationId, userId, query),
      orderBy: { createdAt: 'desc' },
      include: notebookInclude,
    });
  }

  async searchPaged(
    organizationId: bigint,
    userId: bigint,
    query: string,
    page: number,
    size: number,
  ): Promise<{ content: NotebookWithCount[]; totalElements: number }> {
    const where = await this.buildSearchWhere(organizationId, userId, query);
    const [content, totalElements] = await this.prisma.$transaction([
      this.prisma.notebook.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: page * size,
        take: size,
        include: notebookInclude,
      }),
      this.prisma.notebook.count({ where }),
    ]);
    return { content, totalElements };
  }

  async create(
    dto: CreateNotebookDto,
    organizationId: bigint,
    userId: bigint,
  ): Promise<NotebookWithCount> {
    await this.assertCollectionAssignable(dto.collectionId, organizationId, userId);
    const notebook = await this.prisma.notebook.create({
      data: {
        name: dto.name,
        description: dto.description ?? null,
        collectionId: dto.collectionId ? BigInt(dto.collectionId) : null,
        organizationId,
        createdById: userId,
      },
      include: notebookInclude,
    });
    await this.recordActivity('create', userId, String(notebook.id));
    return notebook;
  }

  async update(
    id: bigint,
    dto: UpdateNotebookDto,
    organizationId: bigint,
    userId: bigint,
  ): Promise<NotebookWithCount> {
    await this.findEditable(id, organizationId, userId);
    await this.assertCollectionAssignable(dto.collectionId, organizationId, userId);

    const updated = await this.prisma.notebook.update({
      where: { id },
      data: {
        name: dto.name,
        description: dto.description,
        collectionId: resolveOptionalBigInt(dto.collectionId),
      },
      include: notebookInclude,
    });
    await this.recordActivity('update', userId, String(id));
    return updated;
  }

  async delete(id: bigint, organizationId: bigint, userId: bigint): Promise<void> {
    await this.findEditable(id, organizationId, userId);
    await this.prisma.notebook.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    await this.recordActivity('delete', userId, String(id));
  }

  async restore(id: bigint, organizationId: bigint, userId: bigint): Promise<NotebookWithCount> {
    const notebook = await this.prisma.notebook.findFirst({
      where: { id, organizationId, deletedAt: { not: null } },
    });
    if (!notebook) {
      throw new NotFoundException(`Deleted notebook ${id} not found`);
    }
    const restored = await this.prisma.notebook.update({
      where: { id },
      data: { deletedAt: null },
      include: notebookInclude,
    });
    await this.recordActivity('restore', userId, String(id));
    return restored;
  }

  // ──────────────── NotebookEntry ────────────────

  async verifyNotebookOwnership(notebookId: bigint, organizationId: bigint): Promise<Notebook> {
    const notebook = await this.prisma.notebook.findFirst({
      where: { id: notebookId, organizationId, deletedAt: null },
    });
    if (!notebook) {
      throw new ForbiddenException(`Access to notebook ${notebookId} denied`);
    }
    return notebook;
  }

  async findAllEntries(notebookId: bigint, organizationId: bigint): Promise<NotebookEntry[]> {
    await this.verifyNotebookOwnership(notebookId, organizationId);
    return this.prisma.notebookEntry.findMany({
      where: { notebookId, deletedAt: null },
      orderBy: { entryDate: 'desc' },
    });
  }

  /**
   * Cross-notebook "to sign" inbox (AgDR-LOCAL-0011, #482): entries across the
   * organisation awaiting a signature action the current user can actually
   * take —
   *   • IN_REVIEW (any member may sign/approve), or
   *   • SIGNED but not yet counter-signed, by a *different* user than the
   *     original signer (the four-eyes counter-signature; the signer is
   *     excluded because the service rejects a self-counter-sign).
   * Filtered on the entry's own indexed organizationId; soft-deleted entries
   * and entries of a soft-deleted notebook are excluded.
   */
  async findReviewQueue(organizationId: bigint, userId: bigint): Promise<NotebookEntry[]> {
    return this.prisma.notebookEntry.findMany({
      where: {
        organizationId,
        deletedAt: null,
        notebook: { deletedAt: null },
        OR: [
          { status: NotebookEntryStatus.IN_REVIEW },
          { status: NotebookEntryStatus.SIGNED, counterSignedBy: null, signedBy: { not: userId } },
        ],
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async findEntryById(
    notebookId: bigint,
    entryId: bigint,
    organizationId: bigint,
  ): Promise<NotebookEntry> {
    await this.verifyNotebookOwnership(notebookId, organizationId);
    const entry = await this.prisma.notebookEntry.findFirst({
      where: { id: entryId, notebookId, deletedAt: null },
    });
    if (!entry) {
      throw new NotFoundException(`Entry ${entryId} not found in notebook ${notebookId}`);
    }
    return entry;
  }

  async createEntry(
    notebookId: bigint,
    dto: CreateNotebookEntryDto,
    organizationId: bigint,
    userId: bigint,
  ): Promise<NotebookEntry> {
    await this.verifyNotebookOwnership(notebookId, organizationId);
    // AgDR-LOCAL-0011: an ELN entry is born DRAFT. A SIGNED/IN_REVIEW birth would
    // back-date the regulated lifecycle (21 CFR §11 / ALCOA+) — reject it rather
    // than silently coerce, so the caller sees the lifecycle is enforced.
    if (dto.status !== undefined && dto.status !== NotebookEntryStatusDto.DRAFT) {
      throw new BadRequestException(
        'A notebook entry must be created as DRAFT; sign it via a subsequent update.',
      );
    }
    const entry = await this.prisma.notebookEntry.create({
      data: {
        notebookId,
        title: dto.title,
        content: dto.content ?? null,
        entryDate: new Date(dto.entryDate),
        tags: dto.tags && dto.tags.length > 0 ? dto.tags.join(',') : null,
        template: dto.template ?? 'BLANK',
        status: NotebookEntryStatus.DRAFT,
        projectId: dto.projectId ? BigInt(dto.projectId) : null,
        assigneeId: dto.assigneeId ? BigInt(dto.assigneeId) : null,
        alertPriority: dto.alertPriority ?? null,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
        linkedEquipmentIds: dto.linkedEquipmentIds ?? Prisma.DbNull,
        sopId: dto.sopId ? BigInt(dto.sopId) : null,
        organizationId,
        createdById: userId,
      },
    });
    await this.recordActivity('entry.create', userId, String(entry.id));
    return entry;
  }

  async updateEntry(
    notebookId: bigint,
    entryId: bigint,
    dto: UpdateNotebookEntryDto,
    organizationId: bigint,
    userId: bigint,
  ): Promise<NotebookEntry> {
    const entry = await this.findEntryById(notebookId, entryId, organizationId);

    // AgDR-LOCAL-0011 lifecycle enforcement (21 CFR §11 / ALCOA+): the persisted
    // status — not the DTO — drives what may change. Build the signature stamps
    // the transition implies, then write only what the lifecycle permits.
    const signatureStamp = this.enforceEntryLifecycle(entry, dto, userId);

    // PATCH semantics: an absent field (undefined) leaves the column untouched;
    // a present value is normalised to its persisted shape.
    const toFk = (v: number) => (v ? BigInt(v) : null);

    const updated = await this.prisma.notebookEntry.update({
      where: { id: entryId },
      data: {
        title: dto.title,
        content: dto.content,
        entryDate: dto.entryDate ? new Date(dto.entryDate) : undefined,
        tags: patch(dto.tags, (t) => (t.length > 0 ? t.join(',') : null)),
        template: dto.template,
        status: dto.status,
        projectId: patch(dto.projectId, toFk),
        assigneeId: patch(dto.assigneeId, toFk),
        alertPriority: dto.alertPriority,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
        linkedEquipmentIds: dto.linkedEquipmentIds,
        sopId: patch(dto.sopId, toFk),
        ...signatureStamp,
      },
    });
    await this.recordActivity('entry.update', userId, String(entryId));
    return updated;
  }

  // Content-bearing fields whose mutation is a lab-record change. Status, project,
  // assignee and signature columns are lifecycle/metadata, handled separately.
  private static readonly CONTENT_FIELDS = [
    'title',
    'content',
    'entryDate',
    'tags',
    'template',
    'alertPriority',
    'dueDate',
    'linkedEquipmentIds',
    'sopId',
  ] as const satisfies readonly (keyof UpdateNotebookEntryDto)[];

  /**
   * Sign or counter-sign an entry with a re-authentication challenge (AgDR-LOCAL-0039
   * / #477, applies AgDR-0235). Unlike the legacy honor-system stamp on the PUT path,
   * the signer is RE-AUTHENTICATED at sign time (21 CFR Part 11 §11.200), an immutable
   * SignatureManifest (printed name + UTC + meaning + SHA-256 content hash, §11.50) is
   * written and `record.signed` is journaled (AgDR-0136) — then, only on a passing
   * challenge, the lifecycle is flipped. A failed re-auth aborts with NO state change.
   */
  async signEntry(
    ref: { notebookId: bigint; entryId: bigint },
    user: AuthUser,
    dto: SignEntryDto,
  ): Promise<NotebookEntry> {
    // Derive the org-owning lab + signer id from the authenticated principal,
    // mirroring @CurrentOrg's null→403 guard (AgDR-LOCAL-0038). Bundling the entry
    // locator + passing `user` holds this to ≤4 params (AgDR-0025) without a new
    // eslint suppression.
    const organizationId = user.activeOrganizationId;
    if (organizationId === undefined) {
      throw new ForbiddenException('No active organisation for this request');
    }
    const signerUserId = BigInt(user.id);
    const entry = await this.findEntryById(ref.notebookId, ref.entryId, organizationId);
    const { meaning, stamp } = this.resolveSignatureStep(entry, signerUserId);

    // Canonical content at sign time → SHA-256 in the manifest (Annex 11 §14(b) /
    // eIDAS Art. 26(d): any later change to the signed content is detectable).
    const recordContent = JSON.stringify({
      id: Number(entry.id),
      title: entry.title,
      content: entry.content,
      entryDate: entry.entryDate.toISOString(),
      tags: entry.tags,
    });

    await this.signatures.sign({
      signerUserId,
      organizationId,
      recordType: 'NotebookEntry',
      recordId: entry.id,
      recordContent,
      meaning,
      reauth: { method: dto.reauthMethod, credential: dto.reauthCredential },
    });

    // Manifest written + re-auth passed → flip the AgDR-LOCAL-0011 lifecycle.
    return this.prisma.notebookEntry.update({
      where: { id: entry.id },
      data: { ...stamp, status: NotebookEntryStatus.SIGNED },
    });
  }

  // AgDR-LOCAL-0011 lifecycle for the signing act: a DRAFT/IN_REVIEW entry takes the
  // author signature (AUTHORED); a SIGNED entry takes a four-eyes counter-signature
  // (REVIEWED) from a non-author, once.
  private resolveSignatureStep(
    entry: NotebookEntry,
    signerUserId: bigint,
  ): { meaning: SignatureMeaning; stamp: Prisma.NotebookEntryUpdateInput } {
    if (entry.status === NotebookEntryStatus.SIGNED) {
      if (entry.counterSignedBy !== null) {
        throw new ForbiddenException('This entry is already signed and counter-signed.');
      }
      if (entry.signedBy !== null && entry.signedBy === signerUserId) {
        throw new ForbiddenException(
          'The author of a SIGNED entry cannot counter-sign it (four-eyes rule).',
        );
      }
      return {
        meaning: 'REVIEWED',
        stamp: { counterSignedBy: signerUserId, counterSignedAt: new Date() },
      };
    }
    return { meaning: 'AUTHORED', stamp: { signedBy: signerUserId, signedAt: new Date() } };
  }

  private dtoTouchesContent(dto: UpdateNotebookEntryDto): boolean {
    return NotebookService.CONTENT_FIELDS.some((f) => dto[f] !== undefined);
  }

  /**
   * Validate the requested transition against the persisted status (AgDR-LOCAL-0011
   * state machine: DRAFT → IN_REVIEW → SIGNED, reopen IN_REVIEW → DRAFT) and return
   * the signature columns the transition stamps. Throws on any illegal edit/transition.
   */
  private enforceEntryLifecycle(
    entry: NotebookEntry,
    dto: UpdateNotebookEntryDto,
    actingUserId: bigint,
  ): Prisma.NotebookEntryUpdateInput {
    const current = entry.status;
    // The DTO status enum and the Prisma status enum are distinct TS types sharing
    // identical string members; index the Prisma enum by the DTO value to land in
    // a single enum type for all comparisons below.
    const target = dto.status === undefined ? current : NotebookEntryStatus[dto.status];

    // SIGNED is immutable except for the counter-signature step.
    if (current === NotebookEntryStatus.SIGNED) {
      if (this.dtoTouchesContent(dto)) {
        throw new ForbiddenException(
          'A SIGNED notebook entry is immutable; its content cannot be edited.',
        );
      }
      if (target !== NotebookEntryStatus.SIGNED) {
        throw new ForbiddenException(
          'A SIGNED notebook entry cannot be moved back to DRAFT or IN_REVIEW.',
        );
      }
      // Counter-signature (four-eyes): a user other than the author may close the
      // double-signature once, stamping counterSignedAt. The author cannot
      // counter-sign their own entry; a second counter-sign is rejected.
      if (entry.counterSignedBy === null) {
        if (entry.signedBy !== null && entry.signedBy === actingUserId) {
          throw new ForbiddenException(
            'The author of a SIGNED entry cannot counter-sign it (four-eyes rule).',
          );
        }
        return { counterSignedBy: actingUserId, counterSignedAt: new Date() };
      }
      // Already fully signed and counter-signed: nothing left to change.
      return {};
    }

    // IN_REVIEW is read-only for the author: only a status transition is allowed
    // (approve → SIGNED, or reject/reopen → DRAFT), never a content edit.
    if (current === NotebookEntryStatus.IN_REVIEW && this.dtoTouchesContent(dto)) {
      throw new ForbiddenException(
        'A notebook entry IN_REVIEW is read-only; move it back to DRAFT to edit.',
      );
    }

    // Reject unreachable transitions (the enum only has DRAFT/IN_REVIEW/SIGNED,
    // and SIGNED-as-source is handled above; the remaining illegal case is none —
    // DRAFT↔IN_REVIEW and DRAFT/IN_REVIEW→SIGNED are all valid forward moves).

    // Transition to SIGNED stamps the author signature.
    if (target === NotebookEntryStatus.SIGNED) {
      return { signedBy: actingUserId, signedAt: new Date() };
    }

    return {};
  }

  async deleteEntry(
    notebookId: bigint,
    entryId: bigint,
    organizationId: bigint,
    userId: bigint,
  ): Promise<void> {
    await this.findEntryById(notebookId, entryId, organizationId);
    await this.prisma.notebookEntry.update({
      where: { id: entryId },
      data: { deletedAt: new Date() },
    });
    await this.recordActivity('entry.delete', userId, String(entryId));
  }

  async restoreEntry(
    notebookId: bigint,
    entryId: bigint,
    organizationId: bigint,
    userId: bigint,
  ): Promise<NotebookEntry> {
    await this.verifyNotebookOwnership(notebookId, organizationId);
    const entry = await this.prisma.notebookEntry.findFirst({
      where: { id: entryId, notebookId, deletedAt: { not: null } },
    });
    if (!entry) {
      throw new NotFoundException(`Deleted entry ${entryId} not found in notebook ${notebookId}`);
    }
    const restored = await this.prisma.notebookEntry.update({
      where: { id: entryId },
      data: { deletedAt: null },
    });
    await this.recordActivity('entry.restore', userId, String(entryId));
    return restored;
  }

  async exportCsv(organizationId: bigint): Promise<string> {
    const notebooks = await this.prisma.notebook.findMany({
      where: { organizationId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });
    const header = 'id,name,description,createdAt';
    const rows = notebooks.map((n) =>
      [
        n.id.toString(),
        escapeCsvCell(n.name),
        escapeCsvCell(n.description ?? ''),
        n.createdAt.toISOString(),
      ].join(','),
    );
    return [header, ...rows].join('\n');
  }
}
