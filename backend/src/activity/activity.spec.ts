import { Ctx, createCtx, resetDb, signup, post } from '../testing/helpers';

describe('activity', () => {
  let ctx: Ctx;
  beforeAll(async () => { ctx = await createCtx(); });
  afterAll(async () => { await ctx.app.close(); });
  beforeEach(() => resetDb(ctx));

  const list = async (a: any) => (await ctx.http().get('/activity').set(a.auth).expect(200)).body.items as any[];
  const count = async (a: any) => (await ctx.http().get('/activity/count').set(a.auth).expect(200)).body.count as number;

  it('shows replies to your post, helpful marks on your reply and grouped likes, newest first', async () => {
    const a = await signup(ctx);
    const b = await signup(ctx);
    const c = await signup(ctx);
    const advice = (await post(ctx, a, { intent: 'ADVICE' })).body;
    // b replies to a's post; a marks it helpful; b and c like the post.
    const reply = (await ctx.http().post(`/posts/${advice.id}/replies`).set(b.auth).send({ text: 'Tell her the date.' })).body;
    await ctx.http().post(`/replies/${reply.id}/helpful`).set(a.auth).expect(201);
    await ctx.http().post(`/posts/${advice.id}/reaction`).set(b.auth).send({ type: 'LIKE' });
    await ctx.http().post(`/posts/${advice.id}/reaction`).set(c.auth).send({ type: 'LIKE' });
    // a also replied to someone else's post and b liked that reply.
    const bp = (await post(ctx, b)).body;
    const ar = (await ctx.http().post(`/posts/${bp.id}/replies`).set(a.auth).send({ text: 'Walk first.' })).body;
    await ctx.http().post(`/replies/${ar.id}/like`).set(b.auth);
    await ctx.http().post(`/replies/${ar.id}/like`).set(c.auth);

    const forA = await list(a);
    const types = forA.map((i) => `${i.type}:${i.target}${i.count ? ':' + i.count : ''}`);
    expect(types).toEqual(expect.arrayContaining(['reply:post', 'likes:post:2', 'likes:reply:2']));
    expect(forA.find((i) => i.type === 'reply')).toMatchObject({ actor: { handle: b.user.handle }, snippet: 'Tell her the date.' });
    // Likes are a group and never list names.
    expect(JSON.stringify(forA.find((i) => i.type === 'likes'))).not.toContain(b.user.handle);

    const forB = await list(b);
    expect(forB.find((i) => i.type === 'helpful')).toMatchObject({ target: 'reply', snippet: 'Tell her the date.' });
    for (const items of [forA, forB]) {
      const times = items.map((i) => new Date(i.at).getTime());
      expect([...times].sort((x, y) => y - x)).toEqual(times);
    }
  });

  it('never creates an item for a dislike or a cap, or for your own actions', async () => {
    const a = await signup(ctx);
    const b = await signup(ctx);
    const p = (await post(ctx, a)).body;
    await ctx.http().post(`/posts/${p.id}/reaction`).set(b.auth).send({ type: 'DISLIKE' });
    await ctx.http().post(`/posts/${p.id}/cap`).set(b.auth);
    await ctx.http().post(`/posts/${p.id}/replies`).set(a.auth).send({ text: 'my own reply' });
    await ctx.http().post(`/posts/${p.id}/reaction`).set(a.auth).send({ type: 'LIKE' });
    expect(await list(a)).toEqual([]);
    expect(await count(a)).toBe(0);
  });

  it('counts new items and marks them seen when the screen opens', async () => {
    const a = await signup(ctx);
    const b = await signup(ctx);
    const p = (await post(ctx, a)).body;
    await new Promise((r) => setTimeout(r, 20));
    await ctx.http().post(`/posts/${p.id}/replies`).set(b.auth).send({ text: 'one' });
    await ctx.http().post(`/posts/${p.id}/reaction`).set(b.auth).send({ type: 'LIKE' });
    expect(await count(a)).toBe(2);
    expect((await list(a)).every((i) => i.isNew)).toBe(true);
    await ctx.http().post('/activity/seen').set(a.auth).expect(201);
    expect(await count(a)).toBe(0);
    expect((await list(a)).every((i) => !i.isNew)).toBe(true);
    await new Promise((r) => setTimeout(r, 20));
    await ctx.http().post(`/posts/${p.id}/replies`).set(b.auth).send({ text: 'two' });
    expect(await count(a)).toBe(1);
  });

  it('leaves out blocked and muted people and posts that were deleted', async () => {
    const a = await signup(ctx);
    const b = await signup(ctx);
    const c = await signup(ctx);
    const p = (await post(ctx, a)).body;
    await ctx.http().post(`/posts/${p.id}/replies`).set(b.auth).send({ text: 'from b' });
    await ctx.http().post(`/posts/${p.id}/replies`).set(c.auth).send({ text: 'from c' });
    expect(await list(a)).toHaveLength(2);
    await ctx.http().post('/relations').set(a.auth).send({ userId: b.user.id, kind: 'MUTE' });
    expect((await list(a)).map((i) => i.actor.handle)).toEqual([c.user.handle]);
    await ctx.http().delete(`/posts/${p.id}`).set(a.auth).expect(200);
    expect(await list(a)).toEqual([]);
  });
});
