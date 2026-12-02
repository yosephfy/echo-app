import { Controller, Get, Injectable, Module, Post, Query, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { boundedInteger } from '../common/pagination';
import { hiddenAuthorIds } from '../common/visibility';
import { PrismaService } from '../prisma/prisma.service';

const WINDOW_MS = 90 * 86_400_000;

export type ActivityItem = {
  id: string;
  type: 'reply' | 'helpful' | 'likes';
  at: Date;
  isNew: boolean;
  actor?: { handle: string; avatarId: string };
  count?: number;
  target: 'post' | 'reply';
  postId: string;
  replyId?: string;
  snippet: string;
};

@Injectable()
export class ActivityService {
  constructor(private readonly prisma: PrismaService) {}

  private snippet(text: string) {
    return text.length > 140 ? `${text.slice(0, 137)}…` : text;
  }

  private async collect(userId: string): Promise<{ items: ActivityItem[]; seen: Date }> {
    const me = await this.prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { activitySeenAt: true } });
    const seen = me.activitySeenAt;
    const since = new Date(Date.now() - WINDOW_MS);
    const hidden = await hiddenAuthorIds(this.prisma, userId);
    const items: ActivityItem[] = [];

    const replies = await this.prisma.reply.findMany({
      where: {
        createdAt: { gt: since },
        authorId: { notIn: [userId, ...hidden] },
        post: { authorId: userId, deletedAt: null },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: { author: { select: { handle: true, avatarId: true } } },
    });
    for (const r of replies) {
      items.push({
        id: `reply:${r.id}`, type: 'reply', at: r.createdAt, isNew: r.createdAt > seen,
        actor: r.author, target: 'post', postId: r.postId, replyId: r.id, snippet: this.snippet(r.text),
      });
    }

    const helpful = await this.prisma.reply.findMany({
      where: { authorId: userId, helpfulAt: { gt: since }, post: { deletedAt: null } },
      orderBy: { helpfulAt: 'desc' },
      take: 100,
      include: { post: { select: { id: true, author: { select: { handle: true, avatarId: true } } } } },
    });
    for (const r of helpful) {
      items.push({
        id: `helpful:${r.id}`, type: 'helpful', at: r.helpfulAt!, isNew: r.helpfulAt! > seen,
        actor: r.post.author, target: 'reply', postId: r.postId, replyId: r.id, snippet: this.snippet(r.text),
      });
    }

    const postLikes = await this.prisma.reaction.groupBy({
      by: ['postId'],
      where: { type: 'LIKE', userId: { notIn: [userId, ...hidden] }, createdAt: { gt: since }, post: { authorId: userId, deletedAt: null } },
      _count: { _all: true },
      _max: { createdAt: true },
      orderBy: { _max: { createdAt: 'desc' } },
      take: 100,
    });
    if (postLikes.length) {
      const posts = await this.prisma.post.findMany({
        where: { id: { in: postLikes.map((l) => l.postId) } },
        select: { id: true, text: true, mood: true },
      });
      for (const l of postLikes) {
        const p = posts.find((x) => x.id === l.postId)!;
        items.push({
          id: `likes:post:${l.postId}`, type: 'likes', at: l._max.createdAt!, isNew: l._max.createdAt! > seen,
          count: l._count._all, target: 'post', postId: l.postId, snippet: this.snippet(p.text || p.mood),
        });
      }
    }

    const replyLikes = await this.prisma.replyLike.groupBy({
      by: ['replyId'],
      where: { userId: { notIn: [userId, ...hidden] }, createdAt: { gt: since }, reply: { authorId: userId, post: { deletedAt: null } } },
      _count: { _all: true },
      _max: { createdAt: true },
      orderBy: { _max: { createdAt: 'desc' } },
      take: 100,
    });
    if (replyLikes.length) {
      const rs = await this.prisma.reply.findMany({
        where: { id: { in: replyLikes.map((l) => l.replyId) } },
        select: { id: true, postId: true, text: true },
      });
      for (const l of replyLikes) {
        const r = rs.find((x) => x.id === l.replyId)!;
        items.push({
          id: `likes:reply:${l.replyId}`, type: 'likes', at: l._max.createdAt!, isNew: l._max.createdAt! > seen,
          count: l._count._all, target: 'reply', postId: r.postId, replyId: r.id, snippet: this.snippet(r.text),
        });
      }
    }
    items.sort((a, b) => b.at.getTime() - a.at.getTime());
    return { items, seen };
  }

  async list(userId: string, page: number, limit: number) {
    const { items } = await this.collect(userId);
    const slice = items.slice((page - 1) * limit, page * limit);
    return { items: slice, page, hasMore: items.length > page * limit };
  }

  async count(userId: string) {
    const { items } = await this.collect(userId);
    return { count: items.filter((i) => i.isNew).length };
  }

  async markSeen(userId: string) {
    await this.prisma.user.update({ where: { id: userId }, data: { activitySeenAt: new Date() } });
    return { ok: true };
  }
}

@UseGuards(JwtAuthGuard)
@Controller('activity')
export class ActivityController {
  constructor(private readonly activity: ActivityService) {}

  @Get()
  list(@Req() req: any, @Query('page') page?: string, @Query('limit') limit?: string) {
    return this.activity.list(req.user.userId, boundedInteger(page, 1, 100), boundedInteger(limit, 30, 50));
  }

  @Get('count')
  count(@Req() req: any) {
    return this.activity.count(req.user.userId);
  }

  @Post('seen')
  seen(@Req() req: any) {
    return this.activity.markSeen(req.user.userId);
  }
}

@Module({ controllers: [ActivityController], providers: [ActivityService] })
export class ActivityModule {}
