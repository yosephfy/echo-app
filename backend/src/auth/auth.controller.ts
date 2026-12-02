import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { AuthService } from './auth.service';
import {
  EmailDto,
  LoginDto,
  RegisterStartDto,
  ResetPasswordDto,
  VerifyCodeDto,
} from './dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('register/start')
  @HttpCode(HttpStatus.OK)
  registerStart(@Body() dto: RegisterStartDto) {
    return this.auth.registerStart(dto.email, dto.password);
  }

  @Post('register/resend')
  @HttpCode(HttpStatus.OK)
  registerResend(@Body() dto: EmailDto) {
    return this.auth.registerResend(dto.email);
  }

  @Post('register/verify')
  @HttpCode(HttpStatus.CREATED)
  registerVerify(@Body() dto: VerifyCodeDto) {
    return this.auth.registerVerify(dto.email, dto.code);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto.email, dto.password);
  }

  @Post('password/forgot')
  @HttpCode(HttpStatus.OK)
  forgot(@Body() dto: EmailDto) {
    return this.auth.passwordForgot(dto.email);
  }

  @Post('password/verify')
  @HttpCode(HttpStatus.OK)
  verify(@Body() dto: VerifyCodeDto) {
    return this.auth.passwordVerify(dto.email, dto.code);
  }

  @Post('password/reset')
  @HttpCode(HttpStatus.OK)
  reset(@Body() dto: ResetPasswordDto) {
    return this.auth.passwordReset(dto.resetToken, dto.password);
  }
}
