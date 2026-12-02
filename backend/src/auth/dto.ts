import { IsEmail, IsString, Length, MaxLength } from 'class-validator';
import { RULES } from '../common/rules';

export class EmailDto {
  @IsEmail()
  @MaxLength(254)
  email: string;
}

export class RegisterStartDto extends EmailDto {
  @IsString()
  @MaxLength(200)
  password: string;
}

export class VerifyCodeDto extends EmailDto {
  @IsString()
  @Length(RULES.code.length, RULES.code.length)
  code: string;
}

export class LoginDto extends EmailDto {
  @IsString()
  @MaxLength(200)
  password: string;
}

export class ResetPasswordDto {
  @IsString()
  resetToken: string;

  @IsString()
  @MaxLength(200)
  password: string;
}
