import { Injectable } from '@nestjs/common';
import { RedisService } from '../../../core/cache/redis.service';

export interface SocketParticipant {
  socketId: string;
  userId: string;
  userType: string;
  displayName: string;
  joinedAtUtc: string;
}

@Injectable()
export class StreamingPresenceService {
  constructor(private readonly redis: RedisService) {}

  async listParticipants(sessionId: string): Promise<SocketParticipant[]> {
    const raw = await this.redis.get(`session:participants:${sessionId}`);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw) as SocketParticipant[];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  async upsertParticipant(sessionId: string, participant: SocketParticipant) {
    const current = await this.listParticipants(sessionId);
    const filtered = current.filter(
      (item) => item.socketId !== participant.socketId && item.userId !== participant.userId,
    );
    const next = [...filtered, participant];
    await this.redis.set(`session:participants:${sessionId}`, JSON.stringify(next), 14400);
    return next;
  }

  async removeParticipant(sessionId: string, socketId: string) {
    const current = await this.listParticipants(sessionId);
    const next = current.filter((item) => item.socketId !== socketId);
    await this.redis.set(`session:participants:${sessionId}`, JSON.stringify(next), 14400);
    return next;
  }
}
