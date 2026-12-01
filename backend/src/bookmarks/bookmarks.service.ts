// backend/src/bookmarks/bookmarks.service.ts
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Bookmark } from './bookmark.entity';
import { assertPublishedSecret } from '../secrets/published-secret';
import { SecretStatus } from '../secrets/secret.entity';

@Injectable()
export class BookmarksService {
  constructor(@InjectRepository(Bookmark) private repo: Repository<Bookmark>) {}

  /** Toggle bookmark for a user/secret */
  async toggle(userId: string, secretId: string) {
    await assertPublishedSecret(this.repo.manager, secretId);
    const existing = await this.repo.findOne({ where: { userId, secretId } });
    if (existing) {
      await this.repo.remove(existing);
      const count = await this.countForSecret(secretId);
      return { removed: true, count };
    }
    await this.repo.save(this.repo.create({ userId, secretId }));
    const count = await this.countForSecret(secretId);
    return { added: true, count };
  }

  /** List bookmarks for a user */
  async listForUser(userId: string, page: number, limit: number) {
    const [items, total] = await this.repo.findAndCount({
      where: { userId, secret: { status: SecretStatus.PUBLISHED } },
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return { items, total };
  }

  /** Count bookmarks for a given secret */
  async countForSecret(secretId: string): Promise<number> {
    await assertPublishedSecret(this.repo.manager, secretId);
    return this.repo.count({ where: { secretId } });
  }

  /** Count bookmarks for a user */
  async countForUser(userId: string): Promise<number> {
    return this.repo.count({ where: { userId, secret: { status: SecretStatus.PUBLISHED } } });
  }

  async isBookmarked(userId: string, secretId: string) {
    await assertPublishedSecret(this.repo.manager, secretId);
    const existing = await this.repo.findOne({ where: { userId, secretId } });
    return !!existing;
  }
}
