import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { type EntityLink, Prisma } from '@prisma/client';

import { AuditService } from '../../common/audit/audit.service';
import {
  BaseCollectionService,
  type CollectionDelegate,
} from '../../common/collection/base-collection.service';
import { EntityOwnershipResolver } from '../../common/collection/entity-ownership-resolver';
import { PrismaService } from '../../prisma/prisma.service';
import { isEntityType } from '../module-access/entity-vocabulary';
import { CreateEntityLinkDto } from './dto/create-entity-link.dto';

/** A polymorphic edge endpoint — the morph-map slug + the entity id. */
interface Endpoint {
  type: string;
  id: bigint;
}

@Injectable()
export class EntityLinkService extends BaseCollectionService {
  protected readonly entityType = 'entity-link';
  protected get delegate(): CollectionDelegate {
    return this.prisma.entityLink;
  }

  constructor(
    private readonly prisma: PrismaService,
    private readonly ownership: EntityOwnershipResolver,
    audit: AuditService,
  ) {
    super(audit);
  }

  async findAllByOwner(ownerId: bigint): Promise<EntityLink[]> {
    return this.prisma.entityLink.findMany({
      where: { ownerId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findPagedByOwner(
    ownerId: bigint,
    page: number,
    size: number,
  ): Promise<{ content: EntityLink[]; totalElements: number }> {
    const where: Prisma.EntityLinkWhereInput = { ownerId, deletedAt: null };
    const [content, totalElements] = await this.prisma.$transaction([
      this.prisma.entityLink.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: page * size,
        take: size,
      }),
      this.prisma.entityLink.count({ where }),
    ]);
    return { content, totalElements };
  }

  async findById(id: bigint, ownerId: bigint): Promise<EntityLink> {
    const entry = await this.prisma.entityLink.findFirst({
      where: { id, ownerId, deletedAt: null },
    });
    if (!entry) {
      throw new NotFoundException(`EntityLink ${id} not found`);
    }
    return entry;
  }

  /**
   * Edges touching an entity, in BOTH directions: rows where the entity is the
   * source `(sourceType, sourceId) = (type, id)` OR the target
   * `(targetType, targetId) = (type, id)`. Owner-scoped. This is the reverse-
   * traversal the two `@@index`es (out-of-X, into-Y) serve.
   */
  async findByEntity(entityType: string, entityId: bigint, ownerId: bigint): Promise<EntityLink[]> {
    return this.prisma.entityLink.findMany({
      where: {
        ownerId,
        deletedAt: null,
        OR: [
          { sourceType: entityType, sourceId: entityId },
          { targetType: entityType, targetId: entityId },
        ],
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Create a directed edge. The security core (AgDR-0232 §4 / AgDR-LOCAL-0037
   * §4 / AgDR-LOCAL-0038):
   *
   *  (a) both slugs must be registered morph-map slugs (`isEntityType`);
   *  (b) the caller's ACTIVE ORGANISATION must own BOTH endpoints — resolved via
   *      the EntityOwnershipResolver (now org-ownership), FAIL-CLOSED if either
   *      slug has no resolver or either entity is missing / owned by a different
   *      org (403). Cross-org links are blocked. This closes OWASP API3:2023
   *      BOPLA (the audit's #464 class);
   *  (c) restore-on-recreate: a soft-deleted edge with the same 5-tuple
   *      `@@unique` is restored rather than duplicated (idempotent edge).
   *
   * The edge row itself stays owner-scoped by the creating user (`ownerId`); the
   * org id (`orgId`) gates only the both-endpoints ownership check.
   *
   * The mutation is AuditLog-journaled (AgDR-0136) — the 21 CFR §11.10(e) /
   * ALCOA+ contemporaneous trail an edge on a SIGNED ELN entry requires.
   */
  async create(dto: CreateEntityLinkDto, ownerId: bigint, orgId: bigint): Promise<EntityLink> {
    const source: Endpoint = { type: dto.sourceType, id: BigInt(dto.sourceId) };
    const target: Endpoint = { type: dto.targetType, id: BigInt(dto.targetId) };

    // (a) — slug membership backstop (the DTO already allow-lists, but the
    // service is defence-in-depth: never trust the edge tuple without it).
    if (!isEntityType(source.type) || !isEntityType(target.type)) {
      throw new ForbiddenException('Unknown entity type on an edge endpoint');
    }

    // (b) — BOTH-ENDPOINTS OWNERSHIP CHECK (fail-closed). The caller's active
    // org must own the source AND the target. An unresolvable slug or a
    // missing/foreign-org entity rejects the edge — a source-only check would
    // leak the target's existence (BOPLA).
    await this.assertOrgOwnsEndpoint(source, orgId);
    await this.assertOrgOwnsEndpoint(target, orgId);

    // (c) — restore-on-recreate: an identical soft-deleted edge is revived.
    const softDeleted = await this.prisma.entityLink.findFirst({
      where: {
        sourceType: source.type,
        sourceId: source.id,
        targetType: target.type,
        targetId: target.id,
        linkType: dto.linkType,
        deletedAt: { not: null },
      },
    });
    const metadata = this.metadataInput(dto.metadata);
    if (softDeleted) {
      const restored = await this.prisma.entityLink.update({
        where: { id: softDeleted.id },
        data: { deletedAt: null, ownerId, ...metadata },
      });
      await this.recordActivity('create', ownerId, String(restored.id));
      return restored;
    }

    const created = await this.prisma.entityLink.create({
      data: {
        sourceType: source.type,
        sourceId: source.id,
        targetType: target.type,
        targetId: target.id,
        linkType: dto.linkType,
        ownerId,
        ...metadata,
      },
    });
    await this.recordActivity('create', ownerId, String(created.id));
    return created;
  }

  /** Soft-delete an owned edge + journal the mutation (AuditLog). */
  async delete(id: bigint, ownerId: bigint): Promise<void> {
    await this.findById(id, ownerId);
    await this.prisma.entityLink.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    await this.recordActivity('delete', ownerId, String(id));
  }

  /** Restore a soft-deleted owned edge + journal the mutation. */
  async restore(id: bigint, ownerId: bigint): Promise<EntityLink> {
    const entry = await this.prisma.entityLink.findFirst({
      where: { id, ownerId, deletedAt: { not: null } },
    });
    if (!entry) {
      throw new NotFoundException(`EntityLink ${id} not found`);
    }
    const restored = await this.prisma.entityLink.update({
      where: { id },
      data: { deletedAt: null },
    });
    await this.recordActivity('restore', ownerId, String(id));
    return restored;
  }

  async search(ownerId: bigint, query: string): Promise<EntityLink[]> {
    return this.prisma.entityLink.findMany({
      where: this.buildSearchWhere(ownerId, query),
      orderBy: { createdAt: 'desc' },
    });
  }

  async searchPaged(
    ownerId: bigint,
    query: string,
    page: number,
    size: number,
  ): Promise<{ content: EntityLink[]; totalElements: number }> {
    const where = this.buildSearchWhere(ownerId, query);
    const [content, totalElements] = await this.prisma.$transaction([
      this.prisma.entityLink.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: page * size,
        take: size,
      }),
      this.prisma.entityLink.count({ where }),
    ]);
    return { content, totalElements };
  }

  /**
   * Assert the caller's active org owns an endpoint, FAIL-CLOSED. An
   * unresolvable slug (no registered resolver), a missing entity, and an entity
   * owned by a DIFFERENT org all reject with 403 — never a silent allow, never
   * leaking which of the three it was. (AgDR-LOCAL-0038: org-ownership.)
   */
  private async assertOrgOwnsEndpoint(endpoint: Endpoint, orgId: bigint): Promise<void> {
    const resolution = await this.ownership.resolve(endpoint.type, endpoint.id);
    if (resolution.kind !== 'owner' || resolution.organizationId !== orgId) {
      throw new ForbiddenException('You do not have access to one or both edge endpoints');
    }
  }

  /**
   * Build the optional `metadata` write fragment. Spreading `{}` when absent
   * leaves the column untouched / null; spreading `{ metadata }` writes the
   * JSON payload — avoids a union-returning helper (sonarjs/function-return-type).
   */
  private metadataInput(metadata: Record<string, unknown> | undefined): {
    metadata?: Prisma.InputJsonValue;
  } {
    return metadata === undefined ? {} : { metadata: metadata as Prisma.InputJsonValue };
  }

  private buildSearchWhere(ownerId: bigint, query: string): Prisma.EntityLinkWhereInput {
    return {
      ownerId,
      deletedAt: null,
      OR: [
        { linkType: { contains: query, mode: 'insensitive' } },
        { sourceType: { contains: query, mode: 'insensitive' } },
        { targetType: { contains: query, mode: 'insensitive' } },
      ],
    };
  }
}
