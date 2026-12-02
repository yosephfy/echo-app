import { Ctx, createCtx, resetDb, signup, PASSWORD } from '../testing/helpers';

describe('auth', () => {
  let ctx: Ctx;
  beforeAll(async () => { ctx = await createCtx(); });
  afterAll(async () => { await ctx.app.close(); });
  beforeEach(() => resetDb(ctx));

  const start = (email: string, password = PASSWORD) =>
    ctx.http().post('/auth/register/start').send({ email, password });

  it('refuses 9 characters and accepts 10, with spaces and symbols allowed', async () => {
    const short = await start('a@example.com', 'abcdefghi');
    expect(short.status).toBe(400);
    expect(short.body.code).toBe('TOO_SHORT');
    await start('a@example.com', 'mn3kq9zxpl').expect(200);
    await start('b@example.com', 'p@ss w0rd! ok').expect(200);
  });

  it('refuses common passwords and a password equal to the email', async () => {
    expect((await start('a@example.com', 'password123')).body.code).toBe('TOO_COMMON');
    expect((await start('a@example.com', 'aaaaaaaaaaaa')).body.code).toBe('TOO_COMMON');
    expect((await start('longer-address@example.com', 'longer-address@example.com')).body.code).toBe('SAME_AS_EMAIL');
  });

  it('creates no account until the code is confirmed', async () => {
    await start('new@example.com').expect(200);
    expect(await ctx.prisma.user.count()).toBe(0);
    const code = ctx.mail.peek('new@example.com')!;
    expect(code).toMatch(/^\d{6}$/);
    const res = await ctx.http().post('/auth/register/verify').send({ email: 'new@example.com', code }).expect(201);
    expect(res.body.user).toMatchObject({ email: 'new@example.com' });
    expect(res.body.user.handle).toMatch(/^[A-Z][a-z]+[A-Z][a-z]+\d{2,3}$/);
    expect(res.body.user.avatarId).toMatch(/^a\d{2}$/);
    expect(res.body.user.passwordHash).toBeUndefined();
    expect(await ctx.prisma.user.count()).toBe(1);
    // The code works once.
    await ctx.http().post('/auth/register/verify').send({ email: 'new@example.com', code }).expect(400);
  });

  it('refuses wrong, expired and replaced codes', async () => {
    await start('c@example.com').expect(200);
    const first = ctx.mail.peek('c@example.com')!;
    const wrong = first === '000000' ? '111111' : '000000';
    const w = await ctx.http().post('/auth/register/verify').send({ email: 'c@example.com', code: wrong });
    expect(w.status).toBe(400);
    expect(w.body.code).toBe('CODE_WRONG');

    // A resend invalidates the old code (after the wait).
    await ctx.prisma.emailCode.updateMany({ data: { lastSentAt: new Date(Date.now() - 61_000) } });
    await ctx.http().post('/auth/register/resend').send({ email: 'c@example.com' }).expect(200);
    const second = ctx.mail.peek('c@example.com')!;
    if (second !== first) {
      const old = await ctx.http().post('/auth/register/verify').send({ email: 'c@example.com', code: first });
      expect(old.body.code).toBe('CODE_WRONG');
    }
    // Expired.
    await ctx.prisma.emailCode.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });
    const exp = await ctx.http().post('/auth/register/verify').send({ email: 'c@example.com', code: second });
    expect(exp.body.code).toBe('CODE_EXPIRED');
  });

  it('burns a code after 5 wrong tries', async () => {
    await start('d@example.com').expect(200);
    const code = ctx.mail.peek('d@example.com')!;
    const wrong = code === '000000' ? '111111' : '000000';
    for (let i = 0; i < 5; i++) {
      await ctx.http().post('/auth/register/verify').send({ email: 'd@example.com', code: wrong }).expect(400);
    }
    const res = await ctx.http().post('/auth/register/verify').send({ email: 'd@example.com', code });
    expect(res.body.code).toBe('CODE_EXPIRED');
  });

  it('makes people wait 60 seconds for a new code and allows 5 an hour', async () => {
    await start('e@example.com').expect(200);
    const tooSoon = await ctx.http().post('/auth/register/resend').send({ email: 'e@example.com' });
    expect(tooSoon.status).toBe(429);
    expect(tooSoon.body.retryAfterSeconds).toBeGreaterThan(0);
    for (let i = 0; i < 4; i++) {
      await ctx.prisma.emailCode.updateMany({ data: { lastSentAt: new Date(Date.now() - 61_000) } });
      await ctx.http().post('/auth/register/resend').send({ email: 'e@example.com' }).expect(200);
    }
    await ctx.prisma.emailCode.updateMany({ data: { lastSentAt: new Date(Date.now() - 61_000) } });
    const sixth = await ctx.http().post('/auth/register/resend').send({ email: 'e@example.com' });
    expect(sixth.status).toBe(429);
  });

  it('says when an email already has an account', async () => {
    await signup(ctx, 'taken@example.com');
    const res = await start('taken@example.com');
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('EMAIL_TAKEN');
  });

  it('signs in and gives one message for any wrong credential', async () => {
    const a = await signup(ctx, 'f@example.com');
    await ctx.http().post('/auth/login').send({ email: 'f@example.com', password: a.password }).expect(200);
    const bad = await ctx.http().post('/auth/login').send({ email: 'f@example.com', password: 'not the password' });
    const none = await ctx.http().post('/auth/login').send({ email: 'nobody@example.com', password: 'not the password' });
    expect(bad.status).toBe(401);
    expect(none.status).toBe(401);
    expect(bad.body.message).toBe(none.body.message);
  });

  it('answers forgot-password the same whether or not the email has an account', async () => {
    await signup(ctx, 'g@example.com');
    const has = await ctx.http().post('/auth/password/forgot').send({ email: 'g@example.com' });
    const hasNot = await ctx.http().post('/auth/password/forgot').send({ email: 'nobody@example.com' });
    expect(has.status).toBe(200);
    expect(hasNot.status).toBe(200);
    expect(has.body).toEqual(hasNot.body);
    expect(ctx.mail.peek('nobody@example.com')).toBeUndefined();
    expect(ctx.mail.peek('g@example.com')).toMatch(/^\d{6}$/);
  });

  it('resets a password with the code and ends every older session', async () => {
    const a = await signup(ctx, 'h@example.com');
    await ctx.http().get('/users/me').set(a.auth).expect(200);
    await ctx.http().post('/auth/password/forgot').send({ email: 'h@example.com' }).expect(200);
    const code = ctx.mail.peek('h@example.com')!;
    const wrong = code === '000000' ? '111111' : '000000';
    await ctx.http().post('/auth/password/verify').send({ email: 'h@example.com', code: wrong }).expect(400);
    const verified = await ctx.http().post('/auth/password/verify').send({ email: 'h@example.com', code }).expect(200);
    const short = await ctx.http().post('/auth/password/reset').send({ resetToken: verified.body.resetToken, password: 'short' });
    expect(short.body.code).toBe('TOO_SHORT');
    await new Promise((r) => setTimeout(r, 1100)); // tokens carry whole seconds
    await ctx.http().post('/auth/password/reset').send({ resetToken: verified.body.resetToken, password: 'a brand new phrase' }).expect(200);
    // The reset token cannot be used twice.
    await ctx.http().post('/auth/password/reset').send({ resetToken: verified.body.resetToken, password: 'another new phrase' }).expect(400);
    await ctx.http().get('/users/me').set(a.auth).expect(401);
    await ctx.http().post('/auth/login').send({ email: 'h@example.com', password: a.password }).expect(401);
    await ctx.http().post('/auth/login').send({ email: 'h@example.com', password: 'a brand new phrase' }).expect(200);
  });

  it('does not accept a reset token as a session token', async () => {
    const a = await signup(ctx, 'i@example.com');
    await ctx.http().post('/auth/password/forgot').send({ email: 'i@example.com' });
    const verified = await ctx.http().post('/auth/password/verify').send({ email: 'i@example.com', code: ctx.mail.peek('i@example.com')! }).expect(200);
    await ctx.http().get('/users/me').set('Authorization', `Bearer ${verified.body.resetToken}`).expect(401);
    void a;
  });
});
