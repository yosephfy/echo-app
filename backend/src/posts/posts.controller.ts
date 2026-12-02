import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Intent } from '@prisma/client';
import { IsArray, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { boundedInteger } from '../common/pagination';
import { RULES } from '../common/rules';
import { PostsService } from './posts.service';

class CreatePostDto {
  @IsOptional()
  @IsString()
  @MaxLength(RULES.post.textMax * 2)
  text?: string;

  @IsString()
  @MaxLength(100)
  mood: string;

  @IsOptional()
  @IsIn(RULES.intents)
  intent?: Intent | null;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  photoKeys?: string[];
}

@UseGuards(JwtAuthGuard)
@Controller('posts')
export class PostsController {
  constructor(private readonly posts: PostsService) {}

  private paging(page: unknown, limit: unknown) {
    return [boundedInteger(page, 1, 10000), boundedInteger(limit, 20, 50)] as const;
  }

  @Get('feed')
  feed(@Req() req: any, @Query('page') page?: string, @Query('limit') limit?: string) {
    return this.posts.feed(req.user.userId, ...this.paging(page, limit));
  }

  @Get('popular')
  popular(@Req() req: any, @Query('page') page?: string, @Query('limit') limit?: string) {
    return this.posts.popular(req.user.userId, ...this.paging(page, limit));
  }

  @Get('mine')
  mine(@Req() req: any, @Query('page') page?: string, @Query('limit') limit?: string) {
    return this.posts.mine(req.user.userId, ...this.paging(page, limit));
  }

  @Get('cooldown')
  cooldown(@Req() req: any) {
    return this.posts.cooldown(req.user.userId);
  }

  @Get('by-handle/:handle')
  byHandle(
    @Req() req: any,
    @Param('handle') handle: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.posts.byAuthorHandle(req.user.userId, handle, ...this.paging(page, limit));
  }

  @Get(':id')
  find(@Req() req: any, @Param('id', ParseUUIDPipe) id: string) {
    return this.posts.find(req.user.userId, id);
  }

  @Post()
  create(@Req() req: any, @Body() dto: CreatePostDto) {
    return this.posts.create(req.user.userId, dto);
  }

  @Delete(':id')
  remove(@Req() req: any, @Param('id', ParseUUIDPipe) id: string) {
    return this.posts.remove(req.user.userId, id);
  }
}
