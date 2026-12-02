import {
  Body,
  ConflictException,
  Controller,
  ForbiddenException,
  Injectable,
  Module,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { IsOptional, IsString, MaxLength } from 'class-validator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RULES } from '../common/rules';
import { PostsModule } from '../posts/posts.module';
import { PostsService } from '../posts/posts.service';
import { PrismaService } from '../prisma/prisma.service';

class ReportDto {
  @IsOptional()
  @IsString()
  @MaxLength(RULES.report.reasonMax)
  reason?: string;
}

@Injectable()
export class ReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly posts: PostsService,
  ) {}

  /** Stores a report. It never changes or removes the post. */
  async report(userId: string, postId: string, reason?: string) {
    const post = await this.posts.visibleRow(userId, postId);
    if (post.authorId === userId) throw new ForbiddenException('You can’t report your own post.');
    try {
      await this.prisma.report.create({
        data: { userId, postId, reason: reason?.trim() || null },
      });
    } catch (e: any) {
      if (e?.code === 'P2002') {
        throw new ConflictException({ statusCode: 409, code: 'ALREADY_REPORTED', message: 'You already reported this post.' });
      }
      throw e;
    }
    return { ok: true };
  }
}

@UseGuards(JwtAuthGuard)
@Controller('posts/:id/report')
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  @Post()
  report(@Req() req: any, @Param('id', ParseUUIDPipe) id: string, @Body() dto: ReportDto) {
    return this.reports.report(req.user.userId, id, dto.reason);
  }
}

@Module({
  imports: [PostsModule],
  controllers: [ReportsController],
  providers: [ReportsService],
})
export class ReportsModule {}
