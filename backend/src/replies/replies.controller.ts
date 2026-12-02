import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Post, Req, UseGuards } from '@nestjs/common';
import { IsString, MaxLength } from 'class-validator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RULES } from '../common/rules';
import { RepliesService } from './replies.service';

class ReplyDto {
  @IsString()
  @MaxLength(RULES.reply.textMax * 2)
  text: string;
}

@UseGuards(JwtAuthGuard)
@Controller()
export class RepliesController {
  constructor(private readonly replies: RepliesService) {}

  @Get('posts/:id/replies')
  list(@Req() req: any, @Param('id', ParseUUIDPipe) id: string) {
    return this.replies.list(req.user.userId, id);
  }

  @Post('posts/:id/replies')
  create(@Req() req: any, @Param('id', ParseUUIDPipe) id: string, @Body() dto: ReplyDto) {
    return this.replies.create(req.user.userId, id, dto.text);
  }

  @Delete('replies/:replyId')
  remove(@Req() req: any, @Param('replyId', ParseUUIDPipe) replyId: string) {
    return this.replies.remove(req.user.userId, replyId);
  }

  @Post('replies/:replyId/helpful')
  helpful(@Req() req: any, @Param('replyId', ParseUUIDPipe) replyId: string) {
    return this.replies.setHelpful(req.user.userId, replyId, true);
  }

  @Delete('replies/:replyId/helpful')
  unhelpful(@Req() req: any, @Param('replyId', ParseUUIDPipe) replyId: string) {
    return this.replies.setHelpful(req.user.userId, replyId, false);
  }

  @Post('replies/:replyId/like')
  like(@Req() req: any, @Param('replyId', ParseUUIDPipe) replyId: string) {
    return this.replies.setLike(req.user.userId, replyId, true);
  }

  @Delete('replies/:replyId/like')
  unlike(@Req() req: any, @Param('replyId', ParseUUIDPipe) replyId: string) {
    return this.replies.setLike(req.user.userId, replyId, false);
  }
}
