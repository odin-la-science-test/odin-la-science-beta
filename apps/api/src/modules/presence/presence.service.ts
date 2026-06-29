import { Injectable } from '@nestjs/common';
import type { UserPresence } from '@prisma/client';

import { PrismaService } from '../../prisma/prisma.service';

const PRESENCE_WINDOW_MS = 5 * 60 * 1000;

@Injectable()
export class PresenceService {
  constructor(private readonly prisma: PrismaService) {}

  async touch(userId: bigint): Promise<void> {
    await this.prisma.userPresence.upsert({
      where: { userId },
      update: { lastSeen: new Date() },
      create: { userId, lastSeen: new Date() },
    });
  }

  async getConnected(): Promise<UserPresence[]> {
    const since = new Date(Date.now() - PRESENCE_WINDOW_MS);
    return this.prisma.userPresence.findMany({
      where: { lastSeen: { gte: since } },
      orderBy: { lastSeen: 'desc' },
    });
  }
}
