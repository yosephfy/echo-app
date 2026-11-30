import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Streak } from './streak.entity';

@Injectable()
export class StreaksService {
  constructor(
    @InjectRepository(Streak)
    private readonly streakRepo: Repository<Streak>,
  ) {}

  // fetch one
  async findByUserId(userId: string): Promise<Streak | null> {
    return this.streakRepo.findOne({ where: { userId } });
  }
}
