import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Tag } from './tag.entity';

@Injectable()
export class TagsService {
  constructor(@InjectRepository(Tag) private readonly repo: Repository<Tag>) {}

  async list(limit = 50) {
    return this.repo.createQueryBuilder('tag')
      .innerJoin('tag.secrets', 'secret', 'secret.status = :status', { status: 'published' })
      .groupBy('tag.id').orderBy('COUNT(secret.id)', 'DESC')
      .limit(limit).getMany();
  }

  /** Get trending hashtags based on recent usage in secrets */
  async getTrending(limit = 20, hours = 24) {
    const hoursAgo = new Date(Date.now() - hours * 60 * 60 * 1000);

    // Get tags that have been used in secrets within the specified hours
    const trending = await this.repo
      .createQueryBuilder('tag')
      .innerJoin('tag.secrets', 'secret')
      .where('secret.createdAt >= :hoursAgo', { hoursAgo })
      .andWhere('secret.status = :status', { status: 'published' })
      .select('tag.slug', 'slug')
      .addSelect('tag.raw', 'raw')
      .addSelect('COUNT(secret.id)', 'count')
      .groupBy('tag.id')
      .orderBy('COUNT(secret.id)', 'DESC')
      .limit(limit)
      .getRawMany<{ slug: string; raw: string | null; count: string }>();

    return trending.map((tag) => ({
      tag: tag.slug,
      count: Number(tag.count),
      slug: tag.slug,
      raw: tag.raw,
    }));
  }

  async search(q: string, limit = 20) {
    const slug = q?.trim().toLowerCase().replace(/^#/, '') ?? '';
    if (!slug) return [];
    return this.repo.createQueryBuilder('tag')
      .innerJoin('tag.secrets', 'secret', 'secret.status = :status', { status: 'published' })
      .where('tag.slug LIKE :slug', { slug: `${slug}%` })
      .groupBy('tag.id').orderBy('COUNT(secret.id)', 'DESC')
      .limit(limit).getMany();
  }

  async get(slug: string) {
    const s = slug?.trim().toLowerCase().replace(/^#/, '') ?? '';
    return this.repo.createQueryBuilder('tag')
      .innerJoin('tag.secrets', 'secret', 'secret.status = :status', { status: 'published' })
      .where('tag.slug = :slug', { slug: s })
      .groupBy('tag.id').getOne();
  }
}
