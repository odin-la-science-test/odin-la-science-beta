import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { type DefaultEventsMap, Namespace, Socket } from 'socket.io';

import { registerWsAuth } from '../../common/ws/ws-auth';
import { PrismaService } from '../../prisma/prisma.service';
import type { ConversationDto, MessageDto } from './dto/messaging.dto';

// Per-socket data set by the auth middleware (afterInit). Parameterizing
// socket.io's SocketData generic gives typed `socket.data` access without `as`.
interface MessagingSocketData {
  userId?: bigint;
}
type MsgSocket = Socket<DefaultEventsMap, DefaultEventsMap, DefaultEventsMap, MessagingSocketData>;
type MsgServer = Namespace<
  DefaultEventsMap,
  DefaultEventsMap,
  DefaultEventsMap,
  MessagingSocketData
>;

@Injectable()
@WebSocketGateway({
  namespace: '/messaging',
  cors: false,
})
export class MessagingGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server!: MsgServer;

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  afterInit(server: MsgServer) {
    registerWsAuth(server, {
      jwtService: this.jwtService,
      prisma: this.prisma,
      configService: this.configService,
    });
  }

  async handleConnection(client: MsgSocket) {
    const userId = client.data.userId;
    if (!userId) {
      client.disconnect();
      return;
    }

    // Join a room per conversation the user belongs to
    const memberships = await this.prisma.conversationMember.findMany({
      where: { userId, leftAt: null },
      select: { conversationId: true },
    });

    for (const m of memberships) {
      await client.join(this.roomId(m.conversationId));
    }
  }

  handleDisconnect(_client: MsgSocket) {
    // Socket.io cleans up rooms on disconnect automatically
  }

  // ─── Emit helpers (called by MessagingController after each mutation) ─────

  emitNewMessage(conversationId: bigint, message: MessageDto) {
    this.server.to(this.roomId(conversationId)).emit('message:new', message);
  }

  emitEditedMessage(conversationId: bigint, message: MessageDto) {
    this.server.to(this.roomId(conversationId)).emit('message:edited', message);
  }

  emitDeletedMessage(conversationId: bigint, messageId: number) {
    this.server.to(this.roomId(conversationId)).emit('message:deleted', {
      conversationId: Number(conversationId),
      messageId,
    });
  }

  emitReactionUpdate(conversationId: bigint, message: MessageDto) {
    this.server.to(this.roomId(conversationId)).emit('message:reaction', message);
  }

  emitConversationUpdate(conversation: ConversationDto) {
    this.server.to(this.roomId(BigInt(conversation.id))).emit('conversation:updated', conversation);
  }

  // Called when a user joins a new conversation (DM, group, channel)
  async joinConversationRoom(userId: bigint, conversationId: bigint) {
    // Verify the user is actually a member of the conversation (#102)
    const membership = await this.prisma.conversationMember.findFirst({
      where: { conversationId, userId, leftAt: null },
    });
    if (!membership) return; // Acces refuse silencieusement

    const sockets = await this.server.fetchSockets();
    for (const socket of sockets) {
      if (socket.data.userId === userId) {
        socket.join(this.roomId(conversationId));
      }
    }
  }

  private roomId(conversationId: bigint): string {
    return `conversation:${conversationId}`;
  }
}
