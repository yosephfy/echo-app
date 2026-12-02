import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Message } from '@prisma/client';
import { RULES } from '../common/rules';
import { isBlockedEitherWay } from '../common/visibility';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimeService } from '../realtime/realtime.service';
import { StorageService } from '../storage/storage.service';

const BLOCKED = () =>
  new ForbiddenException({ statusCode: 403, code: 'BLOCKED', message: 'You can’t message this person.' });

@Injectable()
export class ChatService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly realtime: RealtimeService,
  ) {}

  private pairKey(a: string, b: string) {
    return [a, b].sort().join(':');
  }

  private messageDto(m: Message) {
    return {
      id: m.id,
      conversationId: m.conversationId,
      authorId: m.authorId,
      body: m.body,
      attachmentUrl: m.attachmentKey ? this.storage.chatUrl(m.attachmentKey) : null,
      createdAt: m.createdAt,
    };
  }

  private async assertMember(userId: string, conversationId: string) {
    const p = await this.prisma.conversationParticipant.findUnique({
      where: { conversationId_userId: { conversationId, userId } },
    });
    if (!p) throw new ForbiddenException('Not a conversation participant');
    return p;
  }

  private async peerOf(userId: string, conversationId: string) {
    const other = await this.prisma.conversationParticipant.findFirst({
      where: { conversationId, userId: { not: userId } },
      include: { user: { select: { id: true, handle: true, avatarId: true, active: true } } },
    });
    return other?.user ?? null;
  }

  async startOneToOne(userId: string, peerId: string) {
    if (userId === peerId) throw new BadRequestException('You can’t message yourself.');
    const peer = await this.prisma.user.findUnique({ where: { id: peerId }, select: { id: true, handle: true, avatarId: true, active: true } });
    if (!peer?.active) throw new NotFoundException('That person isn’t available.');
    if (await isBlockedEitherWay(this.prisma, userId, peerId)) throw BLOCKED();
    const pairKey = this.pairKey(userId, peerId);
    let conv = await this.prisma.conversation.findUnique({ where: { pairKey } });
    if (!conv) {
      try {
        conv = await this.prisma.conversation.create({
          data: {
            pairKey,
            participants: { create: [{ userId }, { userId: peerId }] },
          },
        });
      } catch (e: any) {
        if (e?.code !== 'P2002') throw e;
        conv = await this.prisma.conversation.findUniqueOrThrow({ where: { pairKey } });
      }
    }
    return { id: conv.id, peer: { id: peer.id, handle: peer.handle, avatarId: peer.avatarId } };
  }

  async list(userId: string, page: number, limit: number) {
    const blockRows = await this.prisma.userRelation.findMany({
      where: { kind: 'BLOCK', OR: [{ actorId: userId }, { targetId: userId }] },
      select: { actorId: true, targetId: true },
    });
    const blocked = blockRows.map((r) => (r.actorId === userId ? r.targetId : r.actorId));
    const rows = await this.prisma.conversation.findMany({
      where: {
        participants: { some: { userId } },
        NOT: { participants: { some: { userId: { in: blocked } } } },
        messages: { some: {} },
      },
      orderBy: { updatedAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit + 1,
      include: {
        participants: { include: { user: { select: { id: true, handle: true, avatarId: true } } } },
      },
    });
    const items: Record<string, unknown>[] = [];
    for (const c of rows.slice(0, limit)) {
      const me = c.participants.find((p) => p.userId === userId)!;
      const peer = c.participants.find((p) => p.userId !== userId)?.user ?? null;
      const last = await this.prisma.message.findFirst({
        where: { conversationId: c.id },
        orderBy: { createdAt: 'desc' },
      });
      const unread = await this.prisma.message.count({
        where: {
          conversationId: c.id,
          authorId: { not: userId },
          ...(me.lastReadAt ? { createdAt: { gt: me.lastReadAt } } : {}),
        },
      });
      items.push({
        id: c.id,
        peer,
        unread,
        last: last ? { body: last.body, hasPhoto: !!last.attachmentKey, authorId: last.authorId, createdAt: last.createdAt } : null,
        updatedAt: c.updatedAt,
      });
    }
    return { items, page, hasMore: rows.length > limit };
  }

  async messages(userId: string, conversationId: string, page: number, limit: number) {
    await this.assertMember(userId, conversationId);
    const rows = await this.prisma.message.findMany({
      where: { conversationId },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit + 1,
    });
    return { items: rows.slice(0, limit).map((m) => this.messageDto(m)), page, hasMore: rows.length > limit };
  }

  async send(userId: string, conversationId: string, body: string, clientToken: string, attachmentKey?: string) {
    await this.assertMember(userId, conversationId);
    const peer = await this.peerOf(userId, conversationId);
    if (!peer?.active || (await isBlockedEitherWay(this.prisma, userId, peer.id))) throw BLOCKED();
    const existing = await this.prisma.messageClientToken.findUnique({
      where: { authorId_conversationId_token: { authorId: userId, conversationId, token: clientToken } },
      include: { message: true },
    });
    if (existing) return this.messageDto(existing.message);
    const text = body.trim();
    if (!text && !attachmentKey) throw new BadRequestException('Write a message first.');
    if (text.length > RULES.message.max) throw new BadRequestException(`Messages can be up to ${RULES.message.max} characters.`);
    if (attachmentKey) await this.storage.assertChatAttachment(userId, conversationId, attachmentKey);
    let message: Message;
    try {
      message = await this.prisma.$transaction(async (tx) => {
        const m = await tx.message.create({ data: { conversationId, authorId: userId, body: text, attachmentKey: attachmentKey ?? null } });
        await tx.messageClientToken.create({ data: { authorId: userId, conversationId, token: clientToken, messageId: m.id } });
        await tx.conversation.update({ where: { id: conversationId }, data: { updatedAt: new Date() } });
        return m;
      });
    } catch (e: any) {
      if (e?.code === 'P2002') {
        const again = await this.prisma.messageClientToken.findUnique({
          where: { authorId_conversationId_token: { authorId: userId, conversationId, token: clientToken } },
          include: { message: true },
        });
        if (again) return this.messageDto(again.message);
      }
      throw e;
    }
    const dto = this.messageDto(message);
    this.realtime.toConversation(conversationId, 'message:new', { conversationId, message: dto });
    this.realtime.toUser(peer.id, 'conversation:updated', { conversationId });
    this.realtime.toUser(userId, 'conversation:updated', { conversationId });
    return dto;
  }

  async markRead(userId: string, conversationId: string, lastReadMessageId: string) {
    await this.assertMember(userId, conversationId);
    const msg = await this.prisma.message.findFirst({ where: { id: lastReadMessageId, conversationId } });
    if (!msg) throw new NotFoundException();
    await this.prisma.conversationParticipant.update({
      where: { conversationId_userId: { conversationId, userId } },
      data: { lastReadAt: msg.createdAt },
    });
    return { ok: true };
  }
}
