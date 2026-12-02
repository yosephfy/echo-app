import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { IsString, MaxLength } from 'class-validator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RULES } from '../common/rules';
import { UsersService } from './users.service';

class BioDto {
  @IsString()
  @MaxLength(RULES.bio.max)
  bio: string;
}
class AvatarDto {
  @IsString()
  avatarId: string;
}
class TokenDto {
  @IsString()
  token: string;
}
class ChangePasswordDto {
  @IsString()
  @MaxLength(200)
  currentPassword: string;
  @IsString()
  @MaxLength(200)
  password: string;
}
class PasswordDto {
  @IsString()
  @MaxLength(200)
  password: string;
}

@UseGuards(JwtAuthGuard)
@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get('me')
  me(@Req() req: any) {
    return this.users.me(req.user.userId);
  }

  @Patch('me/profile')
  profile(@Req() req: any, @Body() dto: BioDto) {
    return this.users.updateBio(req.user.userId, dto.bio);
  }

  @Patch('me/avatar')
  avatar(@Req() req: any, @Body() dto: AvatarDto) {
    return this.users.updateAvatar(req.user.userId, dto.avatarId);
  }

  @Post('me/handle/roll')
  roll(@Req() req: any) {
    return this.users.rollHandle(req.user.userId);
  }

  @Post('me/handle/confirm')
  confirm(@Req() req: any, @Body() dto: TokenDto) {
    return this.users.confirmHandle(req.user.userId, dto.token);
  }

  @Patch('me/credentials')
  credentials(@Req() req: any, @Body() dto: ChangePasswordDto) {
    return this.users.changePassword(req.user.userId, dto.currentPassword, dto.password);
  }

  @Delete('me')
  remove(@Req() req: any, @Body() dto: PasswordDto) {
    return this.users.deleteAccount(req.user.userId, dto.password);
  }

  @Get('search')
  search(@Req() req: any, @Query('q') q = '') {
    return this.users.search(req.user.userId, String(q));
  }

  @Get('by-handle/:handle')
  byHandle(@Req() req: any, @Param('handle') handle: string) {
    return this.users.authorProfile(req.user.userId, handle);
  }
}
