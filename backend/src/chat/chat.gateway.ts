import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  SubscribeMessage,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { DataSource, Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { ConversationParticipant } from './conversation-participant.entity';
import { authenticateSocket } from '../realtime/socket-auth';

@WebSocketGateway({ cors: { origin: '*' } })
export class ChatGateway implements OnGatewayConnection {
  @WebSocketServer() server: Server;

  constructor(
    @InjectRepository(ConversationParticipant)
    private readonly participants: Repository<ConversationParticipant>,
    private readonly dataSource: DataSource,
  ) {}

  async handleConnection(client: Socket) {
    const userId = await authenticateSocket(client, this.dataSource);
    if (!userId) return client.disconnect();
    client.join(`user:${userId}`);
    client.join('authenticated');
  }

  @SubscribeMessage('conversation:join')
  async handleJoin(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: { conversationId?: string },
  ) {
    const userId = await authenticateSocket(client, this.dataSource);
    if (!userId) return client.disconnect();
    const conversationId = body?.conversationId;
    if (!conversationId) return;
    const member = await this.participants.findOne({
      where: { userId, conversationId },
    });
    if (!member) {
      client.emit('conversation:join:denied', { conversationId });
      return;
    }
    client.join(`conversation:${conversationId}`);
    // ack back so the client can log success
    client.emit('conversation:joined', { conversationId });
  }

  @SubscribeMessage('conversation:leave')
  handleLeave(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: { conversationId?: string },
  ) {
    const userId = client.data.userId;
    const conversationId = body?.conversationId;
    if (!userId || !conversationId) return;
    client.leave(`conversation:${conversationId}`);
  }

  emitMessageNew(conversationId: string, message: any) {
    this.server
      .to(`conversation:${conversationId}`)
      .emit('message:new', { conversationId, message });
  }

  emitConversationUpdatedForUsers(userIds: string[], payload: any) {
    for (const uid of userIds) {
      this.server.to(`user:${uid}`).emit('conversation:updated', payload);
    }
  }

  // add a per-user emitter
  emitConversationUpdatedForUser(userId: string, payload: any) {
    this.server.to(`user:${userId}`).emit('conversation:updated', payload);
  }
}
