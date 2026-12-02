import { Ctx, createCtx, resetDb, signup, jpeg } from '../testing/helpers';

describe('chat', () => {
  let ctx: Ctx;
  beforeAll(async () => { ctx = await createCtx(); });
  afterAll(async () => { await ctx.app.close(); });
  beforeEach(() => resetDb(ctx));

  const start = (a: any, b: any) => ctx.http().post('/chats/start').set(a.auth).send({ peerUserId: b.user.id });

  it('opens one conversation per pair and not with yourself', async () => {
    const a = await signup(ctx);
    const b = await signup(ctx);
    const one = (await start(a, b).expect(201)).body;
    const two = (await start(b, a).expect(201)).body;
    expect(two.id).toBe(one.id);
    expect(one.peer.handle).toBe(b.user.handle);
    expect((await start(a, a)).status).toBe(400);
  });

  it('sends once per client token and lists newest first with unread counts', async () => {
    const a = await signup(ctx);
    const b = await signup(ctx);
    const chat = (await start(a, b)).body;
    const send = (who: any, body: string, token: string) =>
      ctx.http().post(`/chats/${chat.id}/messages`).set(who.auth).send({ body, clientToken: token });
    const m1 = (await send(a, 'hello', 'tok-1').expect(201)).body;
    const again = (await send(a, 'hello', 'tok-1').expect(201)).body;
    expect(again.id).toBe(m1.id);
    // The same token from the other person is a different message.
    expect((await send(b, 'hi back', 'tok-1').expect(201)).body.id).not.toBe(m1.id);
    expect(await ctx.prisma.message.count()).toBe(2);
    expect((await send(a, '   ', 'tok-2')).status).toBe(400);
    expect((await send(a, 'x'.repeat(2001), 'tok-3')).status).toBe(400);

    const listA = (await ctx.http().get('/chats').set(a.auth).expect(200)).body.items;
    expect(listA[0]).toMatchObject({ unread: 1, last: { body: 'hi back' } });
    const msgs = (await ctx.http().get(`/chats/${chat.id}/messages`).set(a.auth).expect(200)).body.items;
    expect(msgs.map((m: any) => m.body)).toEqual(['hi back', 'hello']);
    await ctx.http().patch(`/chats/${chat.id}/read`).set(a.auth).send({ lastReadMessageId: msgs[0].id }).expect(200);
    expect((await ctx.http().get('/chats').set(a.auth)).body.items[0].unread).toBe(0);
  });

  it('keeps non-members out of messages, sending and media', async () => {
    const a = await signup(ctx);
    const b = await signup(ctx);
    const c = await signup(ctx);
    const chat = (await start(a, b)).body;
    await ctx.http().get(`/chats/${chat.id}/messages`).set(c.auth).expect(403);
    await ctx.http().post(`/chats/${chat.id}/messages`).set(c.auth).send({ body: 'hi', clientToken: 'x' }).expect(403);
    await ctx.http().post('/storage/upload-intent').set(c.auth).send({ kind: 'chat', contentType: 'image/jpeg', sizeBytes: 10, conversationId: chat.id }).expect(403);
  });

  it('sends a photo that only the two people can open', async () => {
    const a = await signup(ctx);
    const b = await signup(ctx);
    const c = await signup(ctx);
    const chat = (await start(a, b)).body;
    const body = await jpeg();
    const intent = (await ctx.http().post('/storage/upload-intent').set(a.auth)
      .send({ kind: 'chat', contentType: 'image/jpeg', sizeBytes: body.length, conversationId: chat.id }).expect(201)).body;
    await ctx.store.put(intent.key, body, 'image/jpeg');
    const done = (await ctx.http().post('/storage/complete').set(a.auth).send({ key: intent.key }).expect(201)).body;
    const msg = (await ctx.http().post(`/chats/${chat.id}/messages`).set(a.auth).send({ body: '', clientToken: 'p1', attachmentKey: intent.key }).expect(201)).body;
    expect(msg.attachmentUrl).toBe(done.mediaUrl);
    await ctx.http().get(msg.attachmentUrl).set(b.auth).expect(200);
    await ctx.http().get(msg.attachmentUrl).set(c.auth).expect(403);
    // Someone else's key, or one for another conversation, is refused.
    const other = (await start(b, c)).body;
    expect((await ctx.http().post(`/chats/${other.id}/messages`).set(b.auth).send({ body: '', clientToken: 'p2', attachmentKey: intent.key })).status).toBe(403);
  });
});
