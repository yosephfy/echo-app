import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ChatService } from './chat.service';
import { SendMessageDto } from './dto/send-message.dto';
import { boundedInteger } from '../common/pagination';

@UseGuards(JwtAuthGuard)
@Controller('chats')
export class ChatController {
  constructor(private readonly chats: ChatService) {}

  @Get()
  async list(
    @Req() req: any,
    @Query('page') page = 1,
    @Query('limit') limit = 20,
  ) {
    return this.chats.listConversations(
      req.user.userId,
      boundedInteger(page, 1, 10000),
      boundedInteger(limit, 20, 100),
    );
  }

  @Post('start')
  async start(@Req() req: any, @Body('peerUserId', ParseUUIDPipe) peerUserId: string) {
    return this.chats.startOneToOne(req.user.userId, peerUserId);
  }

  @Get(':id/messages')
  async messages(
    @Req() req: any,
    @Param('id', ParseUUIDPipe) conversationId: string,
    @Query('page') page = 1,
    @Query('limit') limit = 30,
  ) {
    return this.chats.listMessages(
      req.user.userId,
      conversationId,
      boundedInteger(page, 1, 10000),
      boundedInteger(limit, 30, 100),
    );
  }

  @Post(':id/messages')
  async send(
    @Req() req: any,
    @Param('id', ParseUUIDPipe) conversationId: string,
    @Body()
    body: SendMessageDto,
  ) {
    return this.chats.sendMessage(
      req.user.userId,
      conversationId,
      body.body ?? '',
      body.clientToken,
      body.attachmentUrl,
      body.mimeType,
    );
  }

  @Patch(':id/read')
  async markRead(
    @Req() req: any,
    @Param('id', ParseUUIDPipe) conversationId: string,
    @Body('lastReadMessageId') lastReadMessageId: string,
  ) {
    return this.chats.markRead(
      req.user.userId,
      conversationId,
      lastReadMessageId,
    );
  }
}
