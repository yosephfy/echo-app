import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Injectable,
  Module,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { RelationKind } from '@prisma/client';
import { IsIn, IsUUID } from 'class-validator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PrismaService } from '../prisma/prisma.service';

class RelationDto {
  @IsUUID()
  userId: string;
  @IsIn(['MUTE', 'BLOCK'])
  kind: RelationKind;
}

@Injectable()
export class RelationsService {
  constructor(private readonly prisma: PrismaService) {}

  async set(actorId: string, targetId: string, kind: RelationKind) {
    if (actorId === targetId) throw new BadRequestException('You can’t mute or block yourself.');
    const target = await this.prisma.user.findUnique({ where: { id: targetId }, select: { id: true, active: true } });
    if (!target?.active) throw new NotFoundException('That person isn’t available.');
    await this.prisma.userRelation.upsert({
      where: { actorId_targetId: { actorId, targetId } },
      create: { actorId, targetId, kind },
      update: { kind },
    });
    return { userId: targetId, kind };
  }

  async clear(actorId: string, targetId: string) {
    await this.prisma.userRelation.deleteMany({ where: { actorId, targetId } });
    return { ok: true };
  }

  async list(actorId: string) {
    const rows = await this.prisma.userRelation.findMany({
      where: { actorId },
      orderBy: { createdAt: 'desc' },
      include: { target: { select: { id: true, handle: true, avatarId: true } } },
    });
    return {
      items: rows.map((r) => ({ kind: r.kind, createdAt: r.createdAt, user: r.target })),
    };
  }
}

@UseGuards(JwtAuthGuard)
@Controller('relations')
export class RelationsController {
  constructor(private readonly relations: RelationsService) {}

  @Post()
  set(@Req() req: any, @Body() dto: RelationDto) {
    return this.relations.set(req.user.userId, dto.userId, dto.kind);
  }

  @Delete(':userId')
  clear(@Req() req: any, @Param('userId', ParseUUIDPipe) userId: string) {
    return this.relations.clear(req.user.userId, userId);
  }

  @Get()
  list(@Req() req: any) {
    return this.relations.list(req.user.userId);
  }
}

@Module({ controllers: [RelationsController], providers: [RelationsService] })
export class RelationsModule {}
