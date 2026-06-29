import { randomBytes, randomUUID } from 'node:crypto';

import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { User } from '@prisma/client';
import * as argon2 from 'argon2';
import type { Request } from 'express';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';

import { PrismaService } from '../prisma/prisma.service';
import { accessTtlSeconds, refreshTtlSeconds } from './auth-cookies';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { SessionDto } from './dto/session.dto';
import { EmailVerificationService } from './email-verification.service';
import { SessionLimitExceededException } from './exceptions/session-limit-exceeded.exception';
import { MfaService } from './mfa.service';
import { ARGON2_OPTIONS } from './util/argon2-options';
import { extractFingerprintFromRequest } from './util/device-fingerprint';
import { hashAuthToken } from './util/hash-auth-token';
import { assertPasswordNotBreached } from './util/hibp';

export interface TokenBundle {
  accessToken: string;
  refreshToken: string;
  sessionId: string;
}

export const MAX_SESSIONS_PER_USER = 5;

@Injectable()
export class AuthService {
  constructor(
    @InjectPinoLogger(AuthService.name)
    private readonly logger: PinoLogger,
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly emailVerification: EmailVerificationService,
    private readonly mfa: MfaService,
  ) {}

  async register(dto: RegisterDto, deviceInfo: string, ipAddress: string, request?: Request) {
    const email = dto.email.toLowerCase();
    if (email.startsWith('guest_')) {
      throw new BadRequestException('Email invalide');
    }
    const existing = await this.prisma.user.findUnique({
      where: { email },
    });
    if (existing) {
      throw new ConflictException('An account already exists with this email');
    }
    await assertPasswordNotBreached(dto.password);
    const hash = await argon2.hash(dto.password, ARGON2_OPTIONS);
    const user = await this.prisma.user.create({
      data: {
        email,
        password: hash,
        firstName: dto.firstName,
        lastName: dto.lastName,
      },
    });
    // AgDR-LOCAL-0038 / LOCAL-0006 trip-wire (h): every user gets a personal lab
    // (single-member org) at signup so the lab/compliance records they create always
    // have an OWNING organisation. The user is its OWNER. (OAuth/CAS sign-up paths
    // need the same — see ensurePersonalOrg follow-up.)
    await this.prisma.organization.create({
      data: {
        name: `${dto.firstName} ${dto.lastName}`.trim() || email,
        createdById: user.id,
        memberships: {
          create: { userId: user.id, role: 'OWNER', status: 'ACTIVE' },
        },
      },
    });
    // Send verification email (fire-and-forget: must not break registration)
    try {
      await this.emailVerification.sendVerificationEmail(user);
    } catch {
      // Logged inside EmailService; ignore here
    }
    const fingerprint = request ? extractFingerprintFromRequest(request) : undefined;
    const tokens = await this.issueTokens(user, deviceInfo, ipAddress, fingerprint);
    return { user, ...tokens };
  }

  async login(dto: LoginDto, deviceInfo: string, ipAddress: string, request?: Request) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
      select: {
        id: true,
        email: true,
        password: true,
        firstName: true,
        lastName: true,
        role: true,
        avatarId: true,
        authProvider: true,
        externalId: true,
        emailVerified: true,
        mustChangePassword: true,
        mfaEnabled: true,
        mfaSecret: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    if (!user?.password) {
      throw new UnauthorizedException('Invalid credentials');
    }
    const ok = await argon2.verify(user.password, dto.password);
    if (!ok) {
      throw new UnauthorizedException('Invalid credentials');
    }
    // AgDR-0183 trip-wire — transparent rehash if OWASP parameters drifted.
    if (argon2.needsRehash(user.password, ARGON2_OPTIONS)) {
      const fresh = await argon2.hash(dto.password, ARGON2_OPTIONS);
      await this.prisma.user.update({
        where: { id: user.id },
        data: { password: fresh },
      });
    }
    if (!user.emailVerified) {
      throw new UnauthorizedException({ emailNotVerified: true });
    }

    await this.assertMfaValid(user, dto.mfaCode, dto.recoveryCode);

    // Session-limit enforcement + token issuance is the same sequence the OAuth
    // flows use — delegate to the shared createSessionForUser() (AgDR-0186).
    const tokens = await this.createSessionForUser(user, deviceInfo, ipAddress, request);
    return { user, ...tokens };
  }

  // Extracted to reduce login()'s cognitive complexity — SonarQube S3776 (issue #72)
  private async assertMfaValid(
    user: { id: bigint; mfaEnabled: boolean; mfaSecret: string | null },
    mfaCode?: string,
    recoveryCode?: string,
  ): Promise<void> {
    if (!user.mfaEnabled) return;
    if (!mfaCode && !recoveryCode) {
      throw new UnauthorizedException({
        mfaRequired: true,
        message: 'MFA code required',
        code: 'auth.mfa_required',
      });
    }
    if (mfaCode) {
      const totpOk = await this.mfa.verifyTotpWithReplayProtection(user.id, user, mfaCode);
      if (!totpOk) {
        throw new UnauthorizedException({
          message: 'Invalid MFA code',
          code: 'auth.mfa_invalid',
        });
      }
    } else if (recoveryCode) {
      const used = await this.mfa.useRecoveryCode(user.id, recoveryCode);
      if (!used) {
        throw new UnauthorizedException({
          message: 'Invalid or already used recovery code',
          code: 'auth.mfa_invalid',
        });
      }
    }
  }

  async createGuestToken(): Promise<{
    accessToken: string;
    guestId: string;
    expiresIn: number;
  }> {
    const guestId = `guest_${randomUUID()}`;
    const accessTtl = accessTtlSeconds(this.config);
    const accessToken = await this.jwt.signAsync(
      {
        sub: guestId,
        email: '',
        role: 'GUEST',
        isGuest: true,
      },
      { expiresIn: accessTtl },
    );
    return { accessToken, guestId, expiresIn: accessTtl };
  }

  async refresh(refreshToken: string, deviceInfo: string, ipAddress: string, request?: Request) {
    if (!refreshToken) {
      throw new UnauthorizedException('Missing refresh token');
    }
    const hash = hashAuthToken(refreshToken);
    // AgDR-0186 — replay detection requires looking at revoked rows too.
    const session = await this.prisma.userSession.findFirst({
      where: { refreshTokenHash: hash },
      include: { user: true },
    });
    if (!session) {
      throw new UnauthorizedException({
        message: 'Invalid or expired session',
        code: 'auth.session_expired',
      });
    }
    if (session.revokedAt) {
      // Replay against a revoked row = compromise heuristic (OAuth 2.1 BCP §6.1).
      this.logger.error(
        `Refresh-token replay detected for user ${session.userId} ` +
          `on session ${session.id} (revoked at ${session.revokedAt.toISOString()}); ` +
          `revoking every active session`,
      );
      await this.prisma.userSession.updateMany({
        where: { userId: session.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      throw new UnauthorizedException({
        message: 'Invalid or expired session',
        code: 'auth.session_expired',
      });
    }
    if (session.expiresAt < new Date()) {
      throw new UnauthorizedException({
        message: 'Invalid or expired session',
        code: 'auth.session_expired',
      });
    }

    // AgDR-0186 idle timeout (NIST SP 800-63B AAL2): force re-login if the session
    // has been idle longer than 30 min. lastActiveAt is stamped by JwtStrategy on
    // every authenticated request; refresh() never stamps it, so refreshing tokens
    // alone cannot keep an idle session alive past the idle window.
    const SESSION_IDLE_TIMEOUT_MS = 30 * 60 * 1000;
    if (Date.now() - session.lastActiveAt.getTime() > SESSION_IDLE_TIMEOUT_MS) {
      await this.prisma.userSession.update({
        where: { id: session.id },
        data: { revokedAt: new Date() },
      });
      throw new UnauthorizedException({
        message: 'Session idle timeout',
        code: 'auth.session_expired',
      });
    }

    // AgDR-0186 — device fingerprint is captured for the "your devices" UI
    // and for optional MFA step-up, but is NOT a security gate. OWASP Session
    // Management Cheat Sheet ("Binding the Session ID to Other User Properties")
    // documents that UA + IP cannot be trusted to defend against session
    // attacks (NAT, corporate proxy, UA spoofing) and OWASP Credential
    // Stuffing Prevention explicitly says "it is not practical to simply
    // block attempts that do not match". Replay detection above is the real
    // mechanism; DPoP (RFC 9449) is the trip-wire if cryptographic
    // proof-of-possession is later required.
    const currentFingerprint = request ? extractFingerprintFromRequest(request) : undefined;
    if (
      session.deviceFingerprint &&
      currentFingerprint &&
      session.deviceFingerprint !== currentFingerprint
    ) {
      this.logger.info(
        `Device fingerprint change on refresh for session ${session.id} ` +
          `(user ${session.userId}) — informational only, not blocking`,
      );
    }

    // Rotate: soft-revoke old session (AgDR-0186 replay detection needs the row
    // to remain so a future replay can be detected), then create new.
    await this.prisma.userSession.update({
      where: { id: session.id },
      data: { revokedAt: new Date() },
    });
    const tokens = await this.issueTokens(session.user, deviceInfo, ipAddress, currentFingerprint);
    return { user: session.user, ...tokens };
  }

  async logout(sessionId: string): Promise<void> {
    // Soft-revoke (AgDR-0186) so a later replay of the same refresh token
    // can be flagged as compromise rather than silently 401-ing.
    await this.prisma.userSession
      .update({
        where: { id: sessionId },
        data: { revokedAt: new Date() },
      })
      .catch(() => undefined);
  }

  /**
   * Revoke a session by verifying the credentials (no JWT).
   * Used by SessionLimitDialog to free a session before logging in.
   */
  async revokeSessionPublic(email: string, password: string, sessionId: string): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      select: { id: true, password: true },
    });
    // Generic message to avoid account enumeration
    if (!user?.password) {
      throw new UnauthorizedException('Invalid credentials');
    }
    const ok = await argon2.verify(user.password, password);
    if (!ok) {
      throw new UnauthorizedException('Invalid credentials');
    }
    const session = await this.prisma.userSession.findUnique({
      where: { id: sessionId },
    });
    if (session?.userId !== user.id) {
      // Generic message — do not reveal whether the session belongs to another user
      throw new UnauthorizedException('Session not found');
    }
    await this.prisma.userSession
      .update({
        where: { id: sessionId },
        data: { revokedAt: new Date() },
      })
      .catch(() => undefined);
  }

  /**
   * Enforce session limit + issue tokens. Reusable by OAuth flows.
   */
  async createSessionForUser(
    user: User,
    deviceInfo: string,
    ipAddress: string,
    request?: Request,
  ): Promise<TokenBundle> {
    const active = await this.prisma.userSession.findMany({
      where: {
        userId: user.id,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    });
    if (active.length >= MAX_SESSIONS_PER_USER) {
      const dtos: SessionDto[] = active.map((s) => SessionDto.from(s));
      throw new SessionLimitExceededException(dtos, MAX_SESSIONS_PER_USER);
    }
    const fingerprint = request ? extractFingerprintFromRequest(request) : undefined;
    return this.issueTokens(user, deviceInfo, ipAddress, fingerprint);
  }

  private async issueTokens(
    user: User,
    deviceInfo: string,
    ipAddress: string,
    deviceFingerprint?: string,
  ): Promise<TokenBundle> {
    const refreshToken = randomBytes(48).toString('hex');
    const refreshHash = hashAuthToken(refreshToken);
    const refreshTtl = refreshTtlSeconds(this.config);
    const expiresAt = new Date(Date.now() + refreshTtl * 1000);

    const session = await this.prisma.userSession.create({
      data: {
        userId: user.id,
        refreshTokenHash: refreshHash,
        deviceInfo: deviceInfo.slice(0, 255),
        ipAddress: ipAddress.slice(0, 50),
        deviceFingerprint: deviceFingerprint ?? null,
        expiresAt,
      },
    });

    const accessTtl = accessTtlSeconds(this.config);
    const accessToken = await this.jwt.signAsync(
      {
        sub: user.id.toString(),
        role: user.role,
        sessionId: session.id,
        // Carry the display name so consumers reading the token (e.g. the
        // video-call gateway's incoming-call overlay) show the real caller,
        // not the 'User' fallback. (#634)
        name: `${user.firstName} ${user.lastName}`.trim(),
      },
      { expiresIn: accessTtl },
    );

    return { accessToken, refreshToken, sessionId: session.id };
  }
}
