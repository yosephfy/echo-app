import { Body, Controller, Get, Param, Post, Req, Res, UseGuards } from '@nestjs/common';
import { IsIn, IsInt, IsOptional, IsString, IsUUID, Max, Min } from 'class-validator';
import { Response } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { MediaKindName, StorageService } from './storage.service';

class UploadIntentDto {
  @IsIn(['post', 'chat'])
  kind: MediaKindName;
  @IsIn(['image/jpeg', 'image/png', 'image/webp'])
  contentType: string;
  @IsInt()
  @Min(1)
  @Max(12 * 1024 * 1024)
  sizeBytes: number;
  @IsOptional()
  @IsUUID()
  conversationId?: string;
}
class CompleteUploadDto {
  @IsString()
  key: string;
}

@UseGuards(JwtAuthGuard)
@Controller('storage')
export class StorageController {
  constructor(private readonly storage: StorageService) {}

  @Post('upload-intent')
  uploadIntent(@Req() req: any, @Body() b: UploadIntentDto) {
    return this.storage.createUploadIntent(req.user.userId, b.kind, b.contentType, b.sizeBytes, b.conversationId);
  }

  @Post('complete')
  complete(@Req() req: any, @Body() b: CompleteUploadDto) {
    return this.storage.completeUpload(req.user.userId, b.key);
  }

  @Get('chat/:ownerId/:conversationId/:file')
  async chat(
    @Req() req: any,
    @Param('ownerId') ownerId: string,
    @Param('conversationId') conversationId: string,
    @Param('file') file: string,
    @Res() res: Response,
  ) {
    const obj = await this.storage.getChatStream(req.user.userId, ownerId, conversationId, file);
    res.setHeader('Content-Type', obj.contentType);
    res.setHeader('Cache-Control', 'private, no-store');
    obj.body.pipe(res);
  }
}
