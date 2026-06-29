import { Injectable } from '@nestjs/common';
import type { CanvasLayout } from '@prisma/client';

import { PrismaService } from '../../prisma/prisma.service';
import { UpsertCanvasLayoutDto } from './dto/query-entity-link.dto';

/**
 * AgDR-0232 §5 / AgDR-LOCAL-0037 §3 — per-user spatial VIEW STATE for the
 * graph/canvas view.
 *
 * A `CanvasLayout` row records where *this user* placed *this node* on *this
 * canvas* — never record content, so it does NOT touch ELN signed-immutability
 * (a node's coordinates are not part of the record, like a window position).
 * Therefore it is **userId-scoped only** — no both-endpoints ownership check is
 * needed (it is the caller's own disposable view state). Two users may lay the
 * same graph out differently; deleting a layout row loses no relation.
 */
@Injectable()
export class CanvasLayoutService {
  constructor(private readonly prisma: PrismaService) {}

  /** All the caller's node positions for one canvas. */
  async findByCanvas(userId: bigint, canvasKey: string): Promise<CanvasLayout[]> {
    return this.prisma.canvasLayout.findMany({
      where: { userId, canvasKey },
      orderBy: { updatedAt: 'desc' },
    });
  }

  /**
   * Upsert one node position, keyed by the unique
   * `(userId, canvasKey, entityType, entityId)`. Idempotent — re-placing a node
   * overwrites its coordinates.
   */
  async upsert(dto: UpsertCanvasLayoutDto, userId: bigint): Promise<CanvasLayout> {
    const key = {
      userId,
      canvasKey: dto.canvasKey,
      entityType: dto.entityType,
      entityId: BigInt(dto.entityId),
    };
    return this.prisma.canvasLayout.upsert({
      where: { userId_canvasKey_entityType_entityId: key },
      create: {
        ...key,
        x: dto.x,
        y: dto.y,
        width: dto.width ?? null,
        height: dto.height ?? null,
      },
      update: {
        x: dto.x,
        y: dto.y,
        width: dto.width ?? null,
        height: dto.height ?? null,
      },
    });
  }
}
