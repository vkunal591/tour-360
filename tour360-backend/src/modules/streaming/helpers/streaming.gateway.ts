import { Logger, Optional } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  WsException,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { RedisService } from '../../../core/cache/redis.service';
import {
  SocketParticipant,
  StreamingPresenceService,
} from './streaming-presence.service';

export { SocketParticipant };

@WebSocketGateway({
  namespace: '/realtime',
  cors: { origin: true, credentials: true },
})
export class StreamingGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server?: Server;

  private readonly logger = new Logger(StreamingGateway.name);
  private readonly presence: StreamingPresenceService;

  constructor(
    private readonly jwtService: JwtService,
    redis: RedisService,
    @Optional() presence?: StreamingPresenceService,
  ) {
    this.presence = presence ?? new StreamingPresenceService(redis);
  }

  async handleConnection(client: Socket) {
    try {
      const authHeader = client.handshake.headers?.authorization;
      const bearerToken =
        typeof authHeader === 'string' && authHeader.startsWith('Bearer ')
          ? authHeader.slice(7).trim()
          : undefined;
      const token =
        (typeof client.handshake.auth?.token === 'string'
          ? client.handshake.auth.token
          : undefined) ?? bearerToken;

      if (!token) {
        client.disconnect(true);
        return;
      }

      const payload = await this.jwtService.verifyAsync<{
        sub: string;
        email?: string | null;
        userType: 'customer' | 'staff' | 'guide';
      }>(token, {
        secret: process.env.JWT_ACCESS_SECRET ?? 'dev_access_secret',
      });

      client.data.userId = payload.sub;
      client.data.email = payload.email ?? null;
      client.data.userType = payload.userType;
      await client.join(`user:${payload.sub}`);
    } catch {
      this.logger.warn(`Rejected unauthenticated WebSocket client ${client.id}`);
      client.disconnect(true);
    }
  }

  async handleDisconnect(client: Socket) {
    const sessionId = client.data.sessionId as string | undefined;
    if (!sessionId) return;

    const remaining = await this.presence.removeParticipant(sessionId, client.id);
    this.server?.to(`session:${sessionId}`).emit('session:participant_update', {
      sessionId,
      participantCount: remaining.length,
      participants: remaining,
    });
  }

  @SubscribeMessage('session:join')
  async handleSessionJoin(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: { sessionId: string; displayName?: string },
  ) {
    if (!client.data.userId || !body?.sessionId) {
      throw new WsException('Missing authenticated user or sessionId');
    }
    const room = `session:${body.sessionId}`;
    await client.join(room);
    client.data.sessionId = body.sessionId;

    const participant: SocketParticipant = {
      socketId: client.id,
      userId: client.data.userId as string,
      userType: (client.data.userType as string) ?? 'customer',
      displayName: body.displayName?.trim() || (client.data.email as string) || 'Guest Explorer',
      joinedAtUtc: new Date().toISOString(),
    };

    const participants = await this.presence.upsertParticipant(body.sessionId, participant);
    this.server?.to(room).emit('session:participant_update', {
      sessionId: body.sessionId,
      participantCount: participants.length,
      participants,
    });
    return { joined: true, sessionId: body.sessionId, participantCount: participants.length };
  }

  @SubscribeMessage('session:chat')
  handleSessionChat(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: { sessionId: string; message: string; senderName?: string },
  ) {
    if (!client.data.userId || !body?.sessionId || !body?.message?.trim()) {
      throw new WsException('Invalid chat payload');
    }
    const event = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      sessionId: body.sessionId,
      userId: client.data.userId as string,
      userType: (client.data.userType as string) ?? 'customer',
      senderName: body.senderName?.trim() || (client.data.email as string) || 'Explorer',
      message: body.message.trim().slice(0, 1000),
      sentAtUtc: new Date().toISOString(),
    };
    this.server?.to(`session:${body.sessionId}`).emit('session:chat', event);
    return { delivered: true, id: event.id };
  }

  @SubscribeMessage('session:hotspot_trigger')
  handleHotspotTrigger(
    @ConnectedSocket() client: Socket,
    @MessageBody()
    body: {
      sessionId: string;
      hotspotId: string;
      title: string;
      description?: string;
      historicalFact?: string | null;
      pitch?: number;
      yaw?: number;
    },
  ) {
    if (!client.data.userId || !body?.sessionId || !body?.hotspotId) {
      throw new WsException('Invalid hotspot payload');
    }
    const userType = client.data.userType as string;
    if (userType !== 'guide' && userType !== 'staff') {
      throw new WsException('Only guide or staff can broadcast hotspots');
    }
    const event = {
      sessionId: body.sessionId,
      hotspotId: body.hotspotId,
      title: body.title,
      description: body.description ?? '',
      historicalFact: body.historicalFact ?? null,
      pitch: body.pitch ?? 0,
      yaw: body.yaw ?? 0,
      triggeredByUserId: client.data.userId as string,
      triggeredAtUtc: new Date().toISOString(),
    };
    this.server?.to(`session:${body.sessionId}`).emit('session:hotspot_trigger', event);
    return { broadcast: true, hotspotId: body.hotspotId };
  }

  emitSessionStatus(sessionId: string, status: string, extra?: Record<string, unknown>) {
    this.server?.to(`session:${sessionId}`).emit('session:status', {
      sessionId,
      status,
      updatedAtUtc: new Date().toISOString(),
      ...(extra ?? {}),
    });
  }

  emitHotspotTrigger(sessionId: string, event: Record<string, unknown>) {
    this.server?.to(`session:${sessionId}`).emit('session:hotspot_trigger', event);
  }

  listParticipants(sessionId: string) {
    return this.presence.listParticipants(sessionId);
  }
}
