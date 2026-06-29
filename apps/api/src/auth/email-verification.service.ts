import { randomBytes } from 'node:crypto';

import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { User } from '@prisma/client';

import { EmailQueueService } from '../email/email-queue.service';
import { PrismaService } from '../prisma/prisma.service';
import { hashAuthToken } from './util/hash-auth-token';

@Injectable()
export class EmailVerificationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly emailQueue: EmailQueueService,
    private readonly config: ConfigService,
  ) {}

  async sendVerificationEmail(user: User): Promise<void> {
    await this.prisma.emailVerificationToken.deleteMany({
      where: { userId: user.id, used: false },
    });

    // 32-byte crypto-random token (256 bits) per AgDR-0188 / AgDR-0186 shared
    // high-entropy token primitive; SHA-256 hashed at rest; 8 h TTL.
    const rawToken = randomBytes(32).toString('hex');
    const tokenHash = hashAuthToken(rawToken);
    const expiresAt = new Date(Date.now() + 8 * 60 * 60 * 1000);

    await this.prisma.emailVerificationToken.create({
      data: { tokenHash, userId: user.id, expiresAt },
    });

    const frontend = this.config.get<string>('FRONTEND_URL') ?? 'http://localhost:3000';
    const verifyUrl = `${frontend}/verify-email?token=${rawToken}`;

    await this.emailQueue.enqueue({
      to: user.email,
      subject: 'Verifiez votre email - Odin La Science',
      template: 'email-verification',
      context: { firstName: user.firstName, verifyUrl },
    });
  }

  async verifyEmail(rawToken: string): Promise<void> {
    if (!rawToken) {
      throw new BadRequestException('Token manquant');
    }
    const tokenHash = hashAuthToken(rawToken);
    const record = await this.prisma.emailVerificationToken.findFirst({
      where: { tokenHash },
      include: { user: true },
    });
    if (!record || record.used || record.expiresAt < new Date()) {
      throw new BadRequestException('Token invalide ou expire');
    }

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: record.userId },
        data: { emailVerified: true },
      }),
      this.prisma.emailVerificationToken.update({
        where: { id: record.id },
        data: { used: true },
      }),
    ]);

    await this.emailQueue.enqueue({
      to: record.user.email,
      subject: 'Bienvenue sur Odin La Science',
      template: 'welcome',
      context: { firstName: record.user.firstName },
    });
  }

  async resendVerification(email: string): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });
    // Anti-enumeration (AgDR-0188, OWASP): this endpoint is PUBLIC and called
    // by a not-yet-logged-in user, so we must not reveal whether the email
    // exists or is already verified. No-op silently for unknown / already
    // verified accounts; the controller returns a generic success either way.
    if (!user || user.emailVerified) {
      return;
    }
    await this.sendVerificationEmail(user);
  }
}
