import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ReactionType } from '@prisma/client';
import { PostsService, postInclude } from '../posts/posts.service';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimeService } from '../realtime/realtime.service';

@Injectable()
export class EngagementService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly posts: PostsService,
    private readonly realtime: RealtimeService,
  ) {}

  private async counts(postId: string, viewerId: string) {
    return (await this.posts.find(viewerId, postId)).counts;
  }

  /** Sets Like or Dislike. Sending the same type again, or null, clears it. */
  async setReaction(userId: string, postId: string, type: ReactionType | null) {
    const post = await this.posts.visibleRow(userId, postId);
    const existing = await this.prisma.reaction.findUnique({
      where: { userId_postId: { userId, postId } },
    });
    if (!type || existing?.type === type) {
      if (existing) await this.prisma.reaction.delete({ where: { id: existing.id } });
    } else {
      await this.prisma.reaction.upsert({
        where: { userId_postId: { userId, postId } },
        create: { userId, postId, type },
        update: { type },
      });
      if (type === 'LIKE' && post.authorId !== userId) {
        this.realtime.toUser(post.authorId, 'activity:new');
      }
    }
    const now = await this.prisma.reaction.findUnique({ where: { userId_postId: { userId, postId } } });
    return { reaction: now?.type ?? null, counts: await this.counts(postId, userId) };
  }

  async toggleCap(userId: string, postId: string) {
    await this.posts.visibleRow(userId, postId);
    const existing = await this.prisma.cap.findUnique({ where: { userId_postId: { userId, postId } } });
    if (existing) await this.prisma.cap.delete({ where: { id: existing.id } });
    else await this.prisma.cap.create({ data: { userId, postId } });
    return { capped: !existing, counts: await this.counts(postId, userId) };
  }

  async save(userId: string, postId: string) {
    await this.posts.visibleRow(userId, postId);
    await this.prisma.savedPost.upsert({
      where: { userId_postId: { userId, postId } },
      create: { userId, postId },
      update: {},
    });
    return { saved: true };
  }

  async unsave(userId: string, postId: string) {
    await this.prisma.savedPost.deleteMany({ where: { userId, postId } });
    return { saved: false };
  }

  async listSaved(userId: string, page: number, limit: number) {
    const hiddenRows = await this.prisma.userRelation.findMany({
      where: { OR: [{ actorId: userId }, { targetId: userId, kind: 'BLOCK' }] },
      select: { actorId: true, targetId: true },
    });
    const hidden = hiddenRows.map((r) => (r.actorId === userId ? r.targetId : r.actorId));
    const rows = await this.prisma.savedPost.findMany({
      where: { userId, post: { deletedAt: null, authorId: { notIn: hidden } } },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit + 1,
      include: { post: { include: postInclude } },
    });
    return {
      items: await this.posts.hydrate(rows.slice(0, limit).map((r) => r.post), userId),
      page,
      hasMore: rows.length > limit,
    };
  }

  assertReaction(value: unknown): ReactionType | null {
    if (value === null || value === undefined) return null;
    if (value === 'LIKE' || value === 'DISLIKE') return value;
    throw new BadRequestException('Reaction must be LIKE, DISLIKE or null');
  }

  notFound(): never {
    throw new NotFoundException();
  }
}
