import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { type DefaultEventsMap, Namespace, Socket } from 'socket.io';

import { CacheService } from '../../common/cache/cache.service';
import { registerWsAuth } from '../../common/ws/ws-auth';
import { PrismaService } from '../../prisma/prisma.service';

const CALL_ERROR_EVENT = 'call:error';

// WebRTC signaling payload shapes — minimal local types because this gateway
// is a pure relay (forwards SDP / ICE blobs between peers without
// introspecting them) and the backend tsconfig doesn't include the DOM lib.
type RTCSdpType = 'offer' | 'pranswer' | 'answer' | 'rollback';
interface RTCSessionDescriptionInit {
  sdp?: string;
  type: RTCSdpType;
}
interface RTCIceCandidateInit {
  candidate?: string;
  sdpMid?: string | null;
  sdpMLineIndex?: number | null;
  usernameFragment?: string | null;
}

const ROOM_TTL_MS = 4 * 60 * 60 * 1_000; // 4 h

interface SerializedCallRoom {
  conversationId: string;
  initiatorUserId: string;
  peers: Record<string, string>; // socketId → userId (string)
}

interface CallRoom {
  conversationId: bigint;
  initiatorUserId: bigint;
  peers: Map<string, bigint>; // socketId → userId
}

// Per-socket data populated by the auth middleware (afterInit). socket.io types
// `socket.data` via its 4th generic; parameterizing it gives typed access without
// `as` casts (the SDK defaults SocketData to `any`).
interface VideoCallSocketData {
  userId?: bigint;
  userName?: string;
}
type VcSocket = Socket<DefaultEventsMap, DefaultEventsMap, DefaultEventsMap, VideoCallSocketData>;
type VcServer = Namespace<
  DefaultEventsMap,
  DefaultEventsMap,
  DefaultEventsMap,
  VideoCallSocketData
>;

function roomKey(roomId: string): string {
  return `vc:room:${roomId}`;
}

function socketKey(socketId: string): string {
  return `vc:socket:${socketId}`;
}

function serializeRoom(room: CallRoom): SerializedCallRoom {
  return {
    conversationId: String(room.conversationId),
    initiatorUserId: String(room.initiatorUserId),
    peers: Object.fromEntries(
      Array.from(room.peers.entries()).map(([sid, uid]) => [sid, String(uid)]),
    ),
  };
}

function deserializeRoom(data: SerializedCallRoom): CallRoom {
  return {
    conversationId: BigInt(data.conversationId),
    initiatorUserId: BigInt(data.initiatorUserId),
    peers: new Map(Object.entries(data.peers).map(([sid, uid]) => [sid, BigInt(uid)])),
  };
}

@Injectable()
@WebSocketGateway({ namespace: '/video-call', cors: false })
export class VideoCallGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server!: VcServer;

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
    private readonly cache: CacheService,
  ) {}

  afterInit(server: VcServer) {
    registerWsAuth(
      server,
      {
        jwtService: this.jwtService,
        prisma: this.prisma,
        configService: this.configService,
      },
      (socket, payload) => {
        socket.data.userName = payload.name ?? 'User';
      },
    );
  }

  handleConnection(client: VcSocket) {
    const userId = client.data.userId;
    if (!userId) {
      client.disconnect();
      return;
    }
    void client.join(`user:${Number(userId)}`);
  }

  async handleDisconnect(client: VcSocket) {
    await this.leaveCurrentRoom(client);
  }

  // ─── Redis helpers ────────────────────────────────────────────────────────

  private async getRoom(roomId: string): Promise<CallRoom | undefined> {
    const data = await this.cache.get<SerializedCallRoom>(roomKey(roomId));
    return data ? deserializeRoom(data) : undefined;
  }

  private async saveRoom(roomId: string, room: CallRoom): Promise<void> {
    await this.cache.set(roomKey(roomId), serializeRoom(room), ROOM_TTL_MS);
  }

  private async deleteRoom(roomId: string): Promise<void> {
    await this.cache.del(roomKey(roomId));
  }

  private async getSocketRoom(socketId: string): Promise<string | undefined> {
    return this.cache.get<string>(socketKey(socketId));
  }

  private async setSocketRoom(socketId: string, roomId: string): Promise<void> {
    await this.cache.set(socketKey(socketId), roomId, ROOM_TTL_MS);
  }

  private async deleteSocketRoom(socketId: string): Promise<void> {
    await this.cache.del(socketKey(socketId));
  }

  // ─── call:start — initiator creates/opens a room and notifies participants ─

  @SubscribeMessage('call:start')
  async handleCallStart(
    @ConnectedSocket() client: VcSocket,
    @MessageBody()
    payload: {
      conversationId: number;
      participantUserIds?: number[];
      participantSocketIds?: string[];
    },
  ) {
    const userId = client.data.userId;
    if (userId === undefined) {
      client.emit(CALL_ERROR_EVENT, { message: 'Unauthorized' });
      return;
    }
    const userName = client.data.userName ?? 'User';

    const member = await this.prisma.conversationMember.findFirst({
      where: {
        conversationId: BigInt(payload.conversationId),
        userId,
        leftAt: null,
      },
      select: { id: true },
    });
    if (!member) {
      client.emit(CALL_ERROR_EVENT, { message: 'Unauthorized' });
      return;
    }

    const roomId = `call:${payload.conversationId}`;

    let room = await this.getRoom(roomId);
    room ??= {
      conversationId: BigInt(payload.conversationId),
      initiatorUserId: userId,
      peers: new Map(),
    };

    room.peers.set(client.id, userId);
    await this.saveRoom(roomId, room);
    await this.setSocketRoom(client.id, roomId);
    void client.join(roomId);

    const incoming = {
      roomId,
      conversationId: payload.conversationId,
      callerId: Number(userId),
      callerName: userName,
    };

    if (payload.participantUserIds?.length) {
      for (const uid of payload.participantUserIds) {
        if (uid !== Number(userId)) {
          this.server.to(`user:${uid}`).emit('call:incoming', incoming);
        }
      }
    } else if (payload.participantSocketIds?.length) {
      for (const sid of payload.participantSocketIds) {
        this.server.to(sid).emit('call:incoming', incoming);
      }
    }

    return { roomId };
  }

  // ─── call:join — callee joins an existing room ────────────────────────────

  @SubscribeMessage('call:join')
  async handleCallJoin(
    @ConnectedSocket() client: VcSocket,
    @MessageBody() payload: { roomId: string },
  ) {
    const userId = client.data.userId;
    if (userId === undefined) {
      client.emit(CALL_ERROR_EVENT, { message: 'Unauthorized' });
      return;
    }
    const room = await this.getRoom(payload.roomId);

    if (!room) {
      client.emit(CALL_ERROR_EVENT, { message: 'Room not found' });
      return;
    }

    const member = await this.prisma.conversationMember.findFirst({
      where: { conversationId: room.conversationId, userId, leftAt: null },
      select: { id: true },
    });
    if (!member) {
      client.emit(CALL_ERROR_EVENT, { message: 'Unauthorized' });
      return;
    }

    const existingPeers = Array.from(room.peers.entries()).map(([sid, uid]) => ({
      peerId: sid,
      userId: Number(uid),
    }));

    room.peers.set(client.id, userId);
    await this.saveRoom(payload.roomId, room);
    await this.setSocketRoom(client.id, payload.roomId);
    void client.join(payload.roomId);

    client.emit('call:existing-peers', { peers: existingPeers });

    client.to(payload.roomId).emit('call:peer-joined', {
      roomId: payload.roomId,
      peerId: client.id,
      userId: Number(userId),
    });
  }

  // ─── call:reject — callee rejects the call ───────────────────────────────

  @SubscribeMessage('call:reject')
  async handleCallReject(
    @ConnectedSocket() client: VcSocket,
    @MessageBody() payload: { roomId: string },
  ) {
    const userId = client.data.userId;
    if (userId === undefined) return;
    const room = await this.getRoom(payload.roomId);
    if (!room) return;

    // Callee hasn't joined the room yet (they received call:incoming), so we
    // verify membership via DB rather than via socketRoom presence.
    const member = await this.prisma.conversationMember.findFirst({
      where: { conversationId: room.conversationId, userId, leftAt: null },
      select: { id: true },
    });
    if (!member) return;

    // A single callee declining must only inform the caller (the initiator) so it
    // can drop that one pending invite — NOT the whole room, which would tear the
    // call down for every other participant (issue #299). The rejecting user's id
    // lets the caller remove only that callee.
    this.server
      .to(`user:${Number(room.initiatorUserId)}`)
      .emit('call:rejected', { userId: Number(userId) });
  }

  // ─── call:leave — peer leaves the room ───────────────────────────────────

  @SubscribeMessage('call:leave')
  async handleCallLeave(@ConnectedSocket() client: VcSocket) {
    await this.leaveCurrentRoom(client);
  }

  // ─── WebRTC relay events (pure forwarding) ───────────────────────────────

  @SubscribeMessage('call:offer')
  async handleOffer(
    @ConnectedSocket() client: VcSocket,
    @MessageBody() payload: { to: string; sdp: RTCSessionDescriptionInit },
  ) {
    const roomId = await this.getSocketRoom(client.id);
    if (!roomId) return;
    const room = await this.getRoom(roomId);
    if (!room || !this.isRoomPeer(room, payload.to)) return;
    const senderUserId = room.peers.get(client.id) ?? client.data.userId;
    if (senderUserId === undefined) return;
    this.server.to(payload.to).emit('call:offer', {
      from: client.id,
      userId: Number(senderUserId),
      sdp: payload.sdp,
    });
  }

  @SubscribeMessage('call:answer')
  async handleAnswer(
    @ConnectedSocket() client: VcSocket,
    @MessageBody() payload: { to: string; sdp: RTCSessionDescriptionInit },
  ) {
    const roomId = await this.getSocketRoom(client.id);
    if (!roomId) return;
    const room = await this.getRoom(roomId);
    if (!room || !this.isRoomPeer(room, payload.to)) return;
    this.server.to(payload.to).emit('call:answer', { from: client.id, sdp: payload.sdp });
  }

  @SubscribeMessage('call:ice')
  async handleIce(
    @ConnectedSocket() client: VcSocket,
    @MessageBody() payload: { to: string; candidate: RTCIceCandidateInit },
  ) {
    const roomId = await this.getSocketRoom(client.id);
    if (!roomId) return;
    const room = await this.getRoom(roomId);
    if (!room || !this.isRoomPeer(room, payload.to)) return;
    this.server.to(payload.to).emit('call:ice', { from: client.id, candidate: payload.candidate });
  }

  /**
   * AgDR-LOCAL-0014 — co-membership guard for the WebRTC relay. The recipient
   * socket id (`payload.to`) is client-supplied; before relaying SDP/ICE we
   * verify it is a peer of the SENDER's room, mirroring the ConversationMember
   * check call:start/join/reject already apply. Without this, an authenticated
   * peer could push unsolicited signaling at an arbitrary socket id.
   */
  private isRoomPeer(room: CallRoom, recipientSocketId: string): boolean {
    return room.peers.has(recipientSocketId);
  }

  // ─── call:mute — relay mute state to room peers ──────────────────────────

  @SubscribeMessage('call:mute')
  async handleMute(
    @ConnectedSocket() client: VcSocket,
    @MessageBody() payload: { muted: boolean },
  ) {
    const roomId = await this.getSocketRoom(client.id);
    if (!roomId) return;
    client.to(roomId).emit('call:mute', { peerId: client.id, audioMuted: payload.muted });
  }

  // ─── Helpers ─────────────────────────────────────────────────────────────

  private async leaveCurrentRoom(client: VcSocket): Promise<void> {
    const roomId = await this.getSocketRoom(client.id);
    if (!roomId) return;

    const room = await this.getRoom(roomId);
    if (room) {
      room.peers.delete(client.id);
      client.to(roomId).emit('call:peer-left', { peerId: client.id });

      if (room.peers.size === 0) {
        await this.deleteRoom(roomId);
      } else {
        await this.saveRoom(roomId, room);
      }
    }

    await this.deleteSocketRoom(client.id);
    void client.leave(roomId);
  }
}
