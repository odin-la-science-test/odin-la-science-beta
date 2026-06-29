import { Injectable } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';

import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class TokenCleanupScheduler {
  constructor(
    @InjectPinoLogger(TokenCleanupScheduler.name)
    private readonly logger: PinoLogger,
    private readonly prisma: PrismaService,
  ) {}

  // AgDR-0071 §"`@nestjs/schedule` allowed ONLY with explicit per-job justification":
  // this job is idempotent + N-fold-safe — `deleteMany` of already-expired/used
  // tokens is harmless if it fires twice (e.g. on N replicas). Trip-wire to a BullMQ
  // JobScheduler with leader election if OLS ever runs multiple backend replicas.
  @Cron('0 */6 * * *')
  async handleExpiredTokens(): Promise<void> {
    const now = new Date();

    const emailResult = await this.prisma.emailVerificationToken.deleteMany({
      where: {
        OR: [{ expiresAt: { lt: now } }, { used: true }],
      },
    });
    this.logger.info(`Deleted ${emailResult.count} expired/used email verification tokens`);

    const resetResult = await this.prisma.passwordResetToken.deleteMany({
      where: {
        OR: [{ expiresAt: { lt: now } }, { used: true }],
      },
    });
    this.logger.info(`Deleted ${resetResult.count} expired/used password reset tokens`);
  }
}
