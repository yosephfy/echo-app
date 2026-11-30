import {
  Injectable,
  BadRequestException,
  ForbiddenException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { DataSource, EntityManager, In, Repository } from 'typeorm';
import { Secret, SecretStatus } from './secret.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { User } from 'src/users/user.entity';
import { Mood } from 'src/moods/mood.entity';
import { Tag } from 'src/tags/tag.entity';
import { Reaction } from 'src/reactions/reaction.entity';
import { Streak } from 'src/streaks/streak.entity';
import { toSecretItemDto, SecretItemDto } from './dtos/secret-item.dto';

const COOLDOWN_SECONDS = 24 * 60 * 60; // 24h

@Injectable()
export class SecretsService {
  private readonly logger = new Logger(SecretsService.name);

  constructor(
    @InjectRepository(Secret)
    private secretsRepo: Repository<Secret>,
    @InjectRepository(Reaction)
    private reactionsRepo: Repository<Reaction>,
    @InjectRepository(Streak)
    private streaksRepo: Repository<Streak>,
    private dataSource: DataSource,
    @InjectRepository(Mood) private moodRepo: Repository<Mood>,
    @InjectRepository(Tag) private tagRepo: Repository<Tag>,
  ) {}

  /** Attempt to create a secret for a user, enforcing 24h cooldown */
  async createSecret(
    userId: string,
    text: string,
    moods?: string[],
    tags?: string[],
  ): Promise<Secret> {
    if (typeof text !== 'string' || !text.trim() || text.length > 2000) {
      throw new BadRequestException('Post must contain 1 to 2000 characters');
    }
    const ttl = await this.getCooldownSeconds(userId);

    if (ttl > 0) {
      throw new ForbiddenException(
        `Cooldown active. Try again in ${ttl} seconds.`,
      );
    }

    // Normalize input arrays
    const normMoods = Array.isArray(moods)
      ? Array.from(
          new Set(moods.map((m) => m.trim().toLowerCase()).filter(Boolean)),
        )
      : [];
    // Build tag set from provided tags and auto-extracted hashtags from text
    const providedTags: string[] = Array.isArray(tags)
      ? tags
          .map((t) => this.normalizeTag(t))
          .filter((v): v is string => typeof v === 'string' && v.length > 0)
      : [];
    const extractedTags = this.extractTagsFromText(text);
    const normTags: string[] = Array.from(
      new Set([...providedTags, ...extractedTags]),
    ).slice(0, 5);

    // Lock the user row so concurrent requests cannot both pass the cooldown check.
    const saved = await this.dataSource.transaction(async (manager) => {
      await manager
        .getRepository(User)
        .createQueryBuilder('user')
        .setLock('pessimistic_write')
        .where('user.id = :userId', { userId })
        .getOneOrFail();

      const latest = await manager.getRepository(Secret).findOne({
        where: { userId },
        order: { createdAt: 'DESC' },
      });
      const remaining = this.remainingCooldownSeconds(latest?.createdAt);
      if (remaining > 0) {
        throw new ForbiddenException(
          `Cooldown active. Try again in ${remaining} seconds.`,
        );
      }
      const moodEntities = normMoods.length
        ? await manager.getRepository(Mood).find({ where: { code: In(normMoods), active: true } })
        : [];
      const tagEntities: Tag[] = [];
      for (const slug of normTags) {
        await manager.getRepository(Tag).createQueryBuilder()
          .insert().values({ slug, raw: slug, usageCount: 0 })
          .orIgnore().execute();
        await manager.getRepository(Tag).createQueryBuilder()
          .update().set({ usageCount: () => '"usageCount" + 1' })
          .where('slug = :slug', { slug }).execute();
        tagEntities.push((await manager.getRepository(Tag).findOneByOrFail({ slug })));
      }
      const secret = manager.getRepository(Secret).create({
        userId, text, status: SecretStatus.PUBLISHED,
        moods: moodEntities, tags: tagEntities,
      });
      const inserted = await manager.getRepository(Secret).save(secret);
      await this.updateStreak(userId, manager);
      return inserted;
    });

    // now reload with author relation
    const full = await this.secretsRepo.findOne({
      where: { id: saved.id },
      relations: ['author', 'moods', 'tags'],
    });

    // full should never be null here
    return full!;
  }

  async getCooldownSeconds(userId: string): Promise<number> {
    const latest = await this.secretsRepo.findOne({
      where: { userId },
      order: { createdAt: 'DESC' },
    });
    return this.remainingCooldownSeconds(latest?.createdAt);
  }

  private remainingCooldownSeconds(createdAt?: Date): number {
    if (!createdAt) return 0;
    return Math.max(
      0,
      Math.ceil(
        (new Date(createdAt).getTime() + COOLDOWN_SECONDS * 1000 - Date.now()) /
          1000,
      ),
    );
  }

  /** Returns the cooldown start, total duration, and seconds remaining */
  async getCooldownInfo(userId: string): Promise<{
    start: string | null;
    duration: number;
    remaining: number;
  }> {
    const latest = await this.secretsRepo.findOne({
      where: { userId },
      order: { createdAt: 'DESC' },
    });
    const remaining = this.remainingCooldownSeconds(latest?.createdAt);
    return {
      start: latest?.createdAt?.toISOString() ?? null,
      duration: COOLDOWN_SECONDS,
      remaining,
    };
  }

  /** Get trending secrets based on recent engagement (reactions + replies) */
  async getTrending(userId: string, limit: number, hours: number, page = 1) {
    const hoursAgo = new Date(Date.now() - hours * 60 * 60 * 1000);
    const qb = this.secretsRepo
      .createQueryBuilder('s')
      .leftJoin('s.reactions', 'r', 'r.createdAt >= :hoursAgo', { hoursAgo })
      .leftJoin('s.replies', 'rep', 'rep.createdAt >= :hoursAgo', { hoursAgo })
      .where('s.status = :published', { published: SecretStatus.PUBLISHED })
      .select('s.id', 'id')
      .addSelect('COUNT(DISTINCT r.id) + COUNT(DISTINCT rep.id)', 'score')
      .groupBy('s.id');

    // total distinct secrets with any engagement in window
    const totalRes = await qb
      .clone()
      .getRawMany<{ id: string; score: string }>();
    const total = totalRes.length;

    // Step 1: find top secret IDs by recent engagement (reactions + replies)
    const raw = await qb
      .orderBy('score', 'DESC')
      .addOrderBy('s.createdAt', 'DESC')
      .offset((page - 1) * limit)
      .limit(limit)
      .getRawMany<{ id: string; score: string }>();

    const ids = raw.map((r) => r.id);
    if (ids.length === 0) {
      return { items: [], hours, limit, page, total };
    }

    // Step 2: load full entities with relations and preserve trending order
    const entities = await this.secretsRepo.find({
      where: { id: In(ids) },
      relations: ['author', 'moods', 'tags'],
    });
    const order = new Map(ids.map((id, idx) => [id, idx] as const));
    entities.sort((a, b) => order.get(a.id)! - order.get(b.id)!);

    // Filter out secrets with no author
    const filtered = entities.filter((s) => s.author !== null);

    // reactionsCount per secret
    const counts = await this.reactionsRepo
      .createQueryBuilder('r')
      .select('r.secretId', 'secretId')
      .addSelect('COUNT(1)', 'cnt')
      .where('r.secretId IN (:...ids)', { ids })
      .groupBy('r.secretId')
      .getRawMany<{ secretId: string; cnt: string }>();
    const byId = new Map(counts.map((c) => [c.secretId, Number(c.cnt)]));

    return {
      items: filtered.map((s) => ({
        id: s.id,
        text: s.text,
        moods: s.moods?.map((m) => ({ code: m.code, label: m.label })) || [],
        tags: s.tags?.map((t) => t.slug) || [],
        status: s.status,
        createdAt: s.createdAt,
        author: {
          id: s.author.id,
          handle: s.author.handle,
          avatarUrl: s.author.avatarUrl,
        },
        reactionsCount: byId.get(s.id) ?? 0,
      })),
      hours,
      limit,
      page,
      total,
    };
  }

  // backend/src/secrets/secrets.service.ts

  async getFeed(
    userId: string,
    page: number,
    limit: number,
    moods?: string[],
    tags?: string[],
    searchQuery?: string,
  ) {
    const q = this.secretsRepo
      .createQueryBuilder('s')
      .leftJoinAndSelect('s.author', 'author')
      .leftJoinAndSelect('s.moods', 'm')
      .leftJoinAndSelect('s.tags', 'tg')
      .where('s.status = :published', { published: SecretStatus.PUBLISHED })
      .orderBy('s.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    if (moods && moods.length) {
      q.andWhere('m.code IN (:...moods)', { moods });
    }
    if (tags && tags.length) {
      q.andWhere('tg.slug IN (:...tags)', {
        tags: tags.map((t) => this.normalizeTag(t)),
      });
    }
    if (searchQuery && searchQuery.trim()) {
      q.andWhere('s.text ILIKE :search', {
        search: `%${searchQuery.trim()}%`,
      });
    }
    const total = await q.clone().getCount();

    const items = await q.getMany();

    // OPTION A: Filter out secrets with no author
    const filtered = items.filter((s) => s.author !== null);

    // Fetch reactions count for these items
    const ids = filtered.map((s) => s.id);
    const counts = ids.length
      ? await this.reactionsRepo
          .createQueryBuilder('r')
          .select('r.secretId', 'secretId')
          .addSelect('COUNT(1)', 'cnt')
          .where('r.secretId IN (:...ids)', { ids })
          .groupBy('r.secretId')
          .getRawMany<{ secretId: string; cnt: string }>()
      : [];
    const byId = new Map(counts.map((c) => [c.secretId, Number(c.cnt)]));

    return {
      items: filtered.map((s) => ({
        id: s.id,
        text: s.text,
        moods: s.moods?.map((m) => ({ code: m.code, label: m.label })) || [],
        tags: s.tags?.map((t) => t.slug) || [],
        status: s.status,
        createdAt: s.createdAt,
        author: {
          id: s.author.id,
          handle: s.author.handle,
          avatarUrl: s.author.avatarUrl,
        },
        reactionsCount: byId.get(s.id) ?? 0,
      })),
      total,
      page,
      limit,
    };
  }

  /** Fetch a paginated list of this user’s own secrets */
  async getSecrets(
    userId: string,
    page: number,
    limit: number,
    moods?: string[],
    tags?: string[],
  ) {
    const q = this.secretsRepo
      .createQueryBuilder('s')
      .leftJoinAndSelect('s.author', 'author')
      .leftJoinAndSelect('s.moods', 'm')
      .leftJoinAndSelect('s.tags', 'tg')
      .where('s.userId = :userId', { userId })
      .andWhere('s.status = :published', { published: SecretStatus.PUBLISHED })
      .orderBy('s.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    if (moods && moods.length) {
      q.andWhere('m.code IN (:...moods)', { moods });
    }
    if (tags && tags.length) {
      q.andWhere('tg.slug IN (:...tags)', {
        tags: tags.map((t) => this.normalizeTag(t)),
      });
    }

    const [items, totalCount] = await q.getManyAndCount();

    return {
      items: items.filter((s) => s.author).map((s) => toSecretItemDto(s)),
      total: totalCount,
      page,
      limit,
    };
  }

  /** Batch load secrets by IDs with relations, filtered to visible statuses */
  async getSecretsByIds(ids: string[]): Promise<Secret[]> {
    if (!ids.length) return [];
    const secrets = await this.secretsRepo.find({
      where: {
        id: In(ids),
        status: SecretStatus.PUBLISHED,
      },
      relations: ['author', 'moods', 'tags'],
    });
    return secrets.filter((s) => !!s.author);
  }

  async getSecretById(secretId: string): Promise<Secret | null> {
    return this.secretsRepo.findOne({
      where: { id: secretId, status: SecretStatus.PUBLISHED },
      relations: ['author', 'moods', 'tags'],
    });
  }

  async updateStatus(secretId: string, status: SecretStatus): Promise<void> {
    await this.secretsRepo.update({ id: secretId }, { status });
  }

  /** Ensure the user owns the secret; throws if not */
  private async assertOwner(userId: string, secretId: string): Promise<Secret> {
    const entity = await this.secretsRepo.findOne({ where: { id: secretId } });
    if (!entity) throw new NotFoundException('Secret not found');
    if (entity.status !== SecretStatus.PUBLISHED)
      throw new NotFoundException('Secret not found');
    if (entity.userId !== userId)
      throw new ForbiddenException('Not allowed to modify this secret');
    return entity;
  }

  /** Update text and relations on a secret (owner only) */
  async updateSecret(
    userId: string,
    secretId: string,
    patch: { text?: string; moods?: string[]; tags?: string[] },
  ) {
    const entity = await this.assertOwner(userId, secretId);
    if (patch.text !== undefined && (!patch.text.trim() || patch.text.length > 2000)) {
      throw new BadRequestException('Post must contain 1 to 2000 characters');
    }
    if (typeof patch.text === 'string') {
      await this.secretsRepo.update({ id: secretId }, { text: patch.text });
    }

    // Load current relations to compute diffs safely for many-to-many
    const current = await this.secretsRepo.findOne({
      where: { id: secretId },
      relations: ['moods', 'tags'],
    });

    // Update relations if provided
    if (patch.moods) {
      const norm = Array.from(
        new Set(patch.moods.map((m) => m.trim().toLowerCase()).filter(Boolean)),
      );
      const moodEntities = norm.length
        ? await this.moodRepo.find({ where: { code: In(norm), active: true } })
        : [];
      const newIds = moodEntities.map((m) => m.id);
      const currIds = (current?.moods || []).map((m) => m.id);
      const toAdd = newIds.filter((id) => !currIds.includes(id));
      const toRemove = currIds.filter((id) => !newIds.includes(id));
      const rel = this.secretsRepo
        .createQueryBuilder()
        .relation(Secret, 'moods')
        .of(entity.id);
      if (toAdd.length || toRemove.length) {
        // Prefer addAndRemove when available for atomicity
        // @ts-ignore - method exists at runtime in TypeORM 0.3 for many-to-many
        if (typeof (rel as any).addAndRemove === 'function') {
          await (rel as any).addAndRemove(toAdd, toRemove);
        } else {
          if (toRemove.length) await (rel as any).remove(toRemove);
          if (toAdd.length) await (rel as any).add(toAdd);
        }
      }
    }
    // Update tags: if provided, normalize; otherwise if text changed, extract from text
    if (patch.tags || typeof patch.text === 'string') {
      const provided = Array.isArray(patch.tags)
        ? patch.tags
            .map((t) => this.normalizeTag(t))
            .filter((v): v is string => typeof v === 'string' && v.length > 0)
        : [];
      const extracted =
        typeof patch.text === 'string'
          ? this.extractTagsFromText(patch.text)
          : [];
      const normTags: string[] = Array.from(
        new Set([...(provided.length ? provided : []), ...extracted]),
      ).slice(0, 5);
      const tagEntities: Tag[] = [];
      for (const slug of normTags) {
        let existing = await this.tagRepo.findOne({ where: { slug } });
        if (!existing) {
          existing = this.tagRepo.create({ slug, raw: slug });
          try {
            existing = await this.tagRepo.save(existing);
          } catch (e) {
            const again = await this.tagRepo.findOne({ where: { slug } });
            if (again) existing = again;
            else throw e;
          }
        }
        // Avoid increment on updates to prevent inflation
        tagEntities.push(existing);
      }
      const newIds = tagEntities.map((t) => t.id);
      const currIds = (current?.tags || []).map((t) => t.id);
      const toAdd = newIds.filter((id) => !currIds.includes(id));
      const toRemove = currIds.filter((id) => !newIds.includes(id));
      const rel = this.secretsRepo
        .createQueryBuilder()
        .relation(Secret, 'tags')
        .of(entity.id);
      if (toAdd.length || toRemove.length) {
        // @ts-ignore - method exists at runtime in TypeORM 0.3 for many-to-many
        if (typeof (rel as any).addAndRemove === 'function') {
          await (rel as any).addAndRemove(toAdd, toRemove);
        } else {
          if (toRemove.length) await (rel as any).remove(toRemove);
          if (toAdd.length) await (rel as any).add(toAdd);
        }
      }
    }

    return this.getSecretById(secretId);
  }

  /** Soft-delete: mark as REMOVED and redact text (owner only) */
  async deleteSecret(userId: string, secretId: string) {
    const entity = await this.assertOwner(userId, secretId);
    await this.secretsRepo.update(
      { id: entity.id },
      { status: SecretStatus.REMOVED, text: '[deleted]' },
    );
  }

  private normalizeTag(input: string): string | null {
    if (!input) return null;
    let s = input.trim().toLowerCase();
    if (s.startsWith('#')) s = s.slice(1);
    s = s.replace(/[^a-z0-9_]/g, '');
    if (s.length < 2 || s.length > 32) return null;
    return s;
  }

  private extractTagsFromText(text: string): string[] {
    if (!text) return [];
    const matches = text.match(/#[a-zA-Z0-9_]{2,32}(?![a-zA-Z0-9_])/g) || [];
    const normalized = matches
      .map((m) => this.normalizeTag(m))
      .filter((v): v is string => typeof v === 'string');
    return Array.from(new Set(normalized));
  }

  /** Enhanced search functionality with hashtag parsing and dynamic query building */
  async searchSecrets(
    userId: string,
    params: {
      q?: string;
      moods?: string[];
      tags?: string[];
      sort?: 'newest' | 'relevant';
    },
    page: number,
    limit: number,
  ) {
    const qb = this.secretsRepo
      .createQueryBuilder('s')
      .leftJoinAndSelect('s.author', 'author')
      .leftJoinAndSelect('s.moods', 'm')
      .leftJoinAndSelect('s.tags', 'tg')
      .where('s.status = :published', { published: SecretStatus.PUBLISHED });

    // Parse query for hashtags and regular text
    let searchText = '';
    let queryTags: string[] = [];

    if (params.q?.trim()) {
      const extractedTags = this.extractTagsFromText(params.q);
      queryTags = extractedTags;

      // Remove hashtags from search text for better text search
      searchText = params.q.replace(/#[a-zA-Z0-9_]+/g, '').trim();
    }

    // Combine explicit tags with extracted hashtags from query
    const allTags = [...(params.tags || []), ...queryTags]
      .map((t) => this.normalizeTag(t))
      .filter(Boolean);

    // ILIKE works without a database extension.
    if (searchText) {
      qb.andWhere('s.text ILIKE :searchText', {
        searchText: `%${searchText}%`,
      });
    }

    // Mood filters
    if (params.moods && params.moods.length) {
      qb.andWhere('m.code IN (:...moods)', { moods: params.moods });
    }

    // Tag filters
    if (allTags.length) {
      qb.andWhere('tg.slug IN (:...tags)', { tags: allTags });
    }

    // Sorting
    if (params.sort === 'relevant' && searchText) {
      qb.addSelect(
        'CASE WHEN s.text ILIKE :exactSearchText THEN 2 ELSE 1 END',
        'relevance_score',
      )
        .setParameter('exactSearchText', `${searchText}%`)
        .orderBy('relevance_score', 'DESC')
        .addOrderBy('s.createdAt', 'DESC');
    } else {
      qb.orderBy('s.createdAt', 'DESC');
    }

    // Get total count for pagination
    const totalQb = qb.clone();
    totalQb.select('COUNT(DISTINCT s.id)', 'total');
    const totalResult = await totalQb.getRawOne();
    const total = parseInt(totalResult?.total || '0', 10);

    // Apply pagination
    qb.skip((page - 1) * limit).take(limit);

    const items = await qb.getMany();

    // Filter out secrets with no author
    const filtered = items.filter((s) => s.author !== null);

    // Fetch reactions count for these items
    const ids = filtered.map((s) => s.id);
    const counts = ids.length
      ? await this.reactionsRepo
          .createQueryBuilder('r')
          .select('r.secretId', 'secretId')
          .addSelect('COUNT(1)', 'cnt')
          .where('r.secretId IN (:...ids)', { ids })
          .groupBy('r.secretId')
          .getRawMany<{ secretId: string; cnt: string }>()
      : [];
    const byId = new Map(counts.map((c) => [c.secretId, Number(c.cnt)]));

    return {
      items: filtered.map((s) => ({
        id: s.id,
        text: s.text,
        moods: s.moods?.map((m) => ({ code: m.code, label: m.label })) || [],
        tags: s.tags?.map((t) => t.slug) || [],
        status: s.status,
        createdAt: s.createdAt,
        author: {
          id: s.author.id,
          handle: s.author.handle,
          avatarUrl: s.author.avatarUrl,
        },
        reactionsCount: byId.get(s.id) ?? 0,
      })),
      total,
      page,
      limit,
    };
  }

  /** Update user streak after successful secret creation */
  private async updateStreak(userId: string, manager: EntityManager): Promise<void> {
    const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD format
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    // Find existing streak for user
    const streakRepo = manager.getRepository(Streak);
    let streak = await streakRepo.findOne({ where: { userId } });

    if (!streak) {
      // No streak → create with days = 1 and lastIncrementedOn = today
      streak = streakRepo.create({
        userId,
        days: 1,
        lastIncrementedOn: today,
      });
      await streakRepo.save(streak);
      this.logger.log(`Created new streak for user ${userId}`);
    } else if (streak.lastIncrementedOn === yesterdayStr) {
      // lastIncrementedOn is yesterday → increment days and set lastIncrementedOn = today
      streak.days += 1;
      streak.lastIncrementedOn = today;
      await streakRepo.save(streak);
      this.logger.log(
        `Incremented streak for user ${userId} to ${streak.days} days`,
      );
    } else if (streak.lastIncrementedOn === today) {
      // lastIncrementedOn is today → no-op
      this.logger.log(
        `No streak update needed for user ${userId} (already updated today)`,
      );
    } else {
      // Else → reset days = 1 and lastIncrementedOn = today
      streak.days = 1;
      streak.lastIncrementedOn = today;
      await streakRepo.save(streak);
      this.logger.log(
        `Reset streak for user ${userId} (last post was not consecutive)`,
      );
    }
  }
}
