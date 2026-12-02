import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { JwtService } from '@nestjs/jwt';
import type { Server, Socket } from 'socket.io';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimeService } from './realtime.service';
import { authenticateSocket } from './socket-auth';

@WebSocketGateway({ cors: { origin: '*' } })
export class RealtimeGateway implements OnGatewayInit, OnGatewayConnection {
  @WebSocketServer() server: Server;

  constructor(
    private readonly prisma: PrismaService,
    private readonly realtime: RealtimeService,
    private readonly jwt: JwtService,
  ) {}

  afterInit(server: Server) {
    this.realtime.server = server;
  }

  async handleConnection(client: Socket) {
    const userId = await authenticateSocket(client, this.prisma, this.jwt);
    if (!userId) return client.disconnect();
    client.join(`user:${userId}`);
  }

  @SubscribeMessage('conversation:join')
  async join(@ConnectedSocket() client: Socket, @MessageBody() body: { conversationId?: string }) {
    const userId = await authenticateSocket(client, this.prisma, this.jwt);
    if (!userId) return client.disconnect();
    const conversationId = body?.conversationId;
    if (!conversationId) return;
    const member = await this.prisma.conversationParticipant.findUnique({
      where: { conversationId_userId: { conversationId, userId } },
    });
    if (!member) {
      client.emit('conversation:join:denied', { conversationId });
      return;
    }
    client.join(`conversation:${conversationId}`);
    client.emit('conversation:joined', { conversationId });
  }

  @SubscribeMessage('conversation:leave')
  leave(@ConnectedSocket() client: Socket, @MessageBody() body: { conversationId?: string }) {
    if (client.data.userId && body?.conversationId) {
      client.leave(`conversation:${body.conversationId}`);
    }
  }
}
