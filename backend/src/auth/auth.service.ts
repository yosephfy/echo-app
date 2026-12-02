import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import { RULES } from '../common/rules';
import { MailService } from '../mail/mail.service';
import { PrismaService } from '../prisma/prisma.service';
import { UsersService } from '../users/users.service';
import { PASSWORD_MESSAGES, passwordProblem } from './passwords';

type Purpose = 'SIGNUP' | 'RESET';

function tooMany(message: string, retryAfterSeconds: number) {
  return new HttpException(
    { statusCode: 429, code: 'TOO_MANY_CODES', message, retryAfterSeconds },
    HttpStatus.TOO_MANY_REQUESTS,
  );
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly users: UsersService,
    private readonly jwt: JwtService,
    private readonly mail: MailService,
  ) {}

  static normalizeEmail(email: string) {
    return email.trim().toLowerCase();
  }

  assertPassword(password: string, email: string) {
    const problem = passwordProblem(password, email);
    if (problem) {
      throw new BadRequestException({
        statusCode: 400,
        code: problem,
        message: PASSWORD_MESSAGES[problem],
      });
    }
  }

  private hashCode(email: string, purpose: Purpose, code: string) {
    return createHmac('sha256', process.env.JWT_SECRET ?? '')
      .update(`${email}:${purpose}:${code}`)
      .digest('hex');
  }

  private sameHash(a: string, b: string) {
    const x = Buffer.from(a);
    const y = Buffer.from(b);
    return x.length === y.length && timingSafeEqual(x, y);
  }

  /** Creates or replaces the pending code for an address and emails it. */
  private async issueCode(email: string, purpose: Purpose, passwordHash?: string) {
    const now = new Date();
    const existing = await this.prisma.emailCode.findUnique({
      where: { email_purpose: { email, purpose } },
    });
    let windowStart = now;
    let windowCount = 1;
    if (existing) {
      const sinceLast = (now.getTime() - existing.lastSentAt.getTime()) / 1000;
      if (sinceLast < RULES.code.resendSeconds) {
        throw tooMany(
          'Wait a moment before asking for a new code.',
          Math.ceil(RULES.code.resendSeconds - sinceLast),
        );
      }
      const inWindow = now.getTime() - existing.windowStart.getTime() < 3_600_000;
      windowStart = inWindow ? existing.windowStart : now;
      windowCount = inWindow ? existing.windowCount + 1 : 1;
      if (windowCount > RULES.code.maxPerHour) {
        throw tooMany(
          'Too many codes were sent. Try again later.',
          Math.ceil((existing.windowStart.getTime() + 3_600_000 - now.getTime()) / 1000),
        );
      }
    }
    const code = String(randomInt(0, 10 ** RULES.code.length)).padStart(RULES.code.length, '0');
    const data = {
      codeHash: this.hashCode(email, purpose, code),
      expiresAt: new Date(now.getTime() + RULES.code.lifeMinutes * 60_000),
      attempts: 0,
      lastSentAt: now,
      windowStart,
      windowCount,
      ...(passwordHash ? { passwordHash } : {}),
    };
    await this.prisma.emailCode.upsert({
      where: { email_purpose: { email, purpose } },
      create: { email, purpose, ...data },
      update: data,
    });
    await this.mail.sendCode(email, code, purpose);
    return { ok: true, resendAfterSeconds: RULES.code.resendSeconds };
  }

  /** Checks a code; counts wrong tries and burns the code after too many. */
  private async checkCode(email: string, purpose: Purpose, code: string) {
    const rec = await this.prisma.emailCode.findUnique({
      where: { email_purpose: { email, purpose } },
    });
    if (!rec) throw this.codeError('CODE_WRONG');
    if (rec.expiresAt.getTime() < Date.now() || rec.attempts >= RULES.code.maxAttempts) {
      throw this.codeError('CODE_EXPIRED');
    }
    if (!this.sameHash(rec.codeHash, this.hashCode(email, purpose, code))) {
      await this.prisma.emailCode.update({
        where: { id: rec.id },
        data: { attempts: { increment: 1 } },
      });
      throw this.codeError('CODE_WRONG');
    }
    return rec;
  }

  private codeError(code: 'CODE_WRONG' | 'CODE_EXPIRED') {
    return new BadRequestException({
      statusCode: 400,
      code,
      message:
        code === 'CODE_WRONG'
          ? "That code isn't right. Check it and try again."
          : 'That code has expired. Send a new one.',
    });
  }

  async registerStart(emailRaw: string, password: string) {
    const email = AuthService.normalizeEmail(emailRaw);
    this.assertPassword(password, email);
    if (await this.prisma.user.findUnique({ where: { email } })) {
      throw new ConflictException({
        statusCode: 409,
        code: 'EMAIL_TAKEN',
        message: 'That email already has an account. Sign in instead.',
      });
    }
    return this.issueCode(email, 'SIGNUP', await argon2.hash(password));
  }

  async registerResend(emailRaw: string) {
    const email = AuthService.normalizeEmail(emailRaw);
    const pending = await this.prisma.emailCode.findUnique({
      where: { email_purpose: { email, purpose: 'SIGNUP' } },
    });
    if (!pending?.passwordHash) throw this.codeError('CODE_EXPIRED');
    return this.issueCode(email, 'SIGNUP', pending.passwordHash);
  }

  async registerVerify(emailRaw: string, code: string) {
    const email = AuthService.normalizeEmail(emailRaw);
    const rec = await this.checkCode(email, 'SIGNUP', code);
    if (!rec.passwordHash) throw this.codeError('CODE_EXPIRED');
    const user = await this.users.createUser(email, rec.passwordHash);
    await this.prisma.emailCode.delete({ where: { id: rec.id } });
    return { user: this.users.toDto(user), ...this.session(user) };
  }

  session(user: { id: string; email: string }) {
    return { access_token: this.jwt.sign({ sub: user.id, email: user.email }) };
  }

  async login(emailRaw: string, password: string) {
    const email = AuthService.normalizeEmail(emailRaw);
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user?.active || !(await argon2.verify(user.passwordHash, password))) {
      throw new UnauthorizedException("That email and password don't match. Check both and try again.");
    }
    return { user: this.users.toDto(user), ...this.session(user) };
  }

  /** Always answers the same way so nobody can learn who has an account. */
  async passwordForgot(emailRaw: string) {
    const email = AuthService.normalizeEmail(emailRaw);
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (user?.active) {
      try {
        await this.issueCode(email, 'RESET');
      } catch (e) {
        if (e instanceof HttpException && e.getStatus() === 429) {
          // Rate limited: answer the same as success.
        } else {
          throw e;
        }
      }
    }
    return { ok: true, resendAfterSeconds: RULES.code.resendSeconds };
  }

  async passwordVerify(emailRaw: string, code: string) {
    const email = AuthService.normalizeEmail(emailRaw);
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user?.active) throw this.codeError('CODE_WRONG');
    const rec = await this.checkCode(email, 'RESET', code);
    await this.prisma.emailCode.delete({ where: { id: rec.id } });
    const resetToken = this.jwt.sign(
      {
        sub: user.id,
        purpose: 'reset',
        pwv: Math.floor(user.passwordChangedAt.getTime() / 1000),
      },
      { expiresIn: '15m' },
    );
    return { resetToken };
  }

  async passwordReset(resetToken: string, password: string) {
    let payload: { sub?: string; purpose?: string; pwv?: number };
    try {
      payload = this.jwt.verify(resetToken);
    } catch {
      throw this.codeError('CODE_EXPIRED');
    }
    if (payload.purpose !== 'reset' || typeof payload.sub !== 'string') {
      throw this.codeError('CODE_EXPIRED');
    }
    const user = await this.prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user?.active || Math.floor(user.passwordChangedAt.getTime() / 1000) !== payload.pwv) {
      throw this.codeError('CODE_EXPIRED');
    }
    this.assertPassword(password, user.email);
    await this.prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: await argon2.hash(password), passwordChangedAt: new Date() },
    });
    return { ok: true };
  }
}
