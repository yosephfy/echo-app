import { Ctx, createCtx, resetDb, signup, post } from '../testing/helpers';

describe('users', () => {
  let ctx: Ctx;
  beforeAll(async () => { ctx = await createCtx(); });
  afterAll(async () => { await ctx.app.close(); });
  beforeEach(() => resetDb(ctx));

  it('never lets a handle be typed, only rolled and confirmed', async () => {
    const a = await signup(ctx);
    const roll = await ctx.http().post('/users/me/handle/roll').set(a.auth).expect(201);
    expect(roll.body.handle).toMatch(/^[A-Z][a-z]+[A-Z][a-z]+\d{2,3}$/);
    // Rolling alone changes nothing.
    expect((await ctx.http().get('/users/me').set(a.auth)).body.handle).toBe(a.user.handle);
    // A typed handle is ignored by the profile endpoint.
    await ctx.http().patch('/users/me/profile').set(a.auth).send({ bio: 'hello', handle: 'TypedByHand99' }).expect(200);
    expect((await ctx.http().get('/users/me').set(a.auth)).body.handle).toBe(a.user.handle);
    // A made-up token is refused.
    await ctx.http().post('/users/me/handle/confirm').set(a.auth).send({ token: 'abc' }).expect(400);
    const done = await ctx.http().post('/users/me/handle/confirm').set(a.auth).send({ token: roll.body.token }).expect(201);
    expect(done.body.handle).toBe(roll.body.handle);
    // Another person cannot use someone else's roll token.
    const b = await signup(ctx);
    await ctx.http().post('/users/me/handle/confirm').set(b.auth).send({ token: roll.body.token }).expect(400);
  });

  it('shows the new handle on past posts', async () => {
    const a = await signup(ctx);
    await post(ctx, a).then((r) => expect(r.status).toBe(201));
    const roll = await ctx.http().post('/users/me/handle/roll').set(a.auth);
    await ctx.http().post('/users/me/handle/confirm').set(a.auth).send({ token: roll.body.token }).expect(201);
    const feed = await ctx.http().get('/posts/mine').set(a.auth).expect(200);
    expect(feed.body.items[0].author.handle).toBe(roll.body.handle);
  });

  it('accepts only avatars from the list and a bio up to 300 characters', async () => {
    const a = await signup(ctx);
    await ctx.http().patch('/users/me/avatar').set(a.auth).send({ avatarId: 'a05' }).expect(200);
    await ctx.http().patch('/users/me/avatar').set(a.auth).send({ avatarId: 'https://x.test/me.png' }).expect(400);
    await ctx.http().patch('/users/me/profile').set(a.auth).send({ bio: 'x'.repeat(300) }).expect(200);
    await ctx.http().patch('/users/me/profile').set(a.auth).send({ bio: 'x'.repeat(301) }).expect(400);
  });

  it('cannot change the email through any field', async () => {
    const a = await signup(ctx, 'keep@example.com');
    await new Promise((r) => setTimeout(r, 1100));
    await ctx.http().patch('/users/me/credentials').set(a.auth)
      .send({ email: 'new@example.com', currentPassword: a.password, password: 'a different phrase' }).expect(200);
    const me = await ctx.http().get('/users/me').set(a.auth).expect(401); // old token ends on change
    void me;
    const login = await ctx.http().post('/auth/login').send({ email: 'keep@example.com', password: 'a different phrase' }).expect(200);
    expect(login.body.user.email).toBe('keep@example.com');
  });

  it('keeps this device signed in after a password change and checks the current password', async () => {
    const a = await signup(ctx);
    const wrong = await ctx.http().patch('/users/me/credentials').set(a.auth).send({ currentPassword: 'nope nope nope', password: 'a different phrase' });
    expect(wrong.status).toBe(401);
    expect(wrong.body.code).toBe('WRONG_PASSWORD');
    await new Promise((r) => setTimeout(r, 1100));
    const ok = await ctx.http().patch('/users/me/credentials').set(a.auth).send({ currentPassword: a.password, password: 'a different phrase' }).expect(200);
    await ctx.http().get('/users/me').set({ Authorization: `Bearer ${ok.body.access_token}` }).expect(200);
  });

  it('shows an author profile with bio and mood words and no counts', async () => {
    const a = await signup(ctx);
    const b = await signup(ctx);
    await ctx.http().patch('/users/me/profile').set(a.auth).send({ bio: 'Learning to answer honestly.' });
    await post(ctx, a, { mood: 'restless' });
    await post(ctx, a, { mood: 'restless' });
    await post(ctx, a, { mood: 'curious' });
    const res = await ctx.http().get(`/users/by-handle/${a.user.handle}`).set(b.auth).expect(200);
    expect(res.body).toMatchObject({ handle: a.user.handle, bio: 'Learning to answer honestly.', moodWords: ['restless', 'curious'] });
    expect(res.body.email).toBeUndefined();
    expect(Object.keys(res.body)).not.toEqual(expect.arrayContaining(['postCount', 'posts']));
  });

  it('deletes an account only with the password and removes everything', async () => {
    const a = await signup(ctx);
    const b = await signup(ctx);
    await post(ctx, a);
    await ctx.http().delete('/users/me').set(a.auth).send({ password: 'wrong wrong wrong' }).expect(401);
    await ctx.http().delete('/users/me').set(a.auth).send({ password: a.password }).expect(200);
    expect(await ctx.prisma.user.count({ where: { id: a.user.id } })).toBe(0);
    expect(await ctx.prisma.post.count()).toBe(0);
    await ctx.http().get('/users/me').set(a.auth).expect(401);
    await ctx.http().get(`/users/by-handle/${a.user.handle}`).set(b.auth).expect(404);
  });

  it('finds people by handle and leaves out blocked ones', async () => {
    const a = await signup(ctx);
    const b = await signup(ctx);
    const prefix = b.user.handle.slice(0, 4);
    const found = await ctx.http().get('/users/search').query({ q: prefix }).set(a.auth).expect(200);
    expect(found.body.map((u: any) => u.id)).toContain(b.user.id);
    await ctx.http().post('/relations').set(a.auth).send({ userId: b.user.id, kind: 'BLOCK' }).expect(201);
    const again = await ctx.http().get('/users/search').query({ q: prefix }).set(a.auth);
    expect(again.body.map((u: any) => u.id)).not.toContain(b.user.id);
  });
});
