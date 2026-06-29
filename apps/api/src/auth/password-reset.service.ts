import { randomBytes } from 'node:crypto';

import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthProvider } from '@prisma/client';
import * as argon2 from 'argon2';

import { EmailQueueService } from '../email/email-queue.service';
import { PrismaService } from '../prisma/prisma.service';
import { ARGON2_OPTIONS } from './util/argon2-options';
import { hashAuthToken } from './util/hash-auth-token';
import { assertPasswordNotBreached } from './util/hibp';

@Injectable()
export class PasswordResetService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly emailQueue: EmailQueueService,
    private readonly config: ConfigService,
  ) {}

  async requestPasswordReset(email: string, ipAddress: string): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    // Anti-enumeration (AgDR-0188): always run the same hash + DB write path so
    // the response timing does not leak whether the account exists. A 32-byte
    // crypto-random token (256 bits, AgDR-0188 / AgDR-0186 shared primitive) is
    // generated and hashed unconditionally; the token row + email enqueue only
    // happen for an existing LOCAL account.
    const isResettable = user?.authProvider === AuthProvider.LOCAL;

    const rawToken = randomBytes(32).toString('hex');
    const tokenHash = hashAuthToken(rawToken);
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

    await this.prisma.passwordResetToken.deleteMany({
      where: { userId: user?.id ?? BigInt(-1), used: false },
    });

    if (!isResettable || !user) {
      return;
    }

    await this.prisma.passwordResetToken.create({
      data: {
        tokenHash,
        userId: user.id,
        expiresAt,
        requestedFromIp: ipAddress.slice(0, 50),
      },
    });

    const frontend = this.config.get<string>('FRONTEND_URL') ?? 'http://localhost:3000';
    const resetUrl = `${frontend}/reset-password?token=${rawToken}`;

    await this.emailQueue.enqueue({
      to: user.email,
      subject: 'Reinitialisation de votre mot de passe - Odin La Science',
      template: 'password-reset',
      context: { firstName: user.firstName, resetUrl },
    });
  }

  async resetPassword(rawToken: string, newPassword: string, _ipAddress: string): Promise<void> {
    if (!rawToken) {
      throw new BadRequestException('Token manquant');
    }
    const tokenHash = hashAuthToken(rawToken);
    const record = await this.prisma.passwordResetToken.findFirst({
      where: { tokenHash },
      include: { user: true },
    });
    if (!record || record.used || record.expiresAt < new Date()) {
      throw new BadRequestException('Token invalide ou expire');
    }

    await assertPasswordNotBreached(newPassword);
    const passwordHash = await argon2.hash(newPassword, ARGON2_OPTIONS);

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: record.userId },
        data: { password: passwordHash },
      }),
      this.prisma.passwordResetToken.update({
        where: { id: record.id },
        data: { used: true },
      }),
      // Revoke all sessions (logout from all devices) — soft-revoke per
      // AgDR-0186 so a later replay of any of these refresh tokens can be
      // flagged as compromise.
      this.prisma.userSession.updateMany({
        where: { userId: record.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);

    await this.emailQueue.enqueue({
      to: record.user.email,
      subject: 'Votre mot de passe a ete modifie',
      template: 'password-changed',
      context: { firstName: record.user.firstName },
    });
  }
}
