import { io, Socket } from 'socket.io-client';
import { AddressInfo } from 'node:net';
import { Ctx, createCtx, resetDb, signup, Account } from '../testing/helpers';

describe('realtime sockets', () => {
  let ctx: Ctx;
  let url: string;
  const open: Socket[] = [];
  beforeAll(async () => {
    ctx = await createCtx();
    url = `http://127.0.0.1:${(ctx.app.getHttpServer().address() as AddressInfo).port}`;
  });
  afterAll(async () => { await ctx.app.close(); });
  beforeEach(() => resetDb(ctx));
  afterEach(() => { while (open.length) open.pop()!.close(); });

  const connect = (token?: string) => {
    const s = io(url, { transports: ['websocket'], auth: token ? { token } : {}, reconnection: false, forceNew: true });
    open.push(s);
    return s;
  };
  const once = <T = unknown>(s: Socket, event: string, ms = 1500) =>
    new Promise<T | 'timeout'>((resolve) => {
      const t = setTimeout(() => resolve('timeout'), ms);
      s.once(event, (p: T) => { clearTimeout(t); resolve(p); });
    });
  const connected = async (a: Account) => {
    const s = connect(a.token);
    expect(await once(s, 'connect')).not.toBe('timeout');
    return s;
  };

  it('drops a connection without a valid session token', async () => {
    const a = await signup(ctx);
    await ctx.http().post('/auth/password/forgot').send({ email: a.email });
    const verified = await ctx.http().post('/auth/password/verify').send({ email: a.email, code: ctx.mail.peek(a.email)! });
    for (const token of [undefined, 'not-a-token', verified.body.resetToken as string]) {
      const s = connect(token);
      expect(await once(s, 'disconnect')).not.toBe('timeout');
    }
  });

  it('drops a suspended account', async () => {
    const a = await signup(ctx);
    await ctx.prisma.user.update({ where: { id: a.user.id }, data: { active: false } });
    const s = connect(a.token);
    expect(await once(s, 'disconnect')).not.toBe('timeout');
  });

  it('lets only members join a conversation and only members receive its messages', async () => {
    const a = await signup(ctx);
    const b = await signup(ctx);
    const c = await signup(ctx);
    const chat = (await ctx.http().post('/chats/start').set(a.auth).send({ peerUserId: b.user.id }).expect(201)).body;
    const sb = await connected(b);
    const sc = await connected(c);
    sb.emit('conversation:join', { conversationId: chat.id });
    expect(await once(sb, 'conversation:joined')).toMatchObject({ conversationId: chat.id });
    sc.emit('conversation:join', { conversationId: chat.id });
    expect(await once(sc, 'conversation:join:denied')).toMatchObject({ conversationId: chat.id });

    const toB = once<{ message: Record<string, unknown> }>(sb, 'message:new');
    const toC = once(sc, 'message:new', 800);
    await ctx.http().post(`/chats/${chat.id}/messages`).set(a.auth).send({ body: 'hello', clientToken: 't1' }).expect(201);
    const got = await toB;
    expect(got).not.toBe('timeout');
    expect(JSON.stringify(got)).not.toMatch(/passwordHash|email/);
    expect(await toC).toBe('timeout');
  });

  it('sends nothing once the people block each other', async () => {
    const a = await signup(ctx);
    const b = await signup(ctx);
    const chat = (await ctx.http().post('/chats/start').set(a.auth).send({ peerUserId: b.user.id }).expect(201)).body;
    await ctx.http().post('/relations').set(b.auth).send({ userId: a.user.id, kind: 'BLOCK' }).expect(201);
    const sb = await connected(b);
    sb.emit('conversation:join', { conversationId: chat.id });
    await once(sb, 'conversation:joined');
    const toB = once(sb, 'message:new', 800);
    const res = await ctx.http().post(`/chats/${chat.id}/messages`).set(a.auth).send({ body: 'still there?', clientToken: 't2' });
    expect(res.status).toBeGreaterThanOrEqual(400);
    expect(await toB).toBe('timeout');
  });
});
