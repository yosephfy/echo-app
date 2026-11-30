import {
  Body,
  Controller,
  Get,
  Patch,
  Query,
  Request,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { SettingsService } from './settings.service';
import {
  SetUserSettingDto,
  BulkSetUserSettingsDto,
  ListAuditQueryDto,
} from './dto/user-setting.dto';

@UseGuards(JwtAuthGuard)
@Controller('settings')
export class SettingsController {
  constructor(private readonly svc: SettingsService) {}

  // Public setting definitions are read-only until an admin workflow exists.
  @Get('definitions')
  listDefinitions(@Query('section') section?: string) {
    return this.svc.listDefinitions(section);
  }

  // -------- User settings (current user) --------
  /** Effective (defaults + overrides) for the authenticated user */
  @Get('me')
  getMeEffective(@Request() req) {
    return this.svc.getEffectiveUserSettings(req.user.userId);
  }

  /** Raw overrides for the authenticated user */
  @Get('me/raw')
  getMeRaw(@Request() req) {
    return this.svc.getRawUserSettings(req.user.userId);
  }

  /** Set a single setting for the authenticated user */
  @Patch('me')
  setMeSetting(@Request() req, @Body() dto: SetUserSettingDto) {
    return this.svc.setUserSetting(req.user.userId, req.user.userId, dto);
  }

  /** Bulk set multiple settings for the authenticated user */
  @Patch('me/bulk')
  bulkSetMeSettings(@Request() req, @Body() body: BulkSetUserSettingsDto) {
    return this.svc.bulkSetUserSettings(req.user.userId, req.user.userId, body);
  }

  /** Audit trail for the authenticated user */
  @Get('me/audit')
  getMeAudit(@Request() req, @Query() q: ListAuditQueryDto) {
    return this.svc.listAudit(
      req.user.userId,
      q.key,
      q.page ?? 1,
      q.limit ?? 20,
    );
  }

}
