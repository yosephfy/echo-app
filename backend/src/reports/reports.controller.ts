// backend/src/reports/report.controller.ts

import {
  Controller,
  Post,
  Body,
  Param,
  UseGuards,
  Request,
  ParseUUIDPipe,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ReportsService } from './reports.service';
import { IsOptional, IsString, MaxLength } from 'class-validator';

class ReportDto {
  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;
}

@UseGuards(JwtAuthGuard)
@Controller('secrets/:id/report')
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  /** User reports a secret */
  @Post()
  async report(
    @Request() req,
    @Param('id', ParseUUIDPipe) secretId: string,
    @Body() dto: ReportDto,
  ) {
    return this.reports.report(req.user.userId, secretId, dto.reason);
  }
}
