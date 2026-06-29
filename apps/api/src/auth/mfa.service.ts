import { randomBytes } from 'node:crypto';

import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { User } from '@prisma/client';
import * as argon2 from 'argon2';
import { generateSecret, generateURI, verifySync } from 'otplib';
import * as QRCode from 'qrcode';

import { CacheService } from '../common/cache/cache.service';
import { PrismaService } from '../prisma/prisma.service';
import { ARGON2_OPTIONS } from './util/argon2-options';
import { decryptTotpSecret, encryptTotpSecret } from './util/totp-crypto';

const ISSUER = 'Odin La Science';
// AgDR-0185 mandates 10 single-use recovery codes, 8 random bytes each.
const RECOVERY_CODE_COUNT = 10;
const RECOVERY_CODE_BYTES = 8;

@Injectable()
export class MfaService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly cache: CacheService,
  ) {}

  private get encryptionKey(): string {
    const key = this.config.get<string>('TOTP_ENCRYPTION_KEY');
    if (!key) throw new InternalServerErrorException('TOTP_ENCRYPTION_KEY not configured');
    return key;
  }

  async setupMfa(
    userId: bigint,
  ): Promise<{ secret: string; qrCodeUrl: string; otpauthUrl: string }> {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { email: true, mfaEnabled: true },
    });

    if (user.mfaEnabled) {
      throw new BadRequestException('MFA est deja active sur ce compte');
    }

    const secret = generateSecret();
    const encrypted = encryptTotpSecret(secret, this.encryptionKey);

    await this.prisma.user.update({
      where: { id: userId },
      data: { mfaSecret: encrypted },
    });

    const otpauthUrl = generateURI({
      issuer: ISSUER,
      label: user.email,
      secret,
    });
    const qrCodeUrl = await QRCode.toDataURL(otpauthUrl);

    return { secret, qrCodeUrl, otpauthUrl };
  }

  async verifyAndEnable(userId: bigint, token: string): Promise<{ recoveryCodes: string[] }> {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { mfaSecret: true, mfaEnabled: true },
    });

    if (user.mfaEnabled) {
      throw new BadRequestException('MFA est deja active');
    }
    if (!user.mfaSecret) {
      throw new BadRequestException('Appelez /auth/mfa/setup en premier');
    }

    const secret = decryptTotpSecret(user.mfaSecret, this.encryptionKey);
    const { valid } = verifySync({ token, secret });
    if (!valid) {
      throw new BadRequestException('Code TOTP invalide');
    }

    const { plainCodes, hashedCodes } = await this.buildRecoveryCodes();

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: userId },
        data: { mfaEnabled: true },
      }),
      this.prisma.mfaRecoveryCode.deleteMany({ where: { userId } }),
      this.prisma.mfaRecoveryCode.createMany({
        data: hashedCodes.map((codeHash) => ({ userId, codeHash })),
      }),
    ]);

    return { recoveryCodes: plainCodes };
  }

  async regenerateCodes(userId: bigint, token: string): Promise<{ recoveryCodes: string[] }> {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { mfaEnabled: true, mfaSecret: true },
    });

    if (!user.mfaEnabled || !user.mfaSecret) {
      throw new BadRequestException('MFA nest pas active');
    }

    const secret = decryptTotpSecret(user.mfaSecret, this.encryptionKey);
    const { valid } = verifySync({ token, secret });
    if (!valid) {
      throw new UnauthorizedException('Invalid TOTP code');
    }

    const { plainCodes, hashedCodes } = await this.buildRecoveryCodes();

    await this.prisma.$transaction([
      this.prisma.mfaRecoveryCode.deleteMany({ where: { userId } }),
      this.prisma.mfaRecoveryCode.createMany({
        data: hashedCodes.map((codeHash) => ({ userId, codeHash })),
      }),
    ]);

    return { recoveryCodes: plainCodes };
  }

  async getRemainingCodesCount(userId: bigint): Promise<{ remaining: number }> {
    const remaining = await this.prisma.mfaRecoveryCode.count({
      where: { userId, usedAt: null },
    });
    return { remaining };
  }

  async useRecoveryCode(userId: bigint, code: string): Promise<boolean> {
    const unusedCodes = await this.prisma.mfaRecoveryCode.findMany({
      where: { userId, usedAt: null },
    });

    for (const record of unusedCodes) {
      const match = await argon2.verify(record.codeHash, code);
      if (match) {
        await this.prisma.mfaRecoveryCode.update({
          where: { id: record.id },
          data: { usedAt: new Date() },
        });
        return true;
      }
    }
    return false;
  }

  private async buildRecoveryCodes(): Promise<{
    plainCodes: string[];
    hashedCodes: string[];
  }> {
    const plainCodes = Array.from({ length: RECOVERY_CODE_COUNT }, () =>
      randomBytes(RECOVERY_CODE_BYTES).toString('hex'),
    );
    // Sequential — Argon2id parallel hashing allocates 19 MiB per concurrent
    // call (ranisalt/node-argon2 wiki). 10 in parallel = 190 MiB transient
    // spike; sequential adds ~1.5 s on enrolment (not a hot path).
    const hashedCodes: string[] = [];
    for (const c of plainCodes) {
      hashedCodes.push(await argon2.hash(c, ARGON2_OPTIONS));
    }
    return { plainCodes, hashedCodes };
  }

  async disable(userId: bigint, currentPassword: string, token: string): Promise<void> {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { password: true, mfaEnabled: true, mfaSecret: true },
    });

    if (!user.mfaEnabled) {
      throw new BadRequestException('MFA nest pas active');
    }
    if (!user.password) {
      throw new BadRequestException('Compte OAuth — utiliser autre methode');
    }

    const passwordOk = await argon2.verify(user.password, currentPassword);
    if (!passwordOk) {
      throw new UnauthorizedException('Incorrect password');
    }

    const secret = decryptTotpSecret(user.mfaSecret!, this.encryptionKey);
    const { valid: totpOk } = verifySync({ token, secret });
    if (!totpOk) {
      throw new BadRequestException('Code TOTP invalide');
    }

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: userId },
        data: { mfaEnabled: false, mfaSecret: null },
      }),
      this.prisma.mfaRecoveryCode.deleteMany({ where: { userId } }),
    ]);
  }

  async verifyTotpWithReplayProtection(
    userId: bigint,
    user: Pick<User, 'mfaSecret'>,
    token: string,
  ): Promise<boolean> {
    if (!user.mfaSecret) return false;
    try {
      const secret = decryptTotpSecret(user.mfaSecret, this.encryptionKey);
      const { valid } = verifySync({ token, secret });
      if (!valid) return false;
      // Anti-replay protection: verify the token has not already been used (#100)
      const cacheKey = `totp:used:${userId}:${token}`;
      const alreadyUsed = await this.cache.get<boolean>(cacheKey);
      if (alreadyUsed) return false;
      // Mark as used for 90s (2 TOTP windows of 30s + margin)
      await this.cache.set(cacheKey, true, 90_000);
      return true;
    } catch {
      return false;
    }
  }

  verifyTotp(user: Pick<User, 'mfaSecret'>, token: string): boolean {
    if (!user.mfaSecret) return false;
    try {
      const secret = decryptTotpSecret(user.mfaSecret, this.encryptionKey);
      return verifySync({ token, secret }).valid;
    } catch {
      return false;
    }
  }
}
