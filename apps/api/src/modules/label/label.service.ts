import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Label } from '@prisma/client';

import { PrismaService } from '../../prisma/prisma.service';
import { ALL_MODULE_KEYS } from '../module-access/module-catalogue';
import { CreateLabelDto } from './dto/create-label.dto';

// Label columns are VarChar(100); category is free vocabulary but length-bounded
// so an oversize value surfaces as a 400 instead of a Prisma P2000 → 500.
const CATEGORY_MAX_LENGTH = 100;

@Injectable()
export class LabelService {
  constructor(private readonly prisma: PrismaService) {}

  // AgDR-0204 / OWASP ASVS 5.1.3 — positive validation of the (module, category)
  // path namespace: `module` must be a server-authoritative module key, and
  // `category` must fit the VarChar(100) column.
  private assertModuleAndCategory(module: string, category: string): void {
    if (!ALL_MODULE_KEYS.has(module)) {
      throw new BadRequestException(`Unknown module: ${module}`);
    }
    if (category.length === 0 || category.length > CATEGORY_MAX_LENGTH) {
      throw new BadRequestException(`Category must be 1-${CATEGORY_MAX_LENGTH} characters`);
    }
  }

  async getLabels(module: string, category: string, userId: bigint): Promise<Label[]> {
    this.assertModuleAndCategory(module, category);
    return this.prisma.label.findMany({
      where: {
        module,
        category,
        OR: [{ isSystem: true }, { ownerId: userId }],
      },
      orderBy: [{ isSystem: 'desc' }, { sortOrder: 'asc' }, { value: 'asc' }],
    });
  }

  async createLabel(
    module: string,
    category: string,
    userId: bigint,
    dto: CreateLabelDto,
  ): Promise<Label> {
    this.assertModuleAndCategory(module, category);
    // AgDR-0204 (#228): reject a value that already exists in this namespace —
    // either as seeded system vocabulary or as one of the user's own labels — so
    // the LabelSelect dropdown can't be polluted with duplicates. The DB
    // @@unique([module, category, ownerId, value]) is the race backstop.
    const existing = await this.prisma.label.findFirst({
      where: {
        module,
        category,
        value: dto.value,
        OR: [{ isSystem: true }, { ownerId: userId }],
      },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictException(`Label "${dto.value}" already exists in this category`);
    }
    return this.prisma.label.create({
      data: {
        module,
        category,
        value: dto.value,
        color: dto.color ?? null,
        isSystem: false,
        ownerId: userId,
        sortOrder: 0,
      },
    });
  }

  async deleteLabel(id: bigint, userId: bigint): Promise<void> {
    const label = await this.prisma.label.findUnique({ where: { id } });
    if (!label) throw new NotFoundException(`Label ${id} not found`);
    if (label.isSystem) throw new ForbiddenException('System labels cannot be deleted');
    if (label.ownerId !== userId) throw new ForbiddenException('Access denied');
    await this.prisma.label.delete({ where: { id } });
  }
}
