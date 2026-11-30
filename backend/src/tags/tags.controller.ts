import { Controller, Get, Param, Query } from '@nestjs/common';
import { TagsService } from './tags.service';
import { boundedInteger } from '../common/pagination';

@Controller('tags')
export class TagsController {
  constructor(private readonly tags: TagsService) {}

  @Get()
  list(@Query('limit') limit?: string) {
    const lim = boundedInteger(limit, 50, 200);
    return this.tags.list(lim);
  }

  @Get('trending')
  trending(@Query('limit') limit?: string, @Query('hours') hours?: string) {
    const lim = boundedInteger(limit, 20, 100);
    const hrs = boundedInteger(hours, 24, 168);
    return this.tags.getTrending(lim, hrs);
  }

  @Get('search')
  search(@Query('q') q?: string, @Query('limit') limit?: string) {
    const lim = boundedInteger(limit, 20, 200);
    return this.tags.search(q ?? '', lim);
  }

  @Get(':slug')
  get(@Param('slug') slug: string) {
    return this.tags.get(slug);
  }
}
