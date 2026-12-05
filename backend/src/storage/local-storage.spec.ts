import { mkdtemp, rm } from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import request = require('supertest');
import { Ctx, createCtx, jpeg, resetDb, signup } from '../testing/helpers';
import { createObjectStore, DiskObjectStore } from './object-store';

/** STORAGE_DRIVER=disk: the local stand-in for the bucket, used by `npm run dev`. */
describe('local disk storage', () => {
  let ctx: Ctx;
  let dir: string;
  let memory: unknown;
  beforeAll(async () => {
    ctx = await createCtx();
    dir = await mkdtemp(path.join(os.tmpdir(), 'echo-disk-'));
    const { port } = ctx.app.getHttpServer().address();
    process.env.STORAGE_DIR = dir;
    process.env.LOCAL_STORAGE_URL = `http://127.0.0.1:${port}`;
    memory = ctx.storage.store;
    (ctx.storage as any).store = new DiskObjectStore();
  });
  afterAll(async () => {
    (ctx.storage as any).store = memory;
    delete process.env.STORAGE_DIR;
    delete process.env.LOCAL_STORAGE_URL;
    await ctx.app.close();
    if (dir) await rm(dir, { recursive: true, force: true });
  });
  beforeEach(() => resetDb(ctx));

  const pathOf = (url: string) => {
    const u = new URL(url);
    return u.pathname + u.search;
  };

  it('uploads through the signed link, finishes the photo and serves it back', async () => {
    const a = await signup(ctx);
    const body = await jpeg(400, 300);
    const intent = (
      await ctx
        .http()
        .post('/storage/upload-intent')
        .set(a.auth)
        .send({
          kind: 'post',
          contentType: 'image/jpeg',
          sizeBytes: body.length,
        })
        .expect(201)
    ).body;
    expect(intent.uploadUrl).toContain('/storage/local/');
    await ctx
      .http()
      .put(pathOf(intent.uploadUrl))
      .set('Content-Type', 'image/jpeg')
      .send(body)
      .expect(200);
    const done = (
      await ctx
        .http()
        .post('/storage/complete')
        .set(a.auth)
        .send({ key: intent.key })
        .expect(201)
    ).body;
    const photo = await ctx.http().get(pathOf(done.url)).expect(200);
    expect(photo.headers['content-type']).toBe('image/jpeg');
    expect(photo.body.length).toBeGreaterThan(0);
  });

  it('refuses a changed signature, an expired link and more bytes than the grant', async () => {
    const a = await signup(ctx);
    const body = await jpeg();
    const intent = (
      await ctx
        .http()
        .post('/storage/upload-intent')
        .set(a.auth)
        .send({
          kind: 'post',
          contentType: 'image/jpeg',
          sizeBytes: body.length,
        })
        .expect(201)
    ).body;
    const bad = pathOf(intent.uploadUrl).replace(
      /sig=([0-9a-f])/,
      (_m, c) => `sig=${c === 'a' ? 'b' : 'a'}`,
    );
    await ctx
      .http()
      .put(bad)
      .set('Content-Type', 'image/jpeg')
      .send(body)
      .expect(403);
    const expired = pathOf(intent.uploadUrl).replace(/exp=\d+/, 'exp=1');
    await ctx
      .http()
      .put(expired)
      .set('Content-Type', 'image/jpeg')
      .send(body)
      .expect(403);
    await ctx
      .http()
      .put(pathOf(intent.uploadUrl))
      .set('Content-Type', 'image/jpeg')
      .send(Buffer.concat([body, body]))
      .expect(413);
  });

  it('keeps keys inside the storage folder and deletes folders and files', async () => {
    const disk = (ctx.storage as any).store as DiskObjectStore;
    expect(() => disk.file('../outside')).toThrow();
    await disk.put('users/u1/a/original', Buffer.from('x'), 'image/jpeg');
    await disk.put('chat/u1/c1/f.jpg', Buffer.from('y'), 'image/png');
    expect(await disk.head('chat/u1/c1/f.jpg')).toEqual({
      size: 1,
      contentType: 'image/png',
    });
    await disk.deletePrefix('users/u1/');
    await disk.deletePrefix('chat/u1/c1/f.jpg');
    expect(await disk.get('users/u1/a/original')).toBeNull();
    expect(await disk.get('chat/u1/c1/f.jpg')).toBeNull();
  });

  it('is refused in production, and the route is closed with any other driver', async () => {
    const env = {
      driver: process.env.STORAGE_DRIVER,
      node: process.env.NODE_ENV,
    };
    process.env.STORAGE_DRIVER = 'disk';
    process.env.NODE_ENV = 'production';
    try {
      expect(() => createObjectStore()).toThrow(/local development only/);
    } finally {
      process.env.STORAGE_DRIVER = env.driver;
      process.env.NODE_ENV = env.node;
    }
    (ctx.storage as any).store = memory;
    try {
      await request(ctx.app.getHttpServer())
        .get('/storage/local/users/x/feed.jpg?exp=9999999999&sig=0')
        .expect(404);
    } finally {
      (ctx.storage as any).store = new DiskObjectStore();
    }
  });
});
