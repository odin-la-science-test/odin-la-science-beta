import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { PhyloTree, Prisma } from '@prisma/client';

import { AuditService } from '../../common/audit/audit.service';
import { resolveOptionalBigInt } from '../../common/coerce-optional';
import {
  BaseCollectionService,
  type CollectionDelegate,
} from '../../common/collection/base-collection.service';
import { PrismaService } from '../../prisma/prisma.service';
import { CreatePhyloNodeDto } from './dto/create-phylo-node.dto';
import { CreatePhyloTreeDto } from './dto/create-phylo-tree.dto';
import { UpdatePhyloNodeDto } from './dto/update-phylo-node.dto';
import { UpdatePhyloTreeDto } from './dto/update-phylo-tree.dto';

// Tree reads carry the node count; node reads carry the direct-children count,
// so the DTOs can report `nodeCount` / `childCount`.
const treeInclude = {
  _count: { select: { nodes: true } },
} satisfies Prisma.PhyloTreeInclude;

const nodeInclude = {
  _count: { select: { children: true } },
} satisfies Prisma.PhyloNodeInclude;

export type PhyloTreeWithCount = Prisma.PhyloTreeGetPayload<{
  include: typeof treeInclude;
}>;

export type PhyloNodeWithCount = Prisma.PhyloNodeGetPayload<{
  include: typeof nodeInclude;
}>;

@Injectable()
export class PhylogenyService extends BaseCollectionService {
  protected readonly entityType = 'phylogeny';
  protected get delegate(): CollectionDelegate {
    return this.prisma.phyloTree;
  }

  constructor(
    private readonly prisma: PrismaService,
    audit: AuditService,
  ) {
    super(audit);
  }

  // ──────────────── PhyloTree ────────────────

  async findAllTrees(organizationId: bigint): Promise<PhyloTreeWithCount[]> {
    return this.prisma.phyloTree.findMany({
      where: { organizationId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
      include: treeInclude,
    });
  }

  async findTreesPaged(
    organizationId: bigint,
    page: number,
    size: number,
  ): Promise<{ content: PhyloTreeWithCount[]; totalElements: number }> {
    const where: Prisma.PhyloTreeWhereInput = { organizationId, deletedAt: null };
    const [content, totalElements] = await this.prisma.$transaction([
      this.prisma.phyloTree.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: page * size,
        take: size,
        include: treeInclude,
      }),
      this.prisma.phyloTree.count({ where }),
    ]);
    return { content, totalElements };
  }

  async findTreeById(id: bigint, organizationId: bigint): Promise<PhyloTreeWithCount> {
    const tree = await this.prisma.phyloTree.findFirst({
      where: { id, organizationId, deletedAt: null },
      include: treeInclude,
    });
    if (!tree) {
      throw new NotFoundException(`Phylogenetic tree ${id} not found`);
    }
    return tree;
  }

  async searchTrees(organizationId: bigint, query: string): Promise<PhyloTreeWithCount[]> {
    return this.prisma.phyloTree.findMany({
      where: {
        organizationId,
        deletedAt: null,
        OR: [
          { name: { contains: query, mode: 'insensitive' } },
          { description: { contains: query, mode: 'insensitive' } },
        ],
      },
      orderBy: { createdAt: 'desc' },
      include: treeInclude,
    });
  }

  async searchTreesPaged(
    organizationId: bigint,
    query: string,
    page: number,
    size: number,
  ): Promise<{ content: PhyloTreeWithCount[]; totalElements: number }> {
    const where: Prisma.PhyloTreeWhereInput = {
      organizationId,
      deletedAt: null,
      OR: [
        { name: { contains: query, mode: 'insensitive' } },
        { description: { contains: query, mode: 'insensitive' } },
      ],
    };
    const [content, totalElements] = await this.prisma.$transaction([
      this.prisma.phyloTree.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: page * size,
        take: size,
        include: treeInclude,
      }),
      this.prisma.phyloTree.count({ where }),
    ]);
    return { content, totalElements };
  }

  async createTree(
    dto: CreatePhyloTreeDto,
    organizationId: bigint,
    userId: bigint,
  ): Promise<PhyloTreeWithCount> {
    const tree = await this.prisma.phyloTree.create({
      data: {
        name: dto.name,
        method: dto.method,
        drawingMode: dto.drawingMode ?? 'CONVENTIONAL',
        description: dto.description ?? null,
        organizationId,
        createdById: userId,
      },
      include: treeInclude,
    });
    await this.recordActivity('create', userId, String(tree.id), undefined, organizationId);
    return tree;
  }

  async updateTree(
    id: bigint,
    dto: UpdatePhyloTreeDto,
    organizationId: bigint,
    userId: bigint,
  ): Promise<PhyloTreeWithCount> {
    await this.findTreeById(id, organizationId);
    const updated = await this.prisma.phyloTree.update({
      where: { id },
      data: {
        name: dto.name,
        method: dto.method,
        drawingMode: dto.drawingMode,
        description: dto.description,
      },
      include: treeInclude,
    });
    await this.recordActivity('update', userId, String(id), undefined, organizationId);
    return updated;
  }

  async deleteTree(id: bigint, organizationId: bigint, userId: bigint): Promise<void> {
    await this.findTreeById(id, organizationId);
    await this.prisma.phyloTree.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    await this.recordActivity('delete', userId, String(id), undefined, organizationId);
  }

  async restoreTree(
    id: bigint,
    organizationId: bigint,
    userId: bigint,
  ): Promise<PhyloTreeWithCount> {
    const tree = await this.prisma.phyloTree.findFirst({
      where: { id, organizationId, deletedAt: { not: null } },
    });
    if (!tree) {
      throw new NotFoundException(`Deleted phylogenetic tree ${id} not found`);
    }
    const restored = await this.prisma.phyloTree.update({
      where: { id },
      data: { deletedAt: null },
      include: treeInclude,
    });
    await this.recordActivity('restore', userId, String(id), undefined, organizationId);
    return restored;
  }

  // ──────────────── PhyloNode ────────────────

  async verifyTreeOwnership(treeId: bigint, organizationId: bigint): Promise<PhyloTree> {
    const tree = await this.prisma.phyloTree.findFirst({
      where: { id: treeId, organizationId, deletedAt: null },
    });
    if (!tree) {
      throw new ForbiddenException(`Access to tree ${treeId} denied`);
    }
    return tree;
  }

  async findAllNodes(treeId: bigint, organizationId: bigint): Promise<PhyloNodeWithCount[]> {
    await this.verifyTreeOwnership(treeId, organizationId);
    return this.prisma.phyloNode.findMany({
      where: { treeId },
      orderBy: { createdAt: 'asc' },
      include: nodeInclude,
    });
  }

  async searchNodes(
    treeId: bigint,
    organizationId: bigint,
    query: string,
  ): Promise<PhyloNodeWithCount[]> {
    await this.verifyTreeOwnership(treeId, organizationId);
    return this.prisma.phyloNode.findMany({
      where: {
        treeId,
        label: { contains: query, mode: 'insensitive' },
      },
      orderBy: { createdAt: 'asc' },
      include: nodeInclude,
    });
  }

  async findNodeById(
    treeId: bigint,
    nodeId: bigint,
    organizationId: bigint,
  ): Promise<PhyloNodeWithCount> {
    await this.verifyTreeOwnership(treeId, organizationId);
    const node = await this.prisma.phyloNode.findFirst({
      where: { id: nodeId, treeId },
      include: nodeInclude,
    });
    if (!node) {
      throw new NotFoundException(`Node ${nodeId} not found in tree ${treeId}`);
    }
    return node;
  }

  /**
   * Guards the parent edge of a node (#637): a non-null parent must resolve to an
   * existing node IN THE SAME TREE, a node may not be its own parent, and — when
   * reparenting an existing node — the new parent must not be a descendant, which
   * would close a cycle the renderer's DFS cannot survive. A null parent (a root)
   * is always valid. Throws BadRequest on any violation.
   */
  private async assertValidParent(
    treeId: bigint,
    parentNodeId: bigint | null,
    nodeId: bigint | null,
  ): Promise<void> {
    if (parentNodeId === null) return;
    if (nodeId !== null && parentNodeId === nodeId) {
      throw new BadRequestException('A node cannot be its own parent');
    }
    const parent = await this.prisma.phyloNode.findFirst({
      where: { id: parentNodeId, treeId },
      select: { id: true },
    });
    if (!parent) {
      throw new BadRequestException(
        `Parent node ${parentNodeId} does not belong to tree ${treeId}`,
      );
    }
    // Cycle guard — only when reparenting an existing node. Walk the ancestors of
    // the proposed parent; reaching nodeId means the new edge would close a loop.
    if (nodeId !== null) {
      const treeNodes = await this.prisma.phyloNode.findMany({
        where: { treeId },
        select: { id: true, parentNodeId: true },
      });
      const parentOf = new Map(treeNodes.map((n) => [n.id, n.parentNodeId]));
      const seen = new Set<bigint>();
      let cursor: bigint | null = parentNodeId;
      while (cursor !== null) {
        if (cursor === nodeId) {
          throw new BadRequestException('Reparenting would create a cycle in the tree');
        }
        if (seen.has(cursor)) break;
        seen.add(cursor);
        cursor = parentOf.get(cursor) ?? null;
      }
    }
  }

  async createNode(
    treeId: bigint,
    dto: CreatePhyloNodeDto,
    organizationId: bigint,
    userId: bigint,
  ): Promise<PhyloNodeWithCount> {
    await this.verifyTreeOwnership(treeId, organizationId);
    const parentNodeId = dto.parentNodeId ? BigInt(dto.parentNodeId) : null;
    await this.assertValidParent(treeId, parentNodeId, null);
    const node = await this.prisma.phyloNode.create({
      data: {
        treeId,
        label: dto.label ?? null,
        parentNodeId,
        branchLength: dto.branchLength ?? null,
        linkedSpeciesModule: dto.linkedSpeciesModule ?? null,
        linkedSpeciesId: dto.linkedSpeciesId ? BigInt(dto.linkedSpeciesId) : null,
        organizationId,
        createdById: userId,
      },
      include: nodeInclude,
    });
    await this.recordActivity('node.create', userId, String(node.id), undefined, organizationId);
    return node;
  }

  async updateNode(
    treeId: bigint,
    nodeId: bigint,
    dto: UpdatePhyloNodeDto,
    organizationId: bigint,
    userId: bigint,
  ): Promise<PhyloNodeWithCount> {
    await this.findNodeById(treeId, nodeId, organizationId);

    const parentNodeId = resolveOptionalBigInt(dto.parentNodeId);
    if (parentNodeId !== undefined) {
      await this.assertValidParent(treeId, parentNodeId, nodeId);
    }

    const updated = await this.prisma.phyloNode.update({
      where: { id: nodeId },
      data: {
        label: dto.label,
        parentNodeId,
        branchLength: dto.branchLength,
        linkedSpeciesModule: dto.linkedSpeciesModule,
        linkedSpeciesId: resolveOptionalBigInt(dto.linkedSpeciesId),
      },
      include: nodeInclude,
    });
    await this.recordActivity('node.update', userId, String(nodeId), undefined, organizationId);
    return updated;
  }

  async deleteNode(
    treeId: bigint,
    nodeId: bigint,
    organizationId: bigint,
    userId: bigint,
  ): Promise<void> {
    await this.findNodeById(treeId, nodeId, organizationId);
    await this.prisma.phyloNode.delete({ where: { id: nodeId } });
    await this.recordActivity('node.delete', userId, String(nodeId), undefined, organizationId);
  }
}
