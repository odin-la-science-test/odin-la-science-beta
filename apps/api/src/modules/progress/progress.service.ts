import { Injectable } from '@nestjs/common';
import type { UserProgress } from '@prisma/client';

import { PrismaService } from '../../prisma/prisma.service';
import type { UpdateProgressDto } from './dto/update-progress.dto';

@Injectable()
export class ProgressService {
  constructor(private readonly prisma: PrismaService) {}

  async get(userId: bigint): Promise<UserProgress> {
    const existing = await this.prisma.userProgress.findUnique({
      where: { userId },
    });
    if (existing) return existing;
    return this.prisma.userProgress.create({
      data: { userId },
    });
  }

  async update(dto: UpdateProgressDto, userId: bigint): Promise<UserProgress> {
    return this.prisma.userProgress.upsert({
      where: { userId },
      update: {
        streak: dto.streak,
        lastVisitDate: dto.lastVisitDate ? new Date(dto.lastVisitDate) : null,
        entitiesCreated: dto.entitiesCreated,
        identificationsRun: dto.identificationsRun,
        entitiesByModule: dto.entitiesByModule,
        modulesVisited: dto.modulesVisited,
        unlockedBadges: dto.unlockedBadges,
      },
      create: {
        userId,
        streak: dto.streak,
        lastVisitDate: dto.lastVisitDate ? new Date(dto.lastVisitDate) : null,
        entitiesCreated: dto.entitiesCreated,
        identificationsRun: dto.identificationsRun,
        entitiesByModule: dto.entitiesByModule,
        modulesVisited: dto.modulesVisited,
        unlockedBadges: dto.unlockedBadges,
      },
    });
  }
}
