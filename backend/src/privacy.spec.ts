import { Ctx, createCtx, resetDb, signup, post } from './testing/helpers';

/** No response another person can reach carries an email, a password hash or a token. */
describe('private fields', () => {
  let ctx: Ctx;
  beforeAll(async () => { ctx = await createCtx(); });
  afterAll(async () => { await ctx.app.close(); });
  beforeEach(() => resetDb(ctx));

  const SECRET = /passwordHash|"email"|@example\.com|access_token|resetToken/;

  it('keeps emails, hashes and tokens out of every response about other people', async () => {
    const a = await signup(ctx, 'author@example.com');
    const b = await signup(ctx, 'reader@example.com');
    await ctx.http().patch('/users/me/profile').set(a.auth).send({ bio: 'Hello' });
    const p = (await post(ctx, a, { text: 'A post #family', intent: 'ADVICE' })).body;
    await ctx.http().post(`/posts/${p.id}/replies`).set(b.auth).send({ text: 'A reply' }).expect(201);
    await ctx.http().post(`/posts/${p.id}/reactions`).set(b.auth).send({ type: 'LIKE' });
    const chat = (await ctx.http().post('/chats/start').set(b.auth).send({ peerUserId: a.user.id }).expect(201)).body;
    await ctx.http().post(`/chats/${chat.id}/messages`).set(b.auth).send({ body: 'hi', clientToken: 'x1' }).expect(201);
    const c = await signup(ctx, 'muted@example.com');
    await ctx.http().post('/relations').set(b.auth).send({ userId: c.user.id, kind: 'MUTE' }).expect(201);

    const seenByB = [
      '/posts/feed', '/posts/popular', `/posts/${p.id}`, `/posts/${p.id}/replies`, '/saved', `/posts/by-handle/${a.user.handle}`,
      `/users/by-handle/${a.user.handle}`, `/users/search?q=${a.user.handle.slice(0, 4)}`, '/explore',
      '/search?q=family', '/hashtags/family/posts', '/moods/calm/posts', '/chats', `/chats/${chat.id}/messages`, '/relations',
    ];
    const seenByA = ['/activity', '/activity/count', '/chats', `/chats/${chat.id}/messages`, `/posts/${p.id}/replies`];
    for (const [who, paths] of [[b, seenByB], [a, seenByA]] as const) {
      for (const path of paths) {
        const res = await ctx.http().get(path).set(who.auth);
        expect({ path, status: res.status }).toEqual({ path, status: 200 });
        expect({ path, body: JSON.stringify(res.body) }).not.toEqual({ path, body: expect.stringMatching(SECRET) });
      }
    }
  });

  it('shows your own email only on your own account', async () => {
    const a = await signup(ctx, 'me@example.com');
    const me = await ctx.http().get('/users/me').set(a.auth).expect(200);
    expect(me.body.email).toBe('me@example.com');
    expect(me.body.passwordHash).toBeUndefined();
  });
});
