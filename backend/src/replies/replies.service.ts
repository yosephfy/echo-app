// backend/src/replies/replies.service.ts
import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Reply } from './reply.entity';
import { RepliesGateway } from './replies.gateway';
import { assertPublishedSecret } from '../secrets/published-secret';

const DEFAULT_LIMIT = 20;

@Injectable()
export class RepliesService {
  constructor(
    @InjectRepository(Reply) private repo: Repository<Reply>,
    private readonly gateway: RepliesGateway,
  ) {}

  /** Create a new reply, then broadcast it */
  async create(userId: string, secretId: string, text: string) {
    await assertPublishedSecret(this.repo.manager, secretId);
    // save
    const reply = this.repo.create({ userId, secretId, text });
    const saved = await this.repo.save(reply);

    // reload with author relation
    const full: any = await this.repo.findOne({
      where: { id: saved.id },
      relations: ['author'],
    });

    // prepare a clean DTO
    const dto = {
      id: full.id,
      text: full.text,
      createdAt: full.createdAt,
      author: {
        id: full.author.id,
        handle: full.author.handle,
        avatarUrl: full.author.avatarUrl,
      },
    };

    // emit real-time
    this.gateway.notifyNewReply(secretId, dto);

    return dto;
  }

  /** List replies with pagination */
  async list(
    secretId: string,
    page = 1,
    limit = DEFAULT_LIMIT,
  ): Promise<{
    items: Array<{
      id: string;
      secretId: string;
      text: string;
      createdAt: Date;
      author: { id: string; handle: string; avatarUrl?: string | null };
    }>;
    total: number;
    page: number;
    limit: number;
  }> {
    await assertPublishedSecret(this.repo.manager, secretId);
    const rows = await this.repo.find({
      where: { secretId },
      relations: ['author'],
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    /* const items = rows.map((r) => ({
      id: r.id,
      text: r.text,
      createdAt: r.createdAt,
      author: {
        id: r.author.id,
        handle: r.author.handle,
        avatarUrl: r.author.avatarUrl,
      },
    })); */
    const items = rows.map((r) => ({
      id: r.id, secretId, text: r.text, createdAt: r.createdAt,
      author: { id: r.author.id, handle: r.author.handle, avatarUrl: r.author.avatarUrl },
    }));
    const total = await this.repo.count({ where: { secretId } });
    return { items, total, page, limit };
  }

  private async findById(replyId: string) {
    const row = await this.repo.findOne({ where: { id: replyId } });
    if (!row) throw new NotFoundException('Reply not found');
    return row;
  }

  /** Update own reply's text */
  async update(
    userId: string,
    secretId: string,
    replyId: string,
    text: string,
  ) {
    await assertPublishedSecret(this.repo.manager, secretId);
    const row = await this.findById(replyId);
    if (row.userId !== userId)
      throw new ForbiddenException('Not allowed to modify this reply');
    if (row.secretId !== secretId)
      throw new ForbiddenException('Reply does not belong to this secret');

    await this.repo.update({ id: replyId }, { text });

    const full: any = await this.repo.findOne({
      where: { id: replyId },
      relations: ['author'],
    });
    return {
      id: full.id,
      secretId: full.secretId,
      text: full.text,
      createdAt: full.createdAt,
      author: {
        id: full.author.id,
        handle: full.author.handle,
        avatarUrl: full.author.avatarUrl,
      },
    };
  }

  /** Delete own reply */
  async remove(userId: string, secretId: string, replyId: string) {
    await assertPublishedSecret(this.repo.manager, secretId);
    const row = await this.findById(replyId);
    if (row.userId !== userId)
      throw new ForbiddenException('Not allowed to delete this reply');
    if (row.secretId !== secretId)
      throw new ForbiddenException('Reply does not belong to this secret');
    await this.repo.delete({ id: replyId });
  }
}
