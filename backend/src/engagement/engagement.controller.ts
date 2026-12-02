import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Post, Query, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { boundedInteger } from '../common/pagination';
import { EngagementService } from './engagement.service';

@UseGuards(JwtAuthGuard)
@Controller()
export class EngagementController {
  constructor(private readonly engagement: EngagementService) {}

  @Post('posts/:id/reaction')
  react(@Req() req: any, @Param('id', ParseUUIDPipe) id: string, @Body('type') type?: string | null) {
    return this.engagement.setReaction(req.user.userId, id, this.engagement.assertReaction(type));
  }

  @Post('posts/:id/cap')
  cap(@Req() req: any, @Param('id', ParseUUIDPipe) id: string) {
    return this.engagement.toggleCap(req.user.userId, id);
  }

  @Post('saved/:postId')
  save(@Req() req: any, @Param('postId', ParseUUIDPipe) postId: string) {
    return this.engagement.save(req.user.userId, postId);
  }

  @Delete('saved/:postId')
  unsave(@Req() req: any, @Param('postId', ParseUUIDPipe) postId: string) {
    return this.engagement.unsave(req.user.userId, postId);
  }

  @Get('saved')
  saved(@Req() req: any, @Query('page') page?: string, @Query('limit') limit?: string) {
    return this.engagement.listSaved(req.user.userId, boundedInteger(page, 1, 10000), boundedInteger(limit, 20, 50));
  }
}
