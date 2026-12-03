import { Ctx, createCtx, resetDb, signup, post, openCooldown, uploadPostPhoto, Account } from '../testing/helpers';

describe('posts', () => {
  let ctx: Ctx;
  beforeAll(async () => { ctx = await createCtx(); });
  afterAll(async () => { await ctx.app.close(); });
  beforeEach(() => resetDb(ctx));

  const create = (a: Account, body: Record<string, unknown>) =>
    ctx.http().post('/posts').set(a.auth).send(body);

  describe('writing', () => {
    it('needs exactly one mood word, letters only, 2 to 20, stored lowercase', async () => {
      const a = await signup(ctx);
      for (const mood of ['', 'a', 'two words', 'tired1', 'x'.repeat(21), 'mood!']) {
        const res = await create(a, { text: 'hi', mood });
        expect(res.status).toBe(400);
        expect(res.body.code).toBe('MOOD_INVALID');
      }
      expect((await create(a, { text: 'hi' })).status).toBe(400);
      const ok = await create(a, { text: 'hi', mood: 'Relieved' }).expect(201);
      expect(ok.body.mood).toBe('relieved');
      await openCooldown(ctx, a);
      expect((await create(a, { text: 'hi', mood: 'cansado' })).status).toBe(201);
      await openCooldown(ctx, a);
      expect((await create(a, { text: 'hi', mood: 'вдохновлён' })).status).toBe(201);
    });

    it('needs text unless there is a photo, and limits text length', async () => {
      const a = await signup(ctx);
      const empty = await create(a, { text: '   ', mood: 'calm' });
      expect(empty.body.code).toBe('EMPTY_POST');
      const long = await create(a, { text: 'x'.repeat(2001), mood: 'calm' });
      expect(long.body.code).toBe('TEXT_TOO_LONG');
      const photo = await uploadPostPhoto(ctx, a);
      const ok = await create(a, { mood: 'calm', photoKeys: [photo.key] }).expect(201);
      expect(ok.body.text).toBe('');
      expect(ok.body.images).toHaveLength(1);
    });

    it('stores an optional intent and rejects unknown ones', async () => {
      const a = await signup(ctx);
      expect((await create(a, { text: 'hi', mood: 'calm', intent: 'NOPE' })).status).toBe(400);
      const ok = await create(a, { text: 'hi', mood: 'calm', intent: 'ADVICE' }).expect(201);
      expect(ok.body.intent).toBe('ADVICE');
      await openCooldown(ctx, a);
      const none = await create(a, { text: 'again', mood: 'calm' }).expect(201);
      expect(none.body.intent).toBeNull();
    });

    it('parses up to five hashtags from the text', async () => {
      const a = await signup(ctx);
      const ok = await create(a, { text: 'Walk #Shoreline and #calm #shoreline', mood: 'calm' }).expect(201);
      expect(ok.body.hashtags.sort()).toEqual(['calm', 'shoreline']);
      await openCooldown(ctx, a);
      const many = await create(a, { text: '#a1 #b2 #c3 #d4 #e5 #f6', mood: 'calm' });
      expect(many.body.code).toBe('TOO_MANY_HASHTAGS');
    });
  });

  describe('the 24-hour wait', () => {
    it('allows one of two simultaneous posts and answers the other with the wait', async () => {
      const a = await signup(ctx);
      const results = await Promise.all([
        create(a, { text: 'one', mood: 'calm' }),
        create(a, { text: 'two', mood: 'calm' }),
      ]);
      const statuses = results.map((r) => r.status).sort();
      expect(statuses).toEqual([201, 429]);
      const refused = results.find((r) => r.status === 429)!;
      expect(refused.body.code).toBe('COOLDOWN');
      expect(refused.body.retryAfterSeconds).toBeGreaterThan(86_000);
      expect(await ctx.prisma.post.count()).toBe(1);
    });

    it('reports when the next post opens and keeps the wait after a delete', async () => {
      const a = await signup(ctx);
      expect((await ctx.http().get('/posts/cooldown').set(a.auth)).body.canPost).toBe(true);
      const made = await create(a, { text: 'one', mood: 'calm' }).expect(201);
      const wait = await ctx.http().get('/posts/cooldown').set(a.auth).expect(200);
      expect(wait.body.canPost).toBe(false);
      expect(wait.body.nextPostAt).toBeTruthy();
      await ctx.http().delete(`/posts/${made.body.id}`).set(a.auth).expect(200);
      expect((await ctx.http().get('/posts/cooldown').set(a.auth)).body.canPost).toBe(false);
      expect((await create(a, { text: 'two', mood: 'calm' })).status).toBe(429);
    });
  });

  describe('photos', () => {
    it('allows 10 and rejects 11', async () => {
      const a = await signup(ctx);
      const keys: string[] = [];
      for (let i = 0; i < 11; i++) keys.push((await uploadPostPhoto(ctx, a)).key);
      const eleven = await create(a, { mood: 'calm', photoKeys: keys });
      expect(eleven.body.code).toBe('TOO_MANY_PHOTOS');
      const ten = await create(a, { mood: 'calm', photoKeys: keys.slice(0, 10) }).expect(201);
      expect(ten.body.images.map((i: any) => i.position)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    });

    it('rejects another person’s photo key and a key used twice', async () => {
      const a = await signup(ctx);
      const b = await signup(ctx);
      const theirs = await uploadPostPhoto(ctx, b);
      expect((await create(a, { mood: 'calm', photoKeys: [theirs.key] })).status).toBe(400);
      const mine = await uploadPostPhoto(ctx, a);
      expect((await create(a, { mood: 'calm', photoKeys: [mine.key, mine.key] })).status).toBe(400);
      await create(a, { mood: 'calm', photoKeys: [mine.key] }).expect(201);
      await openCooldown(ctx, a);
      expect((await create(a, { mood: 'calm', photoKeys: [mine.key] })).status).toBe(400);
    });

    it('rejects wrong types, oversize grants and files that are not images', async () => {
      const a = await signup(ctx);
      const badType = await ctx.http().post('/storage/upload-intent').set(a.auth).send({ kind: 'post', contentType: 'image/gif', sizeBytes: 100 });
      expect(badType.status).toBe(400);
      const huge = await ctx.http().post('/storage/upload-intent').set(a.auth).send({ kind: 'post', contentType: 'image/jpeg', sizeBytes: 13 * 1024 * 1024 });
      expect(huge.status).toBe(400);
      const intent = await ctx.http().post('/storage/upload-intent').set(a.auth).send({ kind: 'post', contentType: 'image/jpeg', sizeBytes: 20 }).expect(201);
      await ctx.store.put(`${intent.body.key}/original`, Buffer.from('not an image at all'), 'image/jpeg');
      await ctx.http().post('/storage/complete').set(a.auth).send({ key: intent.body.key }).expect(400);
      expect(await ctx.store.head(`${intent.body.key}/original`)).toBeNull();
    });

    it('re-encodes, strips metadata and makes a feed size and a thumbnail', async () => {
      const a = await signup(ctx);
      const sharp = require('sharp');
      const big = await sharp({ create: { width: 3000, height: 2000, channels: 3, background: '#aa5522' } })
        .withMetadata({ exif: { IFD0: { Copyright: 'secret-camera-info' } } }).jpeg().toBuffer();
      const intent = await ctx.http().post('/storage/upload-intent').set(a.auth).send({ kind: 'post', contentType: 'image/jpeg', sizeBytes: big.length }).expect(201);
      await ctx.store.put(`${intent.body.key}/original`, big, 'image/jpeg');
      const done = await ctx.http().post('/storage/complete').set(a.auth).send({ key: intent.body.key }).expect(201);
      expect(done.body.width).toBe(1600);
      expect(done.body.height).toBe(1067);
      expect(done.body.placeholder).toMatch(/^#[0-9a-f]{6}$/);
      const feed = (await ctx.store.get(`${intent.body.key}/feed.jpg`))!.body;
      const thumb = await sharp((await ctx.store.get(`${intent.body.key}/thumb.jpg`))!.body).metadata();
      expect(thumb.width).toBe(400);
      expect(feed.includes(Buffer.from('secret-camera-info'))).toBe(false);
      expect(await ctx.store.head(`${intent.body.key}/original`)).toBeNull();
    });

    it('removes unattached uploads when they expire and photos when a post is deleted', async () => {
      const a = await signup(ctx);
      const orphan = await uploadPostPhoto(ctx, a);
      await ctx.prisma.upload.updateMany({ where: { key: orphan.key }, data: { expiresAt: new Date(Date.now() - 1000) } });
      expect(await ctx.storage.cleanupExpired()).toBe(1);
      expect(await ctx.store.head(`${orphan.key}/feed.jpg`)).toBeNull();

      const kept = await uploadPostPhoto(ctx, a);
      const made = await create(a, { mood: 'calm', photoKeys: [kept.key] }).expect(201);
      expect(await ctx.store.head(`${kept.key}/feed.jpg`)).not.toBeNull();
      await ctx.http().delete(`/posts/${made.body.id}`).set(a.auth).expect(200);
      expect(await ctx.store.head(`${kept.key}/feed.jpg`)).toBeNull();
      expect(await ctx.store.head(`${kept.key}/thumb.jpg`)).toBeNull();
      const row = await ctx.prisma.post.findUnique({ where: { id: made.body.id } });
      expect(row?.deletedAt).not.toBeNull();
      expect(row?.text).toBe('');
    });
  });

  describe('deleting', () => {
    it('lets only the owner delete, and removes replies with the post', async () => {
      const a = await signup(ctx);
      const b = await signup(ctx);
      const made = (await post(ctx, a)).body;
      await ctx.http().post(`/posts/${made.id}/replies`).set(b.auth).send({ text: 'a reply' }).expect(201);
      await ctx.http().delete(`/posts/${made.id}`).set(b.auth).expect(403);
      await ctx.http().delete(`/posts/${made.id}`).set(a.auth).expect(200);
      await ctx.http().get(`/posts/${made.id}`).set(b.auth).expect(404);
      expect(await ctx.prisma.reply.count()).toBe(0);
      expect((await ctx.http().get('/posts/feed').set(b.auth)).body.items).toHaveLength(0);
    });

    it('has no edit endpoint for posts or replies', async () => {
      const a = await signup(ctx);
      const made = (await post(ctx, a)).body;
      await ctx.http().patch(`/posts/${made.id}`).set(a.auth).send({ text: 'changed' }).expect(404);
      const reply = (await ctx.http().post(`/posts/${made.id}/replies`).set(a.auth).send({ text: 'mine' })).body;
      await ctx.http().patch(`/replies/${reply.id}`).set(a.auth).send({ text: 'changed' }).expect(404);
    });
  });

  describe('reading', () => {
    it('returns the post shape with public counts and the reader’s own state', async () => {
      const a = await signup(ctx);
      const b = await signup(ctx);
      const made = (await post(ctx, a, { intent: 'VENT' })).body;
      await ctx.http().post(`/posts/${made.id}/reaction`).set(b.auth).send({ type: 'LIKE' }).expect(201);
      await ctx.http().post(`/posts/${made.id}/cap`).set(b.auth).expect(201);
      await ctx.http().post(`/saved/${made.id}`).set(b.auth).expect(201);
      const seen = (await ctx.http().get(`/posts/${made.id}`).set(b.auth).expect(200)).body;
      expect(seen.counts).toEqual({ likes: 1, dislikes: 0, caps: 1, replies: 0, saves: 1 });
      expect(seen.me).toEqual({ reaction: 'LIKE', capped: true, saved: true, isAuthor: false, report: null });
      const other = (await ctx.http().get(`/posts/${made.id}`).set(a.auth)).body;
      expect(other.counts.likes).toBe(1); // counts are public
      expect(other.me.isAuthor).toBe(true);
      expect(seen.author).toEqual({ id: a.user.id, handle: a.user.handle, avatarId: a.user.avatarId });
      expect(JSON.stringify(seen)).not.toMatch(/passwordHash|email/);
    });

    it('changes a reaction between Like and Dislike and clears it by sending the same one', async () => {
      const a = await signup(ctx);
      const b = await signup(ctx);
      const p = (await post(ctx, a)).body;
      const react = (type: string | null) => ctx.http().post(`/posts/${p.id}/reaction`).set(b.auth).send({ type });
      expect((await react('LIKE')).body.counts).toMatchObject({ likes: 1, dislikes: 0 });
      expect((await react('DISLIKE')).body.counts).toMatchObject({ likes: 0, dislikes: 1 });
      expect((await react('DISLIKE')).body.counts).toMatchObject({ likes: 0, dislikes: 0 });
      expect((await react('HEART')).status).toBe(400);
      await react('LIKE');
      expect((await react(null)).body.reaction).toBeNull();
    });

    it('never removes a post because of Dislikes or Caps', async () => {
      const a = await signup(ctx);
      const p = (await post(ctx, a)).body;
      for (let i = 0; i < 3; i++) {
        const r = await signup(ctx);
        await ctx.http().post(`/posts/${p.id}/reaction`).set(r.auth).send({ type: 'DISLIKE' });
        await ctx.http().post(`/posts/${p.id}/cap`).set(r.auth);
      }
      const seen = (await ctx.http().get(`/posts/${p.id}`).set(a.auth).expect(200)).body;
      expect(seen.counts).toMatchObject({ dislikes: 3, caps: 3 });
    });

    it('lists the feed newest first and the popular feed by the placeholder score', async () => {
      const a = await signup(ctx);
      const b = await signup(ctx);
      const c = await signup(ctx);
      const first = (await post(ctx, a, { text: 'first' })).body;
      const second = (await post(ctx, b, { text: 'second' })).body;
      const feed = (await ctx.http().get('/posts/feed').set(c.auth)).body;
      expect(feed.items.map((i: any) => i.id)).toEqual([second.id, first.id]);
      await ctx.http().post(`/posts/${first.id}/replies`).set(c.auth).send({ text: 'r' });
      const popular = (await ctx.http().get('/posts/popular').set(c.auth)).body;
      expect(popular.items.map((i: any) => i.id)).toEqual([first.id, second.id]);
    });

    it('saves and unsaves posts and lists them newest first', async () => {
      const a = await signup(ctx);
      const b = await signup(ctx);
      const p = (await post(ctx, a)).body;
      await ctx.http().post(`/saved/${p.id}`).set(b.auth).expect(201);
      expect((await ctx.http().get('/saved').set(b.auth)).body.items).toHaveLength(1);
      await ctx.http().delete(`/saved/${p.id}`).set(b.auth).expect(200);
      expect((await ctx.http().get('/saved').set(b.auth)).body.items).toHaveLength(0);
    });
  });

  describe('replies', () => {
    it('lists oldest first with likes and lets only the owner delete', async () => {
      const a = await signup(ctx);
      const b = await signup(ctx);
      const p = (await post(ctx, a)).body;
      const r1 = (await ctx.http().post(`/posts/${p.id}/replies`).set(b.auth).send({ text: 'one' }).expect(201)).body;
      const r2 = (await ctx.http().post(`/posts/${p.id}/replies`).set(a.auth).send({ text: 'two' }).expect(201)).body;
      await ctx.http().post(`/replies/${r1.id}/like`).set(a.auth).expect(201);
      const list = (await ctx.http().get(`/posts/${p.id}/replies`).set(a.auth).expect(200)).body.items;
      expect(list.map((r: any) => r.text)).toEqual(['one', 'two']);
      expect(list[0].likes).toBe(1);
      expect(list[1].me.isAuthor).toBe(true);
      await ctx.http().delete(`/replies/${r1.id}`).set(a.auth).expect(403);
      await ctx.http().delete(`/replies/${r2.id}`).set(a.auth).expect(200);
      expect((await ctx.http().post(`/posts/${p.id}/replies`).set(b.auth).send({ text: 'x'.repeat(1001) })).status).toBe(400);
    });

    it('lets only the author of an advice post mark a reply helpful', async () => {
      const a = await signup(ctx);
      const b = await signup(ctx);
      const advice = (await post(ctx, a, { intent: 'ADVICE' })).body;
      const reply = (await ctx.http().post(`/posts/${advice.id}/replies`).set(b.auth).send({ text: 'try this' })).body;
      await ctx.http().post(`/replies/${reply.id}/helpful`).set(b.auth).expect(403);
      await ctx.http().post(`/replies/${reply.id}/helpful`).set(a.auth).expect(201);
      const list = (await ctx.http().get(`/posts/${advice.id}/replies`).set(b.auth)).body.items;
      expect(list[0].helpful).toBe(true);
      await ctx.http().delete(`/replies/${reply.id}/helpful`).set(a.auth).expect(200);

      const c = await signup(ctx);
      const vent = (await post(ctx, c, { intent: 'VENT' })).body;
      const r2 = (await ctx.http().post(`/posts/${vent.id}/replies`).set(b.auth).send({ text: 'hug' })).body;
      expect((await ctx.http().post(`/replies/${r2.id}/helpful`).set(c.auth)).status).toBe(400);
    });
  });

  describe('reports', () => {
    it('stores a report without changing the post, once per person, never for your own post', async () => {
      const a = await signup(ctx);
      const b = await signup(ctx);
      const p = (await post(ctx, a)).body;
      await ctx.http().post(`/posts/${p.id}/report`).set(a.auth).send({}).expect(403);
      await ctx.http().post(`/posts/${p.id}/report`).set(b.auth).send({ reason: 'x'.repeat(501) }).expect(400);
      await ctx.http().post(`/posts/${p.id}/report`).set(b.auth).send({ reason: 'Looks untrue' }).expect(201);
      const again = await ctx.http().post(`/posts/${p.id}/report`).set(b.auth).send({});
      expect(again.status).toBe(409);
      expect(again.body.code).toBe('ALREADY_REPORTED');
      const row = await ctx.prisma.post.findUnique({ where: { id: p.id } });
      expect(row?.deletedAt).toBeNull();
      const seen = await ctx.http().get(`/posts/${p.id}`).set(b.auth).expect(200);
      expect(seen.body.me.report).toEqual({ reason: 'Looks untrue' });
      const c = await signup(ctx);
      expect((await ctx.http().get(`/posts/${p.id}`).set(c.auth)).body.me.report).toBeNull();
      expect((await ctx.http().get(`/posts/${p.id}`).set(a.auth)).body.me.report).toBeNull();
      // Ordinary people cannot list reports.
      await ctx.http().get('/reports').set(b.auth).expect(404);
    });
  });

  describe('explore', () => {
    it('suggests recent mood words and hashtags and finds posts, moods, hashtags and people', async () => {
      const a = await signup(ctx);
      const b = await signup(ctx);
      await post(ctx, a, { text: 'Quiet shoreline morning #shoreline', mood: 'calm' });
      await post(ctx, b, { text: 'Loud city night', mood: 'restless' });
      const sug = (await ctx.http().get('/explore').set(a.auth).expect(200)).body;
      expect(sug.moods.map((m: any) => m.word).sort()).toEqual(['calm', 'restless']);
      expect(sug.hashtags).toEqual([{ slug: 'shoreline', count: 1 }]);
      const found = (await ctx.http().get('/search').query({ q: 'shoreline' }).set(b.auth).expect(200)).body;
      expect(found.posts).toHaveLength(1);
      expect(found.hashtags[0].slug).toBe('shoreline');
      const mood = (await ctx.http().get('/search').query({ q: 'cal' }).set(b.auth)).body;
      expect(mood.moods[0]).toEqual({ word: 'calm', count: 1 });
      const people = (await ctx.http().get('/search').query({ q: a.user.handle.slice(0, 5) }).set(b.auth)).body;
      expect(people.people.map((p: any) => p.id)).toContain(a.user.id);
      const page = (await ctx.http().get('/moods/Restless/posts').set(a.auth).expect(200)).body;
      expect(page).toMatchObject({ word: 'restless', count: 1 });
      const tag = (await ctx.http().get('/hashtags/shoreline/posts').set(a.auth).expect(200)).body;
      expect(tag.count).toBe(1);
    });
  });
});
