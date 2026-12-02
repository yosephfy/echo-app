import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { hiddenAuthorIds } from '../common/visibility';
import { RULES } from '../common/rules';
import { PostsService } from '../posts/posts.service';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimeService } from '../realtime/realtime.service';

@Injectable()
export class RepliesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly posts: PostsService,
    private readonly realtime: RealtimeService,
  ) {}

  private async dto(replyIds: string[], viewerId: string, postAuthorId: string) {
    const rows = await this.prisma.reply.findMany({
      where: { id: { in: replyIds } },
      orderBy: { createdAt: 'asc' },
      include: { author: { select: { id: true, handle: true, avatarId: true } } },
    });
    const likes = await this.prisma.replyLike.groupBy({
      by: ['replyId'],
      where: { replyId: { in: replyIds } },
      _count: { _all: true },
    });
    const mine = await this.prisma.replyLike.findMany({
      where: { replyId: { in: replyIds }, userId: viewerId },
      select: { replyId: true },
    });
    return rows.map((r) => ({
      id: r.id,
      postId: r.postId,
      text: r.text,
      author: r.author,
      createdAt: r.createdAt,
      helpful: r.helpfulAt !== null,
      likes: likes.find((l) => l.replyId === r.id)?._count._all ?? 0,
      me: { liked: mine.some((m) => m.replyId === r.id), isAuthor: r.authorId === viewerId },
      canMarkHelpful: viewerId === postAuthorId && r.authorId !== viewerId,
    }));
  }

  async list(viewerId: string, postId: string) {
    const post = await this.posts.visibleRow(viewerId, postId);
    const hidden = await hiddenAuthorIds(this.prisma, viewerId);
    const ids = await this.prisma.reply.findMany({
      where: { postId, authorId: { notIn: hidden } },
      orderBy: { createdAt: 'asc' },
      select: { id: true },
      take: 500,
    });
    return { items: await this.dto(ids.map((i) => i.id), viewerId, post.authorId) };
  }

  async create(viewerId: string, postId: string, textRaw: string) {
    const post = await this.posts.visibleRow(viewerId, postId);
    const text = textRaw.trim();
    if (!text) throw new BadRequestException('Write a reply first.');
    if (text.length > RULES.reply.textMax) {
      throw new BadRequestException(`Replies can be up to ${RULES.reply.textMax} characters.`);
    }
    const reply = await this.prisma.reply.create({ data: { postId, authorId: viewerId, text } });
    if (post.authorId !== viewerId) this.realtime.toUser(post.authorId, 'activity:new');
    return (await this.dto([reply.id], viewerId, post.authorId))[0];
  }

  async remove(viewerId: string, replyId: string) {
    const reply = await this.prisma.reply.findUnique({ where: { id: replyId } });
    if (!reply) throw new NotFoundException();
    if (reply.authorId !== viewerId) throw new ForbiddenException('Only the author can delete a reply');
    await this.prisma.reply.delete({ where: { id: replyId } });
    return { ok: true };
  }

  private async loadForAuthor(viewerId: string, replyId: string) {
    const reply = await this.prisma.reply.findUnique({
      where: { id: replyId },
      include: { post: { select: { authorId: true, intent: true, deletedAt: true } } },
    });
    if (!reply || reply.post.deletedAt) throw new NotFoundException();
    if (reply.post.authorId !== viewerId) throw new ForbiddenException('Only the post’s author can do that');
    if (reply.post.intent !== 'ADVICE') throw new BadRequestException('Helpful marks are for advice posts.');
    if (reply.authorId === viewerId) throw new BadRequestException('You can’t mark your own reply.');
    return reply;
  }

  async setHelpful(viewerId: string, replyId: string, helpful: boolean) {
    const reply = await this.loadForAuthor(viewerId, replyId);
    await this.prisma.reply.update({
      where: { id: replyId },
      data: { helpfulAt: helpful ? (reply.helpfulAt ?? new Date()) : null },
    });
    if (helpful && !reply.helpfulAt) this.realtime.toUser(reply.authorId, 'activity:new');
    return { helpful };
  }

  async setLike(viewerId: string, replyId: string, liked: boolean) {
    const reply = await this.prisma.reply.findUnique({
      where: { id: replyId },
      select: { id: true, postId: true, authorId: true },
    });
    if (!reply) throw new NotFoundException();
    const post = await this.posts.visibleRow(viewerId, reply.postId);
    if (liked) {
      await this.prisma.replyLike.upsert({
        where: { userId_replyId: { userId: viewerId, replyId } },
        create: { userId: viewerId, replyId },
        update: {},
      });
      if (reply.authorId !== viewerId) this.realtime.toUser(reply.authorId, 'activity:new');
    } else {
      await this.prisma.replyLike.deleteMany({ where: { userId: viewerId, replyId } });
    }
    const likes = await this.prisma.replyLike.count({ where: { replyId } });
    void post;
    return { liked, likes };
  }
}
