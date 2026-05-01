import { Injectable, Logger } from '@nestjs/common';
import type { Server } from 'socket.io';

@Injectable()
export class RealtimeEventsService {
  private readonly logger = new Logger(RealtimeEventsService.name);
  private server: Server | null = null;

  setServer(server: Server) {
    this.server = server;
  }

  emitToChat(chatId: string, event: string, payload: unknown) {
    if (!this.server) {
      this.logger.warn(`emitToChat(${event}) skipped — no server bound`);
      return;
    }
    this.server.to(`chat:${chatId}`).emit(event, payload);
  }

  emitToUser(userId: string, event: string, payload: unknown) {
    if (!this.server) {
      this.logger.warn(`emitToUser(${event}) skipped — no server bound`);
      return;
    }
    this.server.to(`user:${userId}`).emit(event, payload);
  }

  async connectedUserIdsInChat(chatId: string): Promise<string[]> {
    if (!this.server) return [];
    const sockets = await this.server.in(`chat:${chatId}`).fetchSockets();
    const ids = new Set<string>();
    for (const s of sockets) {
      const data = s.data as { userId?: string } | undefined;
      if (data?.userId) ids.add(data.userId);
    }
    return Array.from(ids);
  }
}
