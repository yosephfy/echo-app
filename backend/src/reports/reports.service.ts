import { Injectable, ConflictException, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Report } from './report.entity';
import { Secret, SecretStatus } from 'src/secrets/secret.entity';

@Injectable()
export class ReportsService {
  constructor(
    @InjectRepository(Report)
    private repo: Repository<Report>,
    @InjectRepository(Secret) private secretsRepo: Repository<Secret>,
  ) {}

  async report(userId: string, secretId: string, reason?: string) {
    const secret = await this.secretsRepo.findOne({
      where: { id: secretId, status: SecretStatus.PUBLISHED },
    });
    if (!secret) throw new NotFoundException('Secret not found');
    if (secret.userId === userId) throw new BadRequestException('Cannot report your own post');
    const exists = await this.repo.findOne({ where: { userId, secretId } });
    if (exists) throw new ConflictException('Already reported');
    let saved: Report;
    try {
      saved = await this.repo.save(this.repo.create({ userId, secretId, reason }));
    } catch (error) {
      const raced = await this.repo.findOne({ where: { userId, secretId } });
      if (raced) throw new ConflictException('Already reported');
      throw error;
    }
    return { id: saved.id, secretId: saved.secretId, createdAt: saved.createdAt };
  }
}
