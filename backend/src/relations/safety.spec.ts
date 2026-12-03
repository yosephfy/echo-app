import { Ctx, createCtx, resetDb, signup, post } from '../testing/helpers';

describe('mute and block', () => {
  let ctx: Ctx;
  beforeAll(async () => { ctx = await createCtx(); });
  afterAll(async () => { await ctx.app.close(); });
  beforeEach(() => resetDb(ctx));

  const rel = (a: any, userId: string, kind: string) =>
    ctx.http().post('/relations').set(a.auth).send({ userId, kind });
  const ids = async (a: any, path: string) =>
    (await ctx.http().get(path).set(a.auth).expect(200)).body.items.map((i: any) => i.id);

  it('mute hides their posts and replies from you only, and nothing else changes', async () => {
    const a = await signup(ctx);
    const b = await signup(ctx);
    const pb = (await post(ctx, b)).body;
    const pa = (await post(ctx, a)).body;
    await rel(a, b.user.id, 'MUTE').expect(201);
    expect(await ids(a, '/posts/feed')).toEqual([pa.id]);
    expect(await ids(b, '/posts/feed')).toEqual(expect.arrayContaining([pa.id, pb.id]));
    await ctx.http().get(`/posts/${pb.id}`).set(a.auth).expect(404);
    // They can still message you and see your profile.
    await ctx.http().post('/chats/start').set(b.auth).send({ peerUserId: a.user.id }).expect(201);
    await ctx.http().get(`/users/by-handle/${b.user.handle}`).set(a.auth).expect(200);
    // Replies from a muted person are hidden under other people's posts.
    const c = await signup(ctx);
    const pc = (await post(ctx, c)).body;
    await ctx.http().post(`/posts/${pc.id}/replies`).set(b.auth).send({ text: 'from muted' });
    expect((await ctx.http().get(`/posts/${pc.id}/replies`).set(a.auth)).body.items).toHaveLength(0);
    expect((await ctx.http().get(`/posts/${pc.id}/replies`).set(c.auth)).body.items).toHaveLength(1);
  });

  it('block hides both sides’ posts and search results; the blocked person can’t see the blocker’s profile', async () => {
    const a = await signup(ctx);
    const b = await signup(ctx);
    const pa = (await post(ctx, a)).body;
    const pb = (await post(ctx, b)).body;
    await rel(a, b.user.id, 'BLOCK').expect(201);
    await ctx.http().get(`/posts/${pb.id}`).set(a.auth).expect(404);
    await ctx.http().get(`/posts/${pa.id}`).set(b.auth).expect(404);
    expect(await ids(b, '/posts/feed')).toEqual([pb.id]);
    await ctx.http().get(`/users/by-handle/${a.user.handle}`).set(b.auth).expect(404);
    // The one who blocked sees only the name card, to unblock: no mood words, no posts.
    const card = (await ctx.http().get(`/users/by-handle/${b.user.handle}`).set(a.auth).expect(200)).body;
    expect(card).toMatchObject({ handle: b.user.handle, relation: 'BLOCK', moodWords: [] });
    expect((await ctx.http().get(`/posts/by-handle/${b.user.handle}`).set(a.auth)).body.items ?? []).toHaveLength(0);
    expect((await ctx.http().get('/search').query({ q: 'a' }).set(b.auth)).body.posts.map((p: any) => p.id)).not.toContain(pa.id);
  });

  it('block ends messaging both ways and removes the chat from the list; unblock restores it', async () => {
    const a = await signup(ctx);
    const b = await signup(ctx);
    const chat = (await ctx.http().post('/chats/start').set(a.auth).send({ peerUserId: b.user.id }).expect(201)).body;
    await ctx.http().post(`/chats/${chat.id}/messages`).set(a.auth).send({ body: 'hi', clientToken: 't1' }).expect(201);
    expect((await ctx.http().get('/chats').set(b.auth)).body.items).toHaveLength(1);
    await rel(b, a.user.id, 'BLOCK').expect(201);
    expect((await ctx.http().get('/chats').set(a.auth)).body.items).toHaveLength(0);
    expect((await ctx.http().get('/chats').set(b.auth)).body.items).toHaveLength(0);
    const refused = await ctx.http().post(`/chats/${chat.id}/messages`).set(a.auth).send({ body: 'hello?', clientToken: 't2' });
    expect(refused.status).toBe(403);
    expect(refused.body.code).toBe('BLOCKED');
    expect((await ctx.http().post(`/chats/${chat.id}/messages`).set(b.auth).send({ body: 'x', clientToken: 't3' })).status).toBe(403);
    expect((await ctx.http().post('/chats/start').set(a.auth).send({ peerUserId: b.user.id })).status).toBe(403);
    await ctx.http().delete(`/relations/${a.user.id}`).set(b.auth).expect(200);
    expect((await ctx.http().get('/chats').set(a.auth)).body.items).toHaveLength(1);
    await ctx.http().post(`/chats/${chat.id}/messages`).set(a.auth).send({ body: 'back', clientToken: 't4' }).expect(201);
  });

  it('lists who you muted or blocked and lets you undo it; neither person is told', async () => {
    const a = await signup(ctx);
    const b = await signup(ctx);
    const c = await signup(ctx);
    await rel(a, b.user.id, 'MUTE').expect(201);
    await rel(a, c.user.id, 'BLOCK').expect(201);
    const list = (await ctx.http().get('/relations').set(a.auth)).body.items;
    expect(list.map((r: any) => [r.user.id, r.kind]).sort()).toEqual([[b.user.id, 'MUTE'], [c.user.id, 'BLOCK']].sort());
    expect((await ctx.http().get('/relations').set(b.auth)).body.items).toEqual([]);
    await rel(a, b.user.id, 'BLOCK').expect(201); // block replaces mute
    expect((await ctx.http().get('/relations').set(a.auth)).body.items.filter((r: any) => r.kind === 'BLOCK')).toHaveLength(2);
    await ctx.http().delete(`/relations/${b.user.id}`).set(a.auth).expect(200);
    expect((await ctx.http().get('/relations').set(a.auth)).body.items).toHaveLength(1);
    await rel(a, a.user.id, 'MUTE').expect(400);
  });
});
