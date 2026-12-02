import { Module } from '@nestjs/common';
import { PostsModule } from '../posts/posts.module';
import { UsersModule } from '../users/users.module';
import { ExploreController } from './explore.controller';
import { ExploreService } from './explore.service';

@Module({
  imports: [PostsModule, UsersModule],
  controllers: [ExploreController],
  providers: [ExploreService],
})
export class ExploreModule {}
