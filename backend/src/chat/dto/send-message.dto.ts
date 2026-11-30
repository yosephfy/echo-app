import { IsOptional, IsString, MaxLength } from 'class-validator';

export class SendMessageDto {
  @IsString()
  @MaxLength(2000)
  body: string;

  @IsOptional()
  @IsString()
  attachmentUrl?: string;

  @IsOptional()
  @IsString()
  mimeType?: string;

  // Idempotency
  @IsString()
  @MaxLength(128)
  clientToken: string;
}
