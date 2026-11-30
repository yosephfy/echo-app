// backend/src/streaks/streaks.controller.ts
import {
  Controller,
  Get,
  Request,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { StreaksService } from './streaks.service';

@UseGuards(JwtAuthGuard)
@Controller('streaks')
export class StreaksController {
  constructor(private readonly streaksService: StreaksService) {}

  /** Get the current user's streak */
  @Get('me')
  async getMine(@Request() req) {
    return this.streaksService.findByUserId(req.user.userId);
  }

}
