import { JwtService } from '@nestjs/jwt';
import type { Socket } from 'socket.io';
import { PrismaService } from '../prisma/prisma.service';

/** A Socket.IO handshake does not pass through Nest's HTTP JWT guard. */
export async function authenticateSocket(
  client: Socket,
  prisma: PrismaService,
  jwt: JwtService,
): Promise<string | null> {
  if (typeof client.data.userId === 'string') return client.data.userId;
  const raw = client.handshake.auth?.token;
  const header = client.handshake.headers?.authorization;
  const token =
    typeof raw === 'string'
      ? raw
      : typeof header === 'string'
        ? header.replace(/^Bearer\s+/i, '')
        : null;
  if (!token) return null;
  try {
    const payload = jwt.verify<{ sub?: string; iat?: number; purpose?: string }>(token);
    if (typeof payload.sub !== 'string' || payload.purpose) return null;
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, active: true, passwordChangedAt: true },
    });
    if (!user?.active) return null;
    if ((payload.iat ?? 0) < Math.floor(user.passwordChangedAt.getTime() / 1000)) return null;
    client.data.userId = user.id;
    return user.id;
  } catch {
    return null;
  }
}
