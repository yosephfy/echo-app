import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Secret } from './secret.entity';
import { Mood } from 'src/moods/mood.entity';
import { Tag } from 'src/tags/tag.entity';
import { Reaction } from 'src/reactions/reaction.entity';
import { Streak } from 'src/streaks/streak.entity';
import { SecretsService } from './secrets.service';
import { SecretsController } from './secrets.controller';
import { SecretsGateway } from './secrets.getaway';

@Module({
  imports: [
    TypeOrmModule.forFeature([Secret, Mood, Tag, Reaction, Streak]),
  ],
  providers: [SecretsService, SecretsGateway],
  controllers: [SecretsController],
  exports: [SecretsService],
})
export class SecretsModule {}
