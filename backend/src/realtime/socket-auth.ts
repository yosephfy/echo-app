import { DataSource } from 'typeorm';
import { Socket } from 'socket.io';
import * as jwt from 'jsonwebtoken';
import { User } from '../users/user.entity';

/** A Socket.IO handshake does not pass through Nest's HTTP JWT guard. */
export async function authenticateSocket(
  client: Socket,
  dataSource: DataSource,
): Promise<string | null> {
  if (typeof client.data.userId === 'string') return client.data.userId;

  const rawToken = client.handshake.auth?.token;
  const header = client.handshake.headers?.authorization;
  const token =
    typeof rawToken === 'string'
      ? rawToken
      : typeof header === 'string'
        ? header.replace(/^Bearer\s+/i, '')
        : null;
  if (!token || !process.env.JWT_SECRET) return null;

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    if (typeof payload === 'string' || typeof payload.sub !== 'string') {
      return null;
    }
    const user = await dataSource.getRepository(User).findOne({
      where: { id: payload.sub, active: true },
      select: ['id'],
    });
    if (!user) return null;
    client.data.userId = user.id;
    return user.id;
  } catch {
    return null;
  }
}
