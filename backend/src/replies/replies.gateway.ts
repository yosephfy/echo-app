// backend/src/replies/replies.gateway.ts
import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { DataSource } from 'typeorm';
import { authenticateSocket } from '../realtime/socket-auth';

@WebSocketGateway({ cors: { origin: '*' } })
export class RepliesGateway implements OnGatewayConnection {
  @WebSocketServer() server: Server;

  constructor(private readonly dataSource: DataSource) {}

  async handleConnection(client: Socket) {
    const userId = await authenticateSocket(client, this.dataSource);
    if (!userId) return client.disconnect();
    client.join('authenticated');
  }

  notifyNewReply(
    secretId: string,
    reply: {
      id: string;
      text: string;
      createdAt: Date;
      author?: { id: string; handle: string; avatarUrl?: string | null };
    },
  ) {
    this.server.to('authenticated').emit(`replyCreated:${secretId}`, {
      id: reply.id,
      text: reply.text,
      createdAt: reply.createdAt,
      author: reply.author
        ? {
            id: reply.author.id,
            handle: reply.author.handle,
            avatarUrl: reply.author.avatarUrl,
          }
        : null,
    });
  }
}
