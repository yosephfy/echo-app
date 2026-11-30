import {
  IsArray,
  ArrayMaxSize,
  IsInt,
  Max,
  Min,
  IsNotEmpty,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class SetUserSettingDto {
  @IsString()
  @IsNotEmpty()
  key: string;

  /** Value serialized as string; service will validate/coerce */
  @IsString()
  value: string;
}

export class BulkSetUserSettingsDto {
  @IsArray()
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => SetUserSettingDto)
  items: SetUserSettingDto[];
}

export class ListAuditQueryDto {
  @IsOptional()
  @IsString()
  key?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt() @Min(1) @Max(10000)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt() @Min(1) @Max(100)
  limit?: number;
}
