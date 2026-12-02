import { Injectable } from '@nestjs/common';
import type { Server } from 'socket.io';

/** Lets services push events to people without knowing about sockets. */
@Injectable()
export class RealtimeService {
  server?: Server;

  toUser(userId: string, event: string, payload: unknown = {}) {
    this.server?.to(`user:${userId}`).emit(event, payload);
  }

  toConversation(conversationId: string, event: string, payload: unknown) {
    this.server?.to(`conversation:${conversationId}`).emit(event, payload);
  }
}
