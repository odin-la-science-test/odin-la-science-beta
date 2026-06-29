import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { NotebookEntryStatus, Prisma } from '@prisma/client';

import type { CurrentActorValue } from '../../auth/current-org.decorator';
import { PrismaService } from '../../prisma/prisma.service';
import { InventoryService } from '../inventory/inventory.service';
import { CreateBlockDto } from './dto/create-block.dto';
import { CreateBlockLinkDto } from './dto/create-block-link.dto';
import { CreateMaterialUsageDto } from './dto/create-material-usage.dto';
import { UpdateBlockDto } from './dto/update-block.dto';

// Blocks are read with their material usages for the canvas.
const blockInclude = {
  usages: { orderBy: { createdAt: 'asc' } },
} satisfies Prisma.NotebookBlockInclude;
export type NotebookBlockWithUsages = Prisma.NotebookBlockGetPayload<{
  include: typeof blockInclude;
}>;
export type NotebookLinkRow = Prisma.NotebookBlockLinkGetPayload<true>;

/**
 * Per-entry block canvas (user requirement: an open Stitch-AI-style canvas of
 * typed, linkable blocks). Split from NotebookService so the inventory SPI
 * dependency (MATERIAL block stock consumption) does not bloat that service's
 * constructor. Canvas mutations are gated to DRAFT entries (AgDR-LOCAL-0011).
 */
@Injectable()
export class NotebookCanvasService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly inventory: InventoryService,
  ) {}

  private async assertEntryEditable(entryId: bigint, organizationId: bigint): Promise<void> {
    const entry = await this.prisma.notebookEntry.findFirst({
      where: { id: entryId, organizationId, deletedAt: null },
    });
    if (!entry) {
      throw new NotFoundException(`Entry ${entryId} not found`);
    }
    if (entry.status !== NotebookEntryStatus.DRAFT) {
      throw new BadRequestException('Canvas is read-only once the entry leaves DRAFT');
    }
  }

  async getCanvas(
    entryId: bigint,
    organizationId: bigint,
  ): Promise<{ blocks: NotebookBlockWithUsages[]; links: NotebookLinkRow[] }> {
    const entry = await this.prisma.notebookEntry.findFirst({
      where: { id: entryId, organizationId, deletedAt: null },
    });
    if (!entry) {
      throw new NotFoundException(`Entry ${entryId} not found`);
    }
    const [blocks, links] = await this.prisma.$transaction([
      this.prisma.notebookBlock.findMany({
        where: { entryId },
        include: blockInclude,
        orderBy: { number: 'asc' },
      }),
      this.prisma.notebookBlockLink.findMany({ where: { entryId } }),
    ]);
    return { blocks, links };
  }

  async createBlock(
    entryId: bigint,
    dto: CreateBlockDto,
    actor: CurrentActorValue,
  ): Promise<NotebookBlockWithUsages> {
    await this.assertEntryEditable(entryId, actor.organizationId);
    return this.prisma.notebookBlock.create({
      data: {
        entryId,
        type: dto.type,
        number: dto.number ?? 0,
        label: dto.label ?? null,
        content: dto.content ?? null,
        x: dto.x ?? 0,
        y: dto.y ?? 0,
        width: dto.width ?? 320,
        height: dto.height ?? 200,
        organizationId: actor.organizationId,
        createdById: actor.userId,
      },
      include: blockInclude,
    });
  }

  async updateBlock(
    entryId: bigint,
    blockId: bigint,
    dto: UpdateBlockDto,
    organizationId: bigint,
  ): Promise<NotebookBlockWithUsages> {
    await this.assertEntryEditable(entryId, organizationId);
    await this.findBlock(entryId, blockId);
    return this.prisma.notebookBlock.update({
      where: { id: blockId },
      data: {
        type: dto.type,
        number: dto.number,
        label: dto.label,
        content: dto.content,
        x: dto.x,
        y: dto.y,
        width: dto.width,
        height: dto.height,
      },
      include: blockInclude,
    });
  }

  async deleteBlock(entryId: bigint, blockId: bigint, organizationId: bigint): Promise<void> {
    await this.assertEntryEditable(entryId, organizationId);
    await this.findBlock(entryId, blockId);
    await this.prisma.notebookBlock.delete({ where: { id: blockId } });
  }

  async createLink(
    entryId: bigint,
    dto: CreateBlockLinkDto,
    actor: CurrentActorValue,
  ): Promise<NotebookLinkRow> {
    await this.assertEntryEditable(entryId, actor.organizationId);
    const count = await this.prisma.notebookBlock.count({
      where: { id: { in: [BigInt(dto.sourceBlockId), BigInt(dto.targetBlockId)] }, entryId },
    });
    if (count !== 2) {
      throw new BadRequestException('Both blocks must belong to this entry');
    }
    return this.prisma.notebookBlockLink.create({
      data: {
        entryId,
        sourceBlockId: BigInt(dto.sourceBlockId),
        targetBlockId: BigInt(dto.targetBlockId),
        label: dto.label ?? null,
        organizationId: actor.organizationId,
        createdById: actor.userId,
      },
    });
  }

  async deleteLink(entryId: bigint, linkId: bigint, organizationId: bigint): Promise<void> {
    await this.assertEntryEditable(entryId, organizationId);
    const link = await this.prisma.notebookBlockLink.findFirst({ where: { id: linkId, entryId } });
    if (!link) {
      throw new NotFoundException(`Link ${linkId} not found`);
    }
    await this.prisma.notebookBlockLink.delete({ where: { id: linkId } });
  }

  /**
   * Record an inventory consumption in a MATERIAL block. Decrements the linked
   * item's stock via the InventoryService SPI (over-consumption guarded there),
   * then stores the usage row.
   */
  async addMaterialUsage(
    entryId: bigint,
    blockId: bigint,
    dto: CreateMaterialUsageDto,
    actor: CurrentActorValue,
  ): Promise<NotebookBlockWithUsages> {
    await this.assertEntryEditable(entryId, actor.organizationId);
    const block = await this.findBlock(entryId, blockId);
    if (block.type !== 'MATERIAL') {
      throw new BadRequestException('Material usage can only be added to a MATERIAL block');
    }
    const item = await this.inventory.consume(
      BigInt(dto.inventoryItemId),
      dto.quantity,
      actor.organizationId,
      actor.userId,
    );
    await this.prisma.notebookMaterialUsage.create({
      data: {
        blockId,
        inventoryItemId: item.id,
        itemName: item.name,
        quantity: dto.quantity,
        unit: dto.unit ?? item.unit ?? null,
        organizationId: actor.organizationId,
        createdById: actor.userId,
      },
    });
    return this.requireBlock(blockId);
  }

  /** Remove a material usage and restock the item (correction). */
  async deleteMaterialUsage(
    entryId: bigint,
    blockId: bigint,
    usageId: bigint,
    actor: CurrentActorValue,
  ): Promise<NotebookBlockWithUsages> {
    await this.assertEntryEditable(entryId, actor.organizationId);
    const usage = await this.prisma.notebookMaterialUsage.findFirst({
      where: { id: usageId, blockId },
    });
    if (!usage) {
      throw new NotFoundException(`Usage ${usageId} not found`);
    }
    await this.prisma.notebookMaterialUsage.delete({ where: { id: usageId } });
    await this.inventory.restock(
      usage.inventoryItemId,
      usage.quantity,
      actor.organizationId,
      actor.userId,
    );
    return this.requireBlock(blockId);
  }

  private async findBlock(
    entryId: bigint,
    blockId: bigint,
  ): Promise<Prisma.NotebookBlockGetPayload<true>> {
    const block = await this.prisma.notebookBlock.findFirst({ where: { id: blockId, entryId } });
    if (!block) {
      throw new NotFoundException(`Block ${blockId} not found`);
    }
    return block;
  }

  private async requireBlock(blockId: bigint): Promise<NotebookBlockWithUsages> {
    const block = await this.prisma.notebookBlock.findFirst({
      where: { id: blockId },
      include: blockInclude,
    });
    if (!block) {
      throw new NotFoundException(`Block ${blockId} not found`);
    }
    return block;
  }
}
