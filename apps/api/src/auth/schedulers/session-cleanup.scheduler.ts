import { Injectable } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';

import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class SessionCleanupScheduler {
  constructor(
    @InjectPinoLogger(SessionCleanupScheduler.name)
    private readonly logger: PinoLogger,
    private readonly prisma: PrismaService,
  ) {}

  // AgDR-0186 §Consequences — 30-day audit retention so an investigation
  // can correlate a refresh-replay incident with the original session row
  // before it is purged.
  private static readonly RETENTION_DAYS = 30;

  // AgDR-0071 §"`@nestjs/schedule` allowed ONLY with explicit per-job justification":
  // this job is idempotent + N-fold-safe — `deleteMany` of already-expired/revoked
  // rows is harmless if it fires twice (e.g. on N replicas). Trip-wire to a BullMQ
  // JobScheduler with leader election if OLS ever runs multiple backend replicas.
  @Cron('0 0 * * *')
  async handleExpiredSessions(): Promise<void> {
    const cutoff = new Date(
      Date.now() - SessionCleanupScheduler.RETENTION_DAYS * 24 * 60 * 60 * 1000,
    );
    const { count } = await this.prisma.userSession.deleteMany({
      where: {
        OR: [{ expiresAt: { lt: cutoff } }, { revokedAt: { lt: cutoff } }],
      },
    });
    this.logger.info(
      `Purged ${count} expired/revoked user sessions older than ${SessionCleanupScheduler.RETENTION_DAYS}d`,
    );
  }
}
