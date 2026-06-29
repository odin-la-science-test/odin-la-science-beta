import { Injectable } from '@nestjs/common';
import type { HealthIndicatorResult } from '@nestjs/terminus';

import { PrismaService } from '../prisma/prisma.service';
import { singleFlightTtl } from './single-flight';

@Injectable()
export class PrismaHealthIndicator {
  // AgDR-0072 §6 — memoize the `SELECT 1` probe ~2s and single-flight concurrent
  // probes so fast LB intervals × replicas don't multiply DB pressure.
  private readonly probe = singleFlightTtl(() => this.prisma.$queryRaw`SELECT 1`, 2000);

  constructor(private readonly prisma: PrismaService) {}

  async isHealthy(key: string): Promise<HealthIndicatorResult> {
    await this.probe();
    return { [key]: { status: 'up' } };
  }
}
