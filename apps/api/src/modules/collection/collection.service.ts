import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Collection, CollectionMembership, Prisma } from '@prisma/client';
import {
  CollectionEditPolicy,
  CollectionRole,
  CollectionVisibility,
  MembershipStatus,
} from '@prisma/client';

import { coerceEnum } from '../../common/coerce-enum';
import { PrismaService } from '../../prisma/prisma.service';
import { ALL_MODULE_KEYS } from '../module-access/module-catalogue';
import { ATLAS_MODULE_KEYS } from './atlas-catalog.constants';
import { CATALOG_FORK_HANDLERS } from './catalog-fork.registry';
import { CreateCollectionDto } from './dto/create-collection.dto';
import { UpdateCollectionDto } from './dto/update-collection.dto';

/**
 * Collection = the org-owned shareable container (AgDR-LOCAL-0023). `organizationId`
 * OWNS the collection (mirrors the AgDR-LOCAL-0038 record pattern: survives the
 * creator leaving); `createdById` is attribution only. Access tiers resolve against
 * the caller's ACTIVE org (`@CurrentOrg`), exactly as org-owned records do — so a
 * solo user (whose personal lab is their own org) keeps full access, and a lab team
 * shares through the TEAM tier.
 */
@Injectable()
export class CollectionService {
  constructor(private readonly prisma: PrismaService) {}

  /** Collections of `moduleId` the caller may READ: their active org's + any they are a member of. */
  async findAccessible(
    userId: bigint,
    organizationId: bigint,
    moduleId?: string,
  ): Promise<Collection[]> {
    return this.prisma.collection.findMany({
      where: this.accessibleWhere(userId, organizationId, moduleId),
      orderBy: { createdAt: 'desc' },
    });
  }

  async findPagedAccessible(
    userId: bigint,
    organizationId: bigint,
    page: number,
    size: number,
    moduleId?: string,
  ): Promise<{ content: Collection[]; totalElements: number }> {
    const where = this.accessibleWhere(userId, organizationId, moduleId);
    const [content, totalElements] = await this.prisma.$transaction([
      this.prisma.collection.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: page * size,
        take: size,
      }),
      this.prisma.collection.count({ where }),
    ]);
    return { content, totalElements };
  }

  private accessibleWhere(
    userId: bigint,
    organizationId: bigint,
    moduleId?: string,
  ): Prisma.CollectionWhereInput {
    return {
      deletedAt: null,
      ...(moduleId ? { moduleId } : {}),
      // AgDR-LOCAL-0046: the reference catalog (`system:true`) is selectable read-only
      // by every org, alongside the caller's own-org + membership collections.
      OR: [{ organizationId }, { memberships: { some: { userId } } }, { system: true }],
    };
  }

  /**
   * Access without scope restriction — call only after an explicit canView/canEdit
   * check. Never expose directly without a gate.
   */
  async findByIdUnscoped(id: bigint): Promise<Collection> {
    const entry = await this.prisma.collection.findFirst({
      where: { id, deletedAt: null },
    });
    if (!entry) {
      throw new NotFoundException(`Collection ${id} not found`);
    }
    return entry;
  }

  async canView(collectionId: bigint, userId: bigint, organizationId: bigint): Promise<boolean> {
    const col = await this.findByIdUnscoped(collectionId);
    // AgDR-LOCAL-0046: the reference catalog (`system:true`) is read-widened to every org.
    if (col.system) return true;
    if (col.createdById === userId) return true;
    // TEAM = the whole owning lab. PUBLIC is NOT an implicit cross-tenant grant —
    // genuine publishing goes through the explicit quickshare share-link path; an
    // independent lab on the same instance must never auto-see another lab's collection.
    if (col.visibility === CollectionVisibility.TEAM && col.organizationId === organizationId) {
      return true;
    }
    const membership = await this.prisma.collectionMembership.findUnique({
      where: { collectionId_userId: { collectionId, userId } },
      select: { id: true },
    });
    return !!membership;
  }

  async canEdit(collectionId: bigint, userId: bigint, organizationId: bigint): Promise<boolean> {
    const col = await this.findByIdUnscoped(collectionId);
    // AgDR-LOCAL-0046: the reference catalog (`system:true`) is read-widened to every
    // org but NEVER editable in place — the sanctioned write path is to fork it. This
    // mirrors the canView read-allow guard; the org write goes to the forked copy.
    if (col.system) return false;
    if (col.createdById === userId) return true;
    if (col.editPolicy === CollectionEditPolicy.OWNER_ONLY) return false;
    if (col.editPolicy === CollectionEditPolicy.COLLABORATORS) {
      const membership = await this.prisma.collectionMembership.findUnique({
        where: { collectionId_userId: { collectionId, userId } },
      });
      return membership?.role === CollectionRole.EDITOR;
    }
    if (col.editPolicy === CollectionEditPolicy.TEAM) {
      return col.organizationId === organizationId;
    }
    return false;
  }

  async canFork(collectionId: bigint): Promise<boolean> {
    const col = await this.findByIdUnscoped(collectionId);
    return col.forkable;
  }

  async getOrCreateDefault(
    moduleId: string,
    organizationId: bigint,
    createdById: bigint,
  ): Promise<Collection> {
    // Bound the moduleId to the known module catalogue: an unvalidated value would
    // let a caller mint unbounded "Default - <anything>" rows by varying the query.
    if (!ALL_MODULE_KEYS.has(moduleId)) {
      throw new BadRequestException(`Unknown module '${moduleId}'`);
    }
    // AgDR-LOCAL-0046: an Atlas module's default IS the shared `system:true` reference
    // catalog — return it instead of minting a per-org 'Default - <module>' row.
    if ((ATLAS_MODULE_KEYS as readonly string[]).includes(moduleId)) {
      const systemCatalog = await this.prisma.collection.findFirst({
        where: { moduleId, system: true, deletedAt: null },
        orderBy: { id: 'asc' },
      });
      if (systemCatalog) return systemCatalog;
    }
    const existing = await this.prisma.collection.findFirst({
      where: { moduleId, organizationId, defaultCollection: true, deletedAt: null },
    });
    if (existing) return existing;
    return this.prisma.collection.create({
      data: {
        name: `Default - ${moduleId}`,
        moduleId,
        defaultCollection: true,
        visibility: CollectionVisibility.PRIVATE,
        editPolicy: CollectionEditPolicy.OWNER_ONLY,
        organizationId,
        createdById,
      },
    });
  }

  /**
   * Find-or-create the single `system:true` reference catalog for an Atlas module
   * (AgDR-LOCAL-0046 Stage 1). Mirrors {@link getOrCreateDefault}, but the row is the
   * PLATFORM catalog: `system:true` (read-widened to every org by the access
   * resolver, never editable), `forkable:true` (the fork is the sanctioned org write
   * path), owned by the platform org (`organizationId`, a real FK — never NULL).
   *
   * `defaultCollection:true` per AgDR-LOCAL-0046 §3. This does NOT clash with
   * `getOrCreateDefault`'s per-org default: that flag is only ever read scoped by
   * `organizationId` (the "default collection of org X for module Y"), so the system
   * catalog being the default of the PLATFORM org is independent of every tenant
   * org's own default. Keyed on `{ system:true, moduleId, organizationId }`, so it is
   * one canonical catalog per module under the platform org.
   */
  async getOrCreateSystemCatalog(
    moduleId: string,
    organizationId: bigint,
    createdById: bigint,
  ): Promise<Collection> {
    if (!ALL_MODULE_KEYS.has(moduleId)) {
      throw new BadRequestException(`Unknown module '${moduleId}'`);
    }
    const existing = await this.prisma.collection.findFirst({
      where: { moduleId, organizationId, system: true, deletedAt: null },
    });
    if (existing) return existing;
    return this.prisma.collection.create({
      data: {
        name: `Reference catalog - ${moduleId}`,
        moduleId,
        system: true,
        forkable: true,
        defaultCollection: true,
        // Read access is granted platform-wide by the resolver's system-widening, not
        // by visibility; PRIVATE keeps the non-system read tiers closed (no implicit
        // cross-tenant TEAM/PUBLIC grant). OWNER_ONLY since the catalog is never edited
        // in place — the resolver blocks system edits regardless.
        visibility: CollectionVisibility.PRIVATE,
        editPolicy: CollectionEditPolicy.OWNER_ONLY,
        organizationId,
        createdById,
      },
    });
  }

  async create(
    dto: CreateCollectionDto,
    organizationId: bigint,
    createdById: bigint,
  ): Promise<Collection> {
    return this.prisma.collection.create({
      data: {
        name: dto.name,
        moduleId: dto.moduleId,
        visibility:
          coerceEnum(CollectionVisibility, dto.visibility) ?? CollectionVisibility.PRIVATE,
        editPolicy:
          coerceEnum(CollectionEditPolicy, dto.editPolicy) ?? CollectionEditPolicy.OWNER_ONLY,
        forkable: dto.forkable ?? false,
        organizationId,
        createdById,
      },
    });
  }

  async update(
    id: bigint,
    dto: UpdateCollectionDto,
    userId: bigint,
    organizationId: bigint,
  ): Promise<Collection> {
    const col = await this.findByIdUnscoped(id);

    // A `system:true` reference catalog is PLATFORM-managed (AgDR-LOCAL-0046):
    // read-widened to all orgs, never editable in place, always forkable. EVEN the
    // bootstrap user (its `createdById` in a single-tenant deploy) must not retune
    // it — the sanctioned tenant write path is FORK, not edit. Mirrors `delete()`.
    if (col.system) {
      throw new ForbiddenException('System reference catalogs are platform-managed; fork to edit');
    }

    const isCreator = col.createdById === userId;

    // Sharing/admin settings (visibility, editPolicy, forkable) are STRICTLY
    // creator-only — a collaborator with write access must not be able to change
    // who can see or edit the collection (GitHub: write != admin; AgDR-0213 §4).
    const touchesSettings =
      dto.visibility !== undefined || dto.editPolicy !== undefined || dto.forkable !== undefined;
    if (touchesSettings && !isCreator) {
      throw new ForbiddenException(
        'Only the creator can change sharing settings (visibility, edit policy, forkable)',
      );
    }

    if (!isCreator && !(await this.canEdit(id, userId, organizationId))) {
      throw new ForbiddenException('You cannot edit this collection');
    }

    return this.prisma.collection.update({
      where: { id },
      data: {
        name: dto.name,
        visibility: coerceEnum(CollectionVisibility, dto.visibility),
        editPolicy: coerceEnum(CollectionEditPolicy, dto.editPolicy),
        forkable: dto.forkable,
      },
    });
  }

  async delete(id: bigint, userId: bigint): Promise<void> {
    const col = await this.findByIdUnscoped(id);
    if (col.createdById !== userId) {
      throw new ForbiddenException('Only the creator can delete this collection');
    }
    if (col.system) {
      throw new BadRequestException('Cannot delete a system collection');
    }
    await this.prisma.collection.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  async fork(id: bigint, organizationId: bigint, createdById: bigint): Promise<Collection> {
    const source = await this.findByIdUnscoped(id);
    // A fork is a read + copy. A `system:true` reference catalog is PLATFORM data
    // readable by every org (AgDR-LOCAL-0046 Stage 1) and the fork is the SANCTIONED
    // write path — so forking it is always allowed even though tenants cannot edit it
    // in place. For an ordinary collection, visibility governs read (AgDR-0213 /
    // LOCAL-0023); NotFound (not Forbidden) avoids leaking existence of an unviewable
    // collection.
    if (!source.system && !(await this.canView(id, createdById, organizationId))) {
      throw new NotFoundException(`Collection ${id} not found`);
    }
    if (!source.forkable) {
      throw new BadRequestException('Collection is not forkable');
    }

    // ONE editable copy per org per catalog (AgDR-LOCAL-0046 Stage 1). The system
    // catalog's row-copy re-stamps `source='org:<orgId>'` but keeps `externalId`
    // verbatim, so a SECOND fork by the same org would re-insert the same
    // (source, externalId) pairs and trip `ViralStrain @@unique([source, externalId])`
    // (P2002). The unique constraint already implies the single-copy model — so a
    // repeat fork RETURNS the existing fork idempotently rather than failing. Only
    // for `system:true` catalogs: an ordinary forkable collection mints a fresh empty
    // container on every fork (its rows stay in place), so it has no such constraint.
    if (source.system) {
      const existing = await this.prisma.collection.findFirst({
        where: { forkedFromId: source.id, organizationId, deletedAt: null },
      });
      if (existing) return existing;
    }

    // The forked rows' provenance discriminator (Stage 0): an org-forked row is
    // stamped `org:<forking-org-id>`, distinct from the catalog's `curated`/`virodb`.
    const orgSource = `org:${organizationId}`;
    const catalogCopy = source.system ? CATALOG_FORK_HANDLERS[source.moduleId] : undefined;

    // Fork-collection creation + catalog row-copy must be atomic: a half-copied fork
    // (the container but not its rows, or vice-versa) would be a corrupt org copy.
    return this.prisma.$transaction(async (tx) => {
      const fork = await tx.collection.create({
        data: {
          name: `Copie de ${source.name}`,
          moduleId: source.moduleId,
          visibility: CollectionVisibility.PRIVATE,
          editPolicy: CollectionEditPolicy.OWNER_ONLY,
          forkable: false,
          forkedFromId: source.id,
          organizationId,
          createdById,
        },
      });
      // Only a system reference catalog copies its rows into the fork (MS MDM
      // "copy a version"). An ordinary collection forks as an empty container — its
      // records stay in place and are reached through the access resolver.
      if (catalogCopy) {
        await catalogCopy(tx, source.id, {
          collectionId: fork.id,
          organizationId,
          source: orgSource,
        });
      }
      return fork;
    });
  }

  async listMembers(
    collectionId: bigint,
    userId: bigint,
    organizationId: bigint,
  ): Promise<CollectionMembership[]> {
    if (!(await this.canView(collectionId, userId, organizationId))) {
      throw new NotFoundException(`Collection ${collectionId} not found`);
    }
    return this.prisma.collectionMembership.findMany({
      where: { collectionId },
      orderBy: { createdAt: 'asc' },
    });
  }

  async addMember(
    collectionId: bigint,
    memberUserId: bigint,
    role: string,
    actingUserId: bigint,
  ): Promise<CollectionMembership> {
    const col = await this.findByIdUnscoped(collectionId);
    if (col.createdById !== actingUserId) {
      throw new ForbiddenException('Only the creator can add members');
    }

    // Positive validation of the target (OWASP ASVS V4): never mint a membership
    // for a user that does not exist — that would be a dangling FK and a 500 on
    // any later read that joins the user.
    const member = await this.prisma.user.findUnique({
      where: { id: memberUserId },
      select: { id: true },
    });
    if (!member) {
      throw new NotFoundException(`User ${memberUserId} not found`);
    }

    // TEAM visibility is org-scoped by design (AgDR-LOCAL-0023 §Visibility-tier
    // semantics: TEAM = the whole owning lab, never cross-lab; AgDR-LOCAL-0028
    // team-sharing tier). Adding a member who is not an ACTIVE member of the
    // collection's owning org would smuggle a cross-org principal past the team
    // boundary, so reject it. PRIVATE/PUBLIC tiers keep the explicit-grant model
    // (a membership is the legitimate cross-org grant for those), so the org-scope
    // check is gated on TEAM only.
    if (col.visibility === CollectionVisibility.TEAM) {
      const orgMembership = await this.prisma.organizationMembership.findFirst({
        where: {
          organizationId: col.organizationId,
          userId: memberUserId,
          status: MembershipStatus.ACTIVE,
        },
        select: { id: true },
      });
      if (!orgMembership) {
        throw new ForbiddenException(
          `User ${memberUserId} is not an active member of the collection's owning organization`,
        );
      }
    }

    return this.prisma.collectionMembership.create({
      data: {
        collectionId,
        userId: memberUserId,
        role: coerceEnum(CollectionRole, role) ?? CollectionRole.VIEWER,
      },
    });
  }

  async removeMember(
    collectionId: bigint,
    memberUserId: bigint,
    actingUserId: bigint,
  ): Promise<void> {
    const col = await this.findByIdUnscoped(collectionId);
    if (col.createdById !== actingUserId) {
      throw new ForbiddenException('Only the creator can remove members');
    }
    const membership = await this.prisma.collectionMembership.findUnique({
      where: { collectionId_userId: { collectionId, userId: memberUserId } },
    });
    if (!membership) {
      throw new NotFoundException('Member not found');
    }
    await this.prisma.collectionMembership.delete({
      where: { id: membership.id },
    });
  }
}
