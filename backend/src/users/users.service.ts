import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { User } from '@prisma/client';
import * as argon2 from 'argon2';
import { randomInt } from 'node:crypto';
import { isValidAvatarId, RULES } from '../common/rules';
import { PASSWORD_MESSAGES, passwordProblem } from '../auth/passwords';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { generateHandle, HANDLE_RE } from './handles';

export type UserDto = {
  id: string;
  email: string;
  handle: string;
  avatarId: string;
  bio: string | null;
  createdAt: Date;
};

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly storage: StorageService,
  ) {}

  toDto(u: User): UserDto {
    return {
      id: u.id,
      email: u.email,
      handle: u.handle,
      avatarId: u.avatarId,
      bio: u.bio,
      createdAt: u.createdAt,
    };
  }

  private randomAvatarId() {
    return RULES.avatarIds[randomInt(RULES.avatarIds.length)];
  }

  /** A generated handle nobody has yet. */
  async freeHandle(): Promise<string> {
    for (let i = 0; i < 30; i++) {
      const handle = generateHandle(i < 20 ? 2 : 3);
      if (!(await this.prisma.user.findUnique({ where: { handle }, select: { id: true } }))) {
        return handle;
      }
    }
    throw new ConflictException('Could not find a free handle. Try again.');
  }

  async createUser(email: string, passwordHash: string) {
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        return await this.prisma.user.create({
          data: {
            email,
            passwordHash,
            handle: await this.freeHandle(),
            avatarId: this.randomAvatarId(),
          },
        });
      } catch (e: any) {
        if (e?.code !== 'P2002') throw e;
        if (await this.prisma.user.findUnique({ where: { email }, select: { id: true } })) {
          throw new ConflictException('That email already has an account. Sign in instead.');
        }
      }
    }
    throw new ConflictException('Could not create the account. Try again.');
  }

  async me(userId: string) {
    const u = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!u) throw new NotFoundException();
    return this.toDto(u);
  }

  async updateBio(userId: string, bio: string) {
    const u = await this.prisma.user.update({
      where: { id: userId },
      data: { bio: bio.trim() || null },
    });
    return this.toDto(u);
  }

  async updateAvatar(userId: string, avatarId: string) {
    if (!isValidAvatarId(avatarId)) throw new BadRequestException('Choose an avatar from the list.');
    const u = await this.prisma.user.update({ where: { id: userId }, data: { avatarId } });
    return this.toDto(u);
  }

  async rollHandle(userId: string) {
    const handle = await this.freeHandle();
    const token = this.jwt.sign({ sub: userId, handle, purpose: 'handle' }, { expiresIn: '10m' });
    return { handle, token };
  }

  async confirmHandle(userId: string, token: string) {
    let payload: { sub?: string; handle?: string; purpose?: string };
    try {
      payload = this.jwt.verify(token);
    } catch {
      throw new BadRequestException('That handle expired. Roll again.');
    }
    if (payload.purpose !== 'handle' || payload.sub !== userId || !payload.handle || !HANDLE_RE.test(payload.handle)) {
      throw new BadRequestException('That handle expired. Roll again.');
    }
    try {
      const u = await this.prisma.user.update({
        where: { id: userId },
        data: { handle: payload.handle },
      });
      return this.toDto(u);
    } catch (e: any) {
      if (e?.code === 'P2002') throw new ConflictException('That handle was just taken. Roll again.');
      throw e;
    }
  }

  async changePassword(userId: string, currentPassword: string, password: string) {
    const u = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!u) throw new NotFoundException();
    if (!(await argon2.verify(u.passwordHash, currentPassword))) {
      throw new UnauthorizedException({
        statusCode: 401,
        code: 'WRONG_PASSWORD',
        message: "That password isn't right. Check it and try again.",
      });
    }
    const problem = passwordProblem(password, u.email);
    if (problem) {
      throw new BadRequestException({ statusCode: 400, code: problem, message: PASSWORD_MESSAGES[problem] });
    }
    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash: await argon2.hash(password), passwordChangedAt: new Date() },
    });
    // The new token keeps this device signed in; every older token stops working.
    return { access_token: this.jwt.sign({ sub: updated.id, email: updated.email }) };
  }

  async deleteAccount(userId: string, password: string) {
    const u = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!u) throw new NotFoundException();
    if (!(await argon2.verify(u.passwordHash, password))) {
      throw new UnauthorizedException({
        statusCode: 401,
        code: 'WRONG_PASSWORD',
        message: "That password isn't right. Check it and try again.",
      });
    }
    return this.erase(userId);
  }

  /** Same deletion as self-deletion, without the password. For admin commands. */
  async deleteAccountAsAdmin(userId: string) {
    const u = await this.prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
    if (!u) throw new NotFoundException();
    return this.erase(userId);
  }

  /** Stops (false) or restores (true) sign-in and sessions; JwtStrategy rejects inactive accounts. */
  async setActiveAsAdmin(userId: string, active: boolean) {
    await this.prisma.user.update({ where: { id: userId }, data: { active } });
    return { ok: true };
  }

  private async erase(userId: string) {
    await this.storage.deleteUserObjects(userId);
    await this.prisma.user.delete({ where: { id: userId } });
    return { ok: true };
  }

  /** People the viewer has blocked or who blocked the viewer. */
  private async blockedIds(viewerId: string) {
    const rows = await this.prisma.userRelation.findMany({
      where: { kind: 'BLOCK', OR: [{ actorId: viewerId }, { targetId: viewerId }] },
      select: { actorId: true, targetId: true },
    });
    return rows.map((r) => (r.actorId === viewerId ? r.targetId : r.actorId));
  }

  async authorProfile(viewerId: string, handle: string) {
    const u = await this.prisma.user.findUnique({ where: { handle } });
    if (!u?.active) throw new NotFoundException('This profile isn’t available');
    const relation =
      u.id === viewerId
        ? null
        : await this.prisma.userRelation.findUnique({
            where: { actorId_targetId: { actorId: viewerId, targetId: u.id } },
            select: { kind: true },
          });
    // Someone who blocked you can't be seen. Someone you blocked shows only their name card, so you can unblock.
    if (u.id !== viewerId && relation?.kind !== 'BLOCK' && (await this.blockedIds(viewerId)).includes(u.id)) {
      throw new NotFoundException('This profile isn’t available');
    }
    const card = { id: u.id, handle: u.handle, avatarId: u.avatarId, bio: u.bio, joinedAt: u.createdAt };
    if (relation?.kind === 'BLOCK') return { ...card, moodWords: [], relation: 'BLOCK' as const };
    const words = await this.prisma.post.groupBy({
      by: ['mood'],
      where: { authorId: u.id, deletedAt: null },
      _count: { _all: true },
      orderBy: [{ _count: { mood: 'desc' } }, { mood: 'asc' }],
      take: 5,
    });
    return {
      ...card,
      moodWords: words.map((w) => w.mood),
      relation: relation?.kind ?? null,
    };
  }

  async search(viewerId: string, q: string) {
    const term = q.trim();
    if (!term) return [];
    const blocked = await this.blockedIds(viewerId);
    const rows = await this.prisma.user.findMany({
      where: {
        active: true,
        id: { notIn: [viewerId, ...blocked] },
        handle: { startsWith: term, mode: 'insensitive' },
      },
      orderBy: { handle: 'asc' },
      take: 20,
      select: { id: true, handle: true, avatarId: true, createdAt: true },
    });
    return rows.map((r) => ({ id: r.id, handle: r.handle, avatarId: r.avatarId, joinedAt: r.createdAt }));
  }

  ensureSelfOrThrow(a: string, b: string) {
    if (a === b) throw new ForbiddenException('You can’t do that to yourself');
  }
}
