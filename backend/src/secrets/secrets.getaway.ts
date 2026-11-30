import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { DataSource } from 'typeorm';
import { SecretItemDto } from './dtos/secret-item.dto';
import { authenticateSocket } from '../realtime/socket-auth';

@WebSocketGateway({ cors: { origin: '*' } })
export class SecretsGateway implements OnGatewayConnection {
  @WebSocketServer() server: Server;

  constructor(private readonly dataSource: DataSource) {}

  async handleConnection(client: Socket) {
    const userId = await authenticateSocket(client, this.dataSource);
    if (!userId) return client.disconnect();
    client.join('authenticated');
  }

  notifyNewSecret(secret: SecretItemDto) {
    this.server.to('authenticated').emit('secretCreated', {
      id: secret.id,
      text: secret.text,
      status: secret.status,
      createdAt: secret.createdAt,
      moods: secret.moods,
      tags: secret.tags,
      author: secret.author,
    });
  }
}
