import { Module } from '@nestjs/common';
import { PostsModule } from '../posts/posts.module';
import { EngagementController } from './engagement.controller';
import { EngagementService } from './engagement.service';

@Module({
  imports: [PostsModule],
  controllers: [EngagementController],
  providers: [EngagementService],
})
export class EngagementModule {}
