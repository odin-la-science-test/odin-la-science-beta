import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { MembershipStatus } from '@prisma/client';
import type { Request } from 'express';
import { ExtractJwt, Strategy } from 'passport-jwt';

import { isRecord } from '../common/type-guards';
import { PrismaService } from '../prisma/prisma.service';

export interface JwtPayload {
  sub: string;
  role: string;
  sessionId?: string;
  isGuest?: boolean;
}

export interface AuthUser {
  id: bigint;
  guestId?: string;
  email: string;
  role: string;
  sessionId: string;
  isGuest: boolean;
  /** Active OWNING lab (AgDR-LOCAL-0038); undefined for guests / users in no org. */
  activeOrganizationId?: bigint;
}

function cookieExtractor(req: Request): string | null {
  const cookies: unknown = req?.cookies;
  if (isRecord(cookies) && typeof cookies.access_token === 'string') {
    return cookies.access_token;
  }
  return null;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    config: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        cookieExtractor,
        ExtractJwt.fromAuthHeaderAsBearerToken(),
      ]),
      ignoreExpiration: false,
      secretOrKey: config.get<string>('JWT_SECRET')!,
    });
  }

  async validate(payload: JwtPayload): Promise<AuthUser> {
    if (payload.isGuest === true) {
      return {
        id: 0n,
        guestId: payload.sub,
        email: '',
        role: 'GUEST',
        sessionId: '',
        isGuest: true,
      };
    }

    if (!payload.sessionId) {
      throw new UnauthorizedException('Invalid token');
    }

    let userId: bigint;
    try {
      userId = BigInt(payload.sub);
    } catch {
      throw new UnauthorizedException('Invalid token');
    }

    // One query: validates session (active, not expired, owned by user) and loads user.
    // This makes logout/revocation effective before token TTL expires.
    // TOCTOU: a session valid here can be revoked between this check and route execution;
    // this is an accepted limitation — the window is bounded by request duration.
    const session = await this.prisma.userSession.findFirst({
      where: {
        id: payload.sessionId,
        userId,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      include: { user: true },
    });
    if (!session) {
      throw new UnauthorizedException('Invalid or expired session');
    }
    if (!session.user) {
      throw new UnauthorizedException('Invalid session or deleted user');
    }

    // AgDR-0186 idle timeout (NIST SP 800-63B AAL2): stamp activity on the session
    // so refresh() can enforce the 30-min idle window. Throttled to at most one
    // write per minute per session and fire-and-forget — minute-granularity is
    // ample for a 30-min cap, and a missed stamp must never slow or fail the auth
    // hot path. refresh() deliberately does NOT stamp, so refreshing tokens alone
    // cannot keep an idle session alive.
    if (Date.now() - session.lastActiveAt.getTime() > 60_000) {
      void this.prisma.userSession
        .update({ where: { id: session.id }, data: { lastActiveAt: new Date() } })
        .catch(() => {
          /* best-effort activity stamp */
        });
    }

    // AgDR-LOCAL-0038: resolve the caller's active OWNING lab — the org that owns
    // any lab/compliance record they create or scope. Prefer the OWNER membership,
    // else the earliest ACTIVE one. Surfaced as `activeOrganizationId`, read by the
    // `@CurrentOrg` decorator (mirrors `@CurrentUser`, sync at the route).
    const membership = await this.prisma.organizationMembership.findFirst({
      where: { userId: session.user.id, status: MembershipStatus.ACTIVE },
      orderBy: [{ role: 'asc' }, { joinedAt: 'asc' }],
      select: { organizationId: true },
    });

    return {
      id: session.user.id,
      email: session.user.email,
      role: session.user.role,
      sessionId: session.id,
      isGuest: false,
      activeOrganizationId: membership?.organizationId,
    };
  }
}
