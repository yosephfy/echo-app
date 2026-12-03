import {
  BadRequestException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Intent, Prisma } from '@prisma/client';
import { hiddenAuthorIds } from '../common/visibility';
import { isValidMood, normalizeMood, RULES } from '../common/rules';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';

export type PostDto = {
  id: string;
  text: string;
  mood: string;
  intent: Intent | null;
  hashtags: string[];
  images: { id: string; position: number; width: number; height: number; placeholder: string | null; url: string; thumbUrl: string }[];
  author: { id: string; handle: string; avatarId: string };
  createdAt: Date;
  counts: { likes: number; dislikes: number; caps: number; replies: number; saves: number };
  me: { reaction: 'LIKE' | 'DISLIKE' | null; capped: boolean; saved: boolean; isAuthor: boolean; report: { reason: string | null } | null };
};

const include = {
  author: { select: { id: true, handle: true, avatarId: true } },
  images: { orderBy: { position: 'asc' as const } },
  hashtags: { select: { hashtag: { select: { slug: true } } } },
} satisfies Prisma.PostInclude;

type PostRow = Prisma.PostGetPayload<{ include: typeof include }>;

export function extractHashtags(text: string): string[] {
  const found = new Set<string>();
  for (const m of text.matchAll(/(?:^|[\s(])#([\p{L}\p{N}_]{1,40})/gu)) {
    found.add(m[1].toLowerCase());
  }
  return [...found];
}

@Injectable()
export class PostsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  /** Adds counts, the viewer's own state and photo URLs to a page of posts. */
  async hydrate(rows: PostRow[], viewerId: string): Promise<PostDto[]> {
    if (!rows.length) return [];
    const ids = rows.map((r) => r.id);
    const [reacts, caps, replies, saves, mineReact, mineCap, mineSave, mineReport] = await Promise.all([
      this.prisma.reaction.groupBy({ by: ['postId', 'type'], where: { postId: { in: ids } }, _count: { _all: true } }),
      this.prisma.cap.groupBy({ by: ['postId'], where: { postId: { in: ids } }, _count: { _all: true } }),
      this.prisma.reply.groupBy({ by: ['postId'], where: { postId: { in: ids } }, _count: { _all: true } }),
      this.prisma.savedPost.groupBy({ by: ['postId'], where: { postId: { in: ids } }, _count: { _all: true } }),
      this.prisma.reaction.findMany({ where: { postId: { in: ids }, userId: viewerId }, select: { postId: true, type: true } }),
      this.prisma.cap.findMany({ where: { postId: { in: ids }, userId: viewerId }, select: { postId: true } }),
      this.prisma.savedPost.findMany({ where: { postId: { in: ids }, userId: viewerId }, select: { postId: true } }),
      this.prisma.report.findMany({ where: { postId: { in: ids }, userId: viewerId }, select: { postId: true, reason: true } }),
    ]);
    const count = (list: { postId: string; _count: { _all: number } }[], id: string) =>
      list.find((c) => c.postId === id)?._count._all ?? 0;
    const reactCount = (id: string, type: string) =>
      reacts.find((c) => c.postId === id && c.type === type)?._count._all ?? 0;
    const out: PostDto[] = [];
    for (const r of rows) {
      const images = await Promise.all(
        r.images.map(async (im) => ({
          id: im.id,
          position: im.position,
          width: im.width,
          height: im.height,
          placeholder: im.placeholder,
          ...(await this.storage.photoUrls(im.key)),
        })),
      );
      out.push({
        id: r.id,
        text: r.text,
        mood: r.mood,
        intent: r.intent,
        hashtags: r.hashtags.map((h) => h.hashtag.slug),
        images,
        author: r.author,
        createdAt: r.createdAt,
        counts: {
          likes: reactCount(r.id, 'LIKE'),
          dislikes: reactCount(r.id, 'DISLIKE'),
          caps: count(caps, r.id),
          replies: count(replies, r.id),
          saves: count(saves, r.id),
        },
        me: {
          reaction: mineReact.find((m) => m.postId === r.id)?.type ?? null,
          capped: mineCap.some((m) => m.postId === r.id),
          saved: mineSave.some((m) => m.postId === r.id),
          isAuthor: r.authorId === viewerId,
          // Only the reader's own report, so the app can show it was already sent.
          report: (() => { const m = mineReport.find((x) => x.postId === r.id); return m ? { reason: m.reason } : null; })(),
        },
      });
    }
    return out;
  }

  async page(where: Prisma.PostWhereInput, viewerId: string, page: number, limit: number) {
    const rows = await this.prisma.post.findMany({
      where: { deletedAt: null, ...where },
      include,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit + 1,
    });
    return {
      items: await this.hydrate(rows.slice(0, limit), viewerId),
      page,
      hasMore: rows.length > limit,
    };
  }

  async feed(viewerId: string, page: number, limit: number) {
    const hidden = await hiddenAuthorIds(this.prisma, viewerId);
    return this.page({ authorId: { notIn: hidden } }, viewerId, page, limit);
  }

  /** Placeholder ranking: replies x3 + saves x2 + Likes over the last 48 hours. */
  async popular(viewerId: string, page: number, limit: number) {
    const hidden = await hiddenAuthorIds(this.prisma, viewerId);
    const exclude = hidden.length
      ? Prisma.sql`AND p."authorId" NOT IN (${Prisma.join(hidden.map((h) => Prisma.sql`${h}::uuid`))})`
      : Prisma.empty;
    const ids = await this.prisma.$queryRaw<{ id: string }[]>`
      SELECT p.id FROM "Post" p
      WHERE p."deletedAt" IS NULL
        AND p."createdAt" > now() - make_interval(hours => ${RULES.popularWindowHours}::int)
        ${exclude}
      ORDER BY (
        3 * (SELECT count(*) FROM "Reply" r WHERE r."postId" = p.id)
        + 2 * (SELECT count(*) FROM "SavedPost" s WHERE s."postId" = p.id)
        + (SELECT count(*) FROM "Reaction" x WHERE x."postId" = p.id AND x.type = 'LIKE')
      ) DESC, p."createdAt" DESC
      LIMIT ${limit + 1} OFFSET ${(page - 1) * limit}`;
    const rows = await this.prisma.post.findMany({
      where: { id: { in: ids.map((i) => i.id) } },
      include,
    });
    const order = new Map(ids.map((i, n) => [i.id, n]));
    rows.sort((a, b) => order.get(a.id)! - order.get(b.id)!);
    return {
      items: await this.hydrate(rows.slice(0, limit), viewerId),
      page,
      hasMore: ids.length > limit,
    };
  }

  mine(viewerId: string, page: number, limit: number) {
    return this.page({ authorId: viewerId }, viewerId, page, limit);
  }

  async byAuthorHandle(viewerId: string, handle: string, page: number, limit: number) {
    const author = await this.prisma.user.findUnique({ where: { handle }, select: { id: true } });
    if (!author) throw new NotFoundException();
    const hidden = await hiddenAuthorIds(this.prisma, viewerId);
    if (author.id !== viewerId && hidden.includes(author.id)) throw new NotFoundException();
    return this.page({ authorId: author.id }, viewerId, page, limit);
  }

  /** One visible post, or 404 when it is deleted or hidden from the viewer. */
  async visibleRow(viewerId: string, id: string) {
    const row = await this.prisma.post.findFirst({ where: { id, deletedAt: null }, include });
    if (!row) throw new NotFoundException('This post isn’t available');
    if (row.authorId !== viewerId) {
      const hidden = await hiddenAuthorIds(this.prisma, viewerId);
      if (hidden.includes(row.authorId)) throw new NotFoundException('This post isn’t available');
    }
    return row;
  }

  async find(viewerId: string, id: string) {
    const row = await this.visibleRow(viewerId, id);
    return (await this.hydrate([row], viewerId))[0];
  }

  async cooldown(userId: string) {
    const last = await this.prisma.post.findFirst({
      where: { authorId: userId },
      orderBy: { createdAt: 'desc' },
      select: { createdAt: true },
    });
    const opensAt = last ? new Date(last.createdAt.getTime() + RULES.cooldownHours * 3_600_000) : null;
    const seconds = opensAt ? Math.max(0, Math.ceil((opensAt.getTime() - Date.now()) / 1000)) : 0;
    return {
      canPost: seconds === 0,
      retryAfterSeconds: seconds,
      nextPostAt: seconds > 0 ? opensAt : null,
      lastPostAt: last?.createdAt ?? null,
    };
  }

  async create(
    userId: string,
    dto: { text?: string; mood: string; intent?: Intent | null; photoKeys?: string[] },
  ) {
    const text = (dto.text ?? '').trim();
    const photoKeys = dto.photoKeys ?? [];
    if (!isValidMood(dto.mood ?? '')) {
      throw new BadRequestException({
        statusCode: 400,
        code: 'MOOD_INVALID',
        message: `Use one word of ${RULES.mood.min} to ${RULES.mood.max} letters.`,
      });
    }
    if (photoKeys.length > RULES.post.photosMax) {
      throw new BadRequestException({ statusCode: 400, code: 'TOO_MANY_PHOTOS', message: `You can add up to ${RULES.post.photosMax} photos.` });
    }
    if (!text && !photoKeys.length) {
      throw new BadRequestException({ statusCode: 400, code: 'EMPTY_POST', message: 'Write something or add a photo.' });
    }
    if (text.length > RULES.post.textMax) {
      throw new BadRequestException({ statusCode: 400, code: 'TEXT_TOO_LONG', message: `Posts can be up to ${RULES.post.textMax} characters.` });
    }
    const tags = extractHashtags(text);
    if (tags.length > RULES.post.hashtagsMax) {
      throw new BadRequestException({ statusCode: 400, code: 'TOO_MANY_HASHTAGS', message: `Use up to ${RULES.post.hashtagsMax} hashtags.` });
    }

    const post = await this.prisma.$transaction(async (tx) => {
      // Lock the author's row so two requests cannot both pass the cooldown check.
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId}::uuid FOR UPDATE`;
      const last = await tx.post.findFirst({
        where: { authorId: userId },
        orderBy: { createdAt: 'desc' },
        select: { createdAt: true },
      });
      if (last) {
        const opensAt = last.createdAt.getTime() + RULES.cooldownHours * 3_600_000;
        const remaining = Math.ceil((opensAt - Date.now()) / 1000);
        if (remaining > 0) {
          throw new HttpException(
            {
              statusCode: 429,
              code: 'COOLDOWN',
              message: 'Your next post isn’t open yet.',
              retryAfterSeconds: remaining,
              nextPostAt: new Date(opensAt),
            },
            HttpStatus.TOO_MANY_REQUESTS,
          );
        }
      }
      const claimed = await this.storage.claimPostPhotos(userId, photoKeys, tx);
      const hashtagRows: { id: string; slug: string }[] = [];
      for (const slug of tags) {
        hashtagRows.push(await tx.hashtag.upsert({ where: { slug }, create: { slug }, update: {} }));
      }
      const created = await tx.post.create({
        data: {
          authorId: userId,
          text,
          mood: normalizeMood(dto.mood),
          intent: dto.intent ?? null,
          images: {
            create: claimed.map((u, i) => ({
              key: u.key,
              position: i + 1,
              width: u.width!,
              height: u.height!,
              placeholder: u.placeholder,
            })),
          },
          hashtags: { create: hashtagRows.map((h) => ({ hashtagId: h.id })) },
        },
        include,
      });
      await this.storage.markAttached(photoKeys, tx);
      return created;
    });
    return (await this.hydrate([post], userId))[0];
  }

  async remove(userId: string, id: string) {
    const post = await this.prisma.post.findFirst({ where: { id, deletedAt: null }, select: { authorId: true } });
    if (!post) throw new NotFoundException();
    if (post.authorId !== userId) throw new ForbiddenException('Only the author can delete a post');
    return this.erase(id);
  }

  /** Same removal as the author's own delete (the author's 24-hour wait is kept), without the owner check. For admin commands. */
  async removeAsAdmin(id: string) {
    const post = await this.prisma.post.findFirst({ where: { id, deletedAt: null }, select: { id: true } });
    if (!post) throw new NotFoundException();
    return this.erase(id);
  }

  private async erase(id: string) {
    const images = await this.prisma.postImage.findMany({ where: { postId: id }, select: { key: true } });
    await this.prisma.$transaction([
      this.prisma.post.update({ where: { id }, data: { text: '', deletedAt: new Date() } }),
      this.prisma.postImage.deleteMany({ where: { postId: id } }),
      this.prisma.postHashtag.deleteMany({ where: { postId: id } }),
      this.prisma.reply.deleteMany({ where: { postId: id } }),
      this.prisma.reaction.deleteMany({ where: { postId: id } }),
      this.prisma.cap.deleteMany({ where: { postId: id } }),
      this.prisma.savedPost.deleteMany({ where: { postId: id } }),
    ]);
    await this.storage.deletePostPhotos(images.map((i) => i.key));
    return { ok: true };
  }
}

export { include as postInclude };
