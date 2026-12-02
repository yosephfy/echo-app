import { Controller, Get, Param, Query, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { boundedInteger } from '../common/pagination';
import { ExploreService } from './explore.service';

@UseGuards(JwtAuthGuard)
@Controller()
export class ExploreController {
  constructor(private readonly explore: ExploreService) {}

  @Get('explore')
  suggestions(@Req() req: any) {
    return this.explore.suggestions(req.user.userId);
  }

  @Get('search')
  search(@Req() req: any, @Query('q') q = '') {
    return this.explore.search(req.user.userId, String(q).slice(0, 100));
  }

  @Get('moods/:word/posts')
  mood(@Req() req: any, @Param('word') word: string, @Query('page') page?: string, @Query('limit') limit?: string) {
    return this.explore.moodPosts(req.user.userId, word, boundedInteger(page, 1, 10000), boundedInteger(limit, 20, 50));
  }

  @Get('hashtags/:slug/posts')
  hashtag(@Req() req: any, @Param('slug') slug: string, @Query('page') page?: string, @Query('limit') limit?: string) {
    return this.explore.hashtagPosts(req.user.userId, slug, boundedInteger(page, 1, 10000), boundedInteger(limit, 20, 50));
  }
}
