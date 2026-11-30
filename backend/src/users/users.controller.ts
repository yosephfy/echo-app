import {
  Controller,
  Get,
  Patch,
  Body,
  UseGuards,
  Request,
  Post,
  Query,
  Param,
  Delete,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { UpdateCredentialsDto } from '../auth/dto/update-credentials.dto';
import { UsersService } from './users.service';
import { SearchUsersDto } from './dtos/search-users.dto';
import { toUserDto } from './dtos/user.dto';
import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';

class RefreshDto {
  @IsOptional() @IsBoolean() handle?: boolean;
  @IsOptional() @IsBoolean() avatar?: boolean;
}

class UpdateProfileDto {
  @IsOptional() @IsString() avatarUrl?: string | null;
  @IsOptional() @IsString() @MaxLength(500) bio?: string;
  @IsOptional() @IsString() @MaxLength(50) handle?: string;
}
class AvatarDto {
  @IsOptional() @IsBoolean() random?: boolean;
  @IsOptional() @IsString() avatarUrl?: string;
}
@UseGuards(JwtAuthGuard)
@Controller('users')
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Get('me')
  async getProfile(@Request() req) {
    const user = await this.usersService.findById(req.user.userId);
    return toUserDto(user);
  }

  @Patch('me/credentials')
  async updateCredentials(@Request() req, @Body() dto: UpdateCredentialsDto) {
    return toUserDto(await this.usersService.updateCredentials(req.user.userId, dto));
  }

  @Patch('me/profile')
  async updateProfile(@Request() req, @Body() dto: UpdateProfileDto) {
    return toUserDto(await this.usersService.updateProfile(req.user.userId, dto));
  }

  @Patch('me/avatar')
  async updateAvatar(
    @Request() req,
    @Body() dto: AvatarDto,
  ) {
    return toUserDto(await this.usersService.updateAvatar(req.user.userId, dto));
  }

  @Get('me/stats')
  async getStats(@Request() req) {
    return this.usersService.getStats(req.user.userId);
  }

  @Get(':id/stats')
  async getUserStats(@Param('id') userId: string) {
    return this.usersService.getStats(userId);
  }

  @Post('refresh-profile')
  async refresh(@Request() req, @Body() dto: RefreshDto) {
    return toUserDto(await this.usersService.refreshProfile(req.user.userId, dto));
  }

  @Delete('me')
  async deleteAccount(@Request() req) {
    await this.usersService.deleteAccount(req.user.userId);
    return { ok: true };
  }

  @Get('search')
  async search(@Request() req: any, @Query() dto: SearchUsersDto) {
    // Optionally exclude requester from results by default:
    return this.usersService.searchUsers({
      requesterId: req.user?.userId,
      query: dto.query ?? '',
      page: dto.page ?? 1,
      limit: dto.limit ?? 20,
      sort: dto.sort ?? 'handle_asc',
    });
  }
}
