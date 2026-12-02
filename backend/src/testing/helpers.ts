import { ValidationPipe, INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request = require('supertest');
import sharp = require('sharp');
import { AppModule } from '../app.module';
import { MailService } from '../mail/mail.service';
import { PrismaService } from '../prisma/prisma.service';
import { MemoryObjectStore } from '../storage/object-store';
import { StorageService } from '../storage/storage.service';

export type Ctx = {
  app: INestApplication;
  prisma: PrismaService;
  mail: MailService;
  storage: StorageService;
  store: MemoryObjectStore;
  http: () => ReturnType<typeof request>;
};

export async function createCtx(): Promise<Ctx> {
  const mod = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = mod.createNestApplication();
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  await app.listen(0, '127.0.0.1');
  const storage = app.get(StorageService);
  return {
    app,
    prisma: app.get(PrismaService),
    mail: app.get(MailService),
    storage,
    store: storage.store as MemoryObjectStore,
    http: () => request(app.getHttpServer()),
  };
}

export async function resetDb(ctx: Ctx) {
  await ctx.prisma.$executeRawUnsafe('TRUNCATE TABLE "User","EmailCode","Hashtag" CASCADE');
  ctx.store.objects.clear();
}

export const PASSWORD = 'correct horse battery';
let counter = 0;

/** Registers an account through the real verification flow. */
export async function signup(ctx: Ctx, email = `user${++counter}@example.com`, password = PASSWORD) {
  await ctx.http().post('/auth/register/start').send({ email, password }).expect(200);
  const code = ctx.mail.peek(email)!;
  const res = await ctx.http().post('/auth/register/verify').send({ email, code }).expect(201);
  return {
    email,
    password,
    token: res.body.access_token as string,
    user: res.body.user as { id: string; handle: string; avatarId: string },
    auth: { Authorization: `Bearer ${res.body.access_token}` },
  };
}
export type Account = Awaited<ReturnType<typeof signup>>;

export async function jpeg(width = 40, height = 20, color = '#336699') {
  return sharp({ create: { width, height, channels: 3, background: color } }).jpeg().toBuffer();
}

/** Runs the upload-intent, PUT and complete steps against the memory store. */
export async function uploadPostPhoto(ctx: Ctx, a: Account) {
  const body = await jpeg();
  const intent = await ctx
    .http()
    .post('/storage/upload-intent')
    .set(a.auth)
    .send({ kind: 'post', contentType: 'image/jpeg', sizeBytes: body.length })
    .expect(201);
  await ctx.store.put(`${intent.body.key}/original`, body, 'image/jpeg');
  const done = await ctx.http().post('/storage/complete').set(a.auth).send({ key: intent.body.key }).expect(201);
  return done.body as { key: string };
}

/** Lets an account post again by moving its last post 25 hours into the past. */
export async function openCooldown(ctx: Ctx, a: Account) {
  await ctx.prisma.post.updateMany({
    where: { authorId: a.user.id },
    data: { createdAt: new Date(Date.now() - 25 * 3_600_000) },
  });
}

export async function post(ctx: Ctx, a: Account, body: Record<string, unknown> = {}) {
  await openCooldown(ctx, a);
  const res = await ctx
    .http()
    .post('/posts')
    .set(a.auth)
    .send({ text: 'Walked the shoreline before work.', mood: 'calm', ...body });
  return res;
}
