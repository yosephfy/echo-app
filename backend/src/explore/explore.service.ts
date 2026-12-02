import { BadRequestException, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { hiddenAuthorIds } from '../common/visibility';
import { normalizeMood } from '../common/rules';
import { PostsService, postInclude } from '../posts/posts.service';
import { PrismaService } from '../prisma/prisma.service';
import { UsersService } from '../users/users.service';

@Injectable()
export class ExploreService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly posts: PostsService,
    private readonly users: UsersService,
  ) {}

  /** Starting points for an empty search: what people have been writing lately. */
  async suggestions(viewerId: string) {
    const since = new Date(Date.now() - 14 * 86_400_000);
    const hidden = await hiddenAuthorIds(this.prisma, viewerId);
    const moods = await this.prisma.post.groupBy({
      by: ['mood'],
      where: { deletedAt: null, createdAt: { gt: since }, authorId: { notIn: hidden } },
      _count: { _all: true },
      orderBy: [{ _count: { mood: 'desc' } }, { mood: 'asc' }],
      take: 12,
    });
    const tags = await this.prisma.hashtag.findMany({
      where: { posts: { some: { post: { deletedAt: null, createdAt: { gt: since } } } } },
      select: { slug: true, _count: { select: { posts: true } } },
      orderBy: { posts: { _count: 'desc' } },
      take: 12,
    });
    return {
      moods: moods.map((m) => ({ word: m.mood, count: m._count._all })),
      hashtags: tags.map((t) => ({ slug: t.slug, count: t._count.posts })),
    };
  }

  async search(viewerId: string, qRaw: string) {
    const q = qRaw.trim();
    if (!q) return { moods: [], hashtags: [], people: [], posts: [] };
    const hidden = await hiddenAuthorIds(this.prisma, viewerId);
    const term = q.replace(/^#/, '').toLowerCase();
    const [moods, tags, people] = await Promise.all([
      this.prisma.post.groupBy({
        by: ['mood'],
        where: { deletedAt: null, mood: { startsWith: term }, authorId: { notIn: hidden } },
        _count: { _all: true },
        orderBy: [{ _count: { mood: 'desc' } }, { mood: 'asc' }],
        take: 5,
      }),
      this.prisma.hashtag.findMany({
        where: { slug: { startsWith: term }, posts: { some: { post: { deletedAt: null } } } },
        select: { slug: true, _count: { select: { posts: true } } },
        orderBy: { posts: { _count: 'desc' } },
        take: 5,
      }),
      q.startsWith('#') ? Promise.resolve([]) : this.users.search(viewerId, q),
    ]);
    let postItems: Awaited<ReturnType<PostsService['hydrate']>> = [];
    if (!q.startsWith('#')) {
      const exclude = hidden.length
        ? Prisma.sql`AND p."authorId" NOT IN (${Prisma.join(hidden.map((h) => Prisma.sql`${h}::uuid`))})`
        : Prisma.empty;
      const ids = await this.prisma.$queryRaw<{ id: string }[]>`
        SELECT p.id FROM "Post" p
        WHERE p."deletedAt" IS NULL ${exclude}
          AND to_tsvector('simple', p."text") @@ websearch_to_tsquery('simple', ${q})
        ORDER BY p."createdAt" DESC LIMIT 20`;
      const rows = await this.prisma.post.findMany({
        where: { id: { in: ids.map((i) => i.id) } },
        include: postInclude,
        orderBy: { createdAt: 'desc' },
      });
      postItems = await this.posts.hydrate(rows, viewerId);
    }
    return {
      moods: moods.map((m) => ({ word: m.mood, count: m._count._all })),
      hashtags: tags.map((t) => ({ slug: t.slug, count: t._count.posts })),
      people: people.slice(0, 5),
      posts: postItems,
    };
  }

  async moodPosts(viewerId: string, wordRaw: string, page: number, limit: number) {
    const word = normalizeMood(wordRaw);
    if (!/^\p{L}{1,40}$/u.test(word)) throw new BadRequestException('Not a mood word');
    const hidden = await hiddenAuthorIds(this.prisma, viewerId);
    const where = { mood: word, authorId: { notIn: hidden } };
    const [count, result] = await Promise.all([
      this.prisma.post.count({ where: { deletedAt: null, ...where } }),
      this.posts.page(where, viewerId, page, limit),
    ]);
    return { word, count, ...result };
  }

  async hashtagPosts(viewerId: string, slugRaw: string, page: number, limit: number) {
    const slug = slugRaw.replace(/^#/, '').toLowerCase();
    const hidden = await hiddenAuthorIds(this.prisma, viewerId);
    const where = { authorId: { notIn: hidden }, hashtags: { some: { hashtag: { slug } } } };
    const [count, result] = await Promise.all([
      this.prisma.post.count({ where: { deletedAt: null, ...where } }),
      this.posts.page(where, viewerId, page, limit),
    ]);
    return { slug, count, ...result };
  }
}
