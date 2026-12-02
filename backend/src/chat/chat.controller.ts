import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { boundedInteger } from '../common/pagination';
import { RULES } from '../common/rules';
import { ChatService } from './chat.service';

class StartChatDto {
  @IsUUID()
  peerUserId: string;
}
class SendMessageDto {
  @IsString()
  @MaxLength(RULES.message.max * 2)
  body: string;
  @IsOptional()
  @IsString()
  attachmentKey?: string;
  @IsString()
  @MaxLength(128)
  clientToken: string;
}
class MarkReadDto {
  @IsUUID()
  lastReadMessageId: string;
}

@UseGuards(JwtAuthGuard)
@Controller('chats')
export class ChatController {
  constructor(private readonly chats: ChatService) {}

  @Get()
  list(@Req() req: any, @Query('page') page?: string, @Query('limit') limit?: string) {
    return this.chats.list(req.user.userId, boundedInteger(page, 1, 10000), boundedInteger(limit, 20, 100));
  }

  @Post('start')
  start(@Req() req: any, @Body() dto: StartChatDto) {
    return this.chats.startOneToOne(req.user.userId, dto.peerUserId);
  }

  @Get(':id/messages')
  messages(@Req() req: any, @Param('id', ParseUUIDPipe) id: string, @Query('page') page?: string, @Query('limit') limit?: string) {
    return this.chats.messages(req.user.userId, id, boundedInteger(page, 1, 10000), boundedInteger(limit, 30, 100));
  }

  @Post(':id/messages')
  send(@Req() req: any, @Param('id', ParseUUIDPipe) id: string, @Body() dto: SendMessageDto) {
    return this.chats.send(req.user.userId, id, dto.body, dto.clientToken, dto.attachmentKey);
  }

  @Patch(':id/read')
  read(@Req() req: any, @Param('id', ParseUUIDPipe) id: string, @Body() dto: MarkReadDto) {
    return this.chats.markRead(req.user.userId, id, dto.lastReadMessageId);
  }
}
