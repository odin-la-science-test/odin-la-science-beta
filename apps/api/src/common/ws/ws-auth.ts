import type { ConfigService } from '@nestjs/config';
import type { JwtService } from '@nestjs/jwt';
import { WsException } from '@nestjs/websockets';
import type { DefaultEventsMap, Namespace, Socket } from 'socket.io';

import type { PrismaService } from '../../prisma/prisma.service';

export interface WsAuthDeps {
  readonly jwtService: JwtService;
  readonly prisma: PrismaService;
  readonly configService: ConfigService;
}

interface WsAuthPayload {
  sub: string;
  sessionId?: string;
  name?: string;
}

/** The minimum socket.data shape the auth middleware populates. */
interface WsAuthSocketData {
  userId?: bigint;
}

type AuthSocket<TData extends WsAuthSocketData> = Socket<
  DefaultEventsMap,
  DefaultEventsMap,
  DefaultEventsMap,
  TData
>;
type AuthNamespace<TData extends WsAuthSocketData> = Namespace<
  DefaultEventsMap,
  DefaultEventsMap,
  DefaultEventsMap,
  TData
>;

/** Token resolution order: handshake.auth → Authorization header → access_token cookie. */
function extractToken<TData extends WsAuthSocketData>(
  socket: AuthSocket<TData>,
): string | undefined {
  const rawCookieToken = socket.handshake.headers.cookie
    ?.split(';')
    .map((c) => c.trim())
    .find((c) => c.startsWith('access_token='))
    ?.slice('access_token='.length);
  let cookieToken: string | undefined;
  try {
    cookieToken = rawCookieToken ? decodeURIComponent(rawCookieToken) : undefined;
  } catch {
    cookieToken = rawCookieToken;
  }

  const authToken: unknown = socket.handshake.auth.token;
  return (
    (typeof authToken === 'string' ? authToken : undefined) ??
    socket.handshake.headers.authorization?.replace('Bearer ', '') ??
    cookieToken
  );
}

/**
 * Register the JWT auth middleware + Origin allowlist on a socket.io namespace.
 *
 * Verifies the token (cookie / Bearer / handshake.auth), then validates the
 * session in DB so a revoked session (logout) is rejected immediately on the WS
 * channel instead of remaining valid until token TTL expiry — mirroring
 * `JwtStrategy.validate()` for HTTP routes (OWASP A07). The Origin check guards
 * against cross-site WebSocket hijacking (CSWSH).
 *
 * On success it sets `socket.data.userId`; `onAuthenticated` lets the caller
 * populate extra typed socket data from the verified payload (e.g. a display
 * name). Single source of truth — the messaging and video-call gateways share
 * it instead of each hand-rolling the same block (AgDR-0096, AgDR-0154 DRY).
 */
export function registerWsAuth<TData extends WsAuthSocketData>(
  server: AuthNamespace<TData>,
  deps: WsAuthDeps,
  onAuthenticated?: (socket: AuthSocket<TData>, payload: WsAuthPayload) => void,
): void {
  const secret = deps.configService.getOrThrow<string>('JWT_SECRET');

  server.use((socket: AuthSocket<TData>, next: (err?: Error) => void) => {
    const token = extractToken(socket);
    if (!token) return next(new WsException('Unauthorized'));

    let payload: WsAuthPayload;
    try {
      payload = deps.jwtService.verify<WsAuthPayload>(token, { secret });
    } catch {
      return next(new WsException('Unauthorized'));
    }

    if (!payload.sessionId) return next(new WsException('Unauthorized'));
    let userId: bigint;
    try {
      userId = BigInt(payload.sub);
    } catch {
      return next(new WsException('Unauthorized'));
    }

    void deps.prisma.userSession
      .findFirst({
        where: {
          id: payload.sessionId,
          userId,
          revokedAt: null,
          expiresAt: { gt: new Date() },
        },
        select: { id: true },
      })
      .then((session) => {
        if (!session) return next(new WsException('Session invalid'));
        socket.data.userId = userId;
        onAuthenticated?.(socket, payload);
        next();
      })
      .catch(() => next(new WsException('Unauthorized')));
  });

  // Validate Origin against the CORS_ORIGINS allowlist (CSWSH prevention). A Set
  // gives O(1) lookup (SonarQube S7776).
  const allowedOrigins = new Set(
    (deps.configService.get<string>('CORS_ORIGINS') ?? 'http://localhost:3000')
      .split(',')
      .map((o) => o.trim()),
  );

  server.use((socket: AuthSocket<TData>, next: (err?: Error) => void) => {
    const origin = socket.handshake.headers.origin;
    if (!origin) return next(new WsException('Origin required'));
    if (allowedOrigins.has(origin)) return next();
    next(new WsException('Origin not allowed'));
  });
}
