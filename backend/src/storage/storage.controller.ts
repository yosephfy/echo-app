import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
} from 'class-validator';
import { Response } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { MediaKind, StorageService } from './storage.service';

class UploadIntentDto {
  @IsIn(['avatar', 'chat'])
  kind: MediaKind;

  @IsIn(['image/jpeg', 'image/png', 'image/webp'])
  contentType: string;

  @IsInt()
  @Min(1)
  @Max(10 * 1024 * 1024)
  sizeBytes: number;

  @IsOptional()
  @IsUUID()
  conversationId?: string;
}

class CompleteUploadDto {
  @IsString()
  key: string;
}

@Controller('storage')
export class StorageController {
  constructor(private readonly storage: StorageService) {}

  @UseGuards(JwtAuthGuard)
  @Post('upload-intent')
  uploadIntent(@Req() req: any, @Body() body: UploadIntentDto) {
    return this.storage.createUploadIntent(
      req.user.userId,
      body.kind,
      body.contentType,
      body.sizeBytes,
      body.conversationId,
    );
  }

  @UseGuards(JwtAuthGuard)
  @Post('complete')
  complete(@Req() req: any, @Body() body: CompleteUploadDto) {
    return this.storage.completeUpload(req.user.userId, body.key);
  }

  @Get('avatar/:ownerId/:file')
  async avatar(
    @Param('ownerId') ownerId: string,
    @Param('file') file: string,
    @Res() response: Response,
  ) {
    response.redirect(302, await this.storage.getAvatarUrl(ownerId, file));
  }

  @UseGuards(JwtAuthGuard)
  @Get('chat/:ownerId/:conversationId/:file')
  async chat(
    @Req() req: any,
    @Param('ownerId') ownerId: string,
    @Param('conversationId') conversationId: string,
    @Param('file') file: string,
    @Res() response: Response,
  ) {
    const object = await this.storage.getChatStream(
      req.user.userId, ownerId, conversationId, file,
    );
    response.setHeader('Content-Type', object.contentType);
    response.setHeader('Cache-Control', 'private, no-store');
    object.body.on('error', () => response.destroy());
    object.body.pipe(response);
  }
}
