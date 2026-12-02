import { PostsService } from '../posts/posts.service';
import { UsersService } from '../users/users.service';
import { Ctx, createCtx, resetDb, signup, uploadPostPhoto } from '../testing/helpers';
import { AdminError, guardedApply, parseEnvFile, parseTarget, requiredConfirmations, targetSettings } from './admin';

describe('admin guards', () => {
  it('needs an explicit target', () => {
    expect(() => parseTarget(undefined)).toThrow(AdminError);
    expect(() => parseTarget('prod')).toThrow(AdminError);
    expect(parseTarget('staging')).toBe('staging');
  });

  it('reads only the chosen target\'s settings', () => {
    const file = parseEnvFile('# c\nDEV_DATABASE_URL="postgresql://a@dev/x"\nPRODUCTION_DATABASE_URL=postgresql://b@prod/x\n');
    expect(targetSettings(file, 'dev').DATABASE_URL).toBe('postgresql://a@dev/x');
    expect(() => targetSettings(file, 'staging')).toThrow(/STAGING_DATABASE_URL/);
  });

  it('refuses a local target that is not on this machine', () => {
    expect(() => targetSettings({ LOCAL_DATABASE_URL: 'postgresql://a@db.example.com/x' }, 'local')).toThrow(/not this machine/);
    expect(targetSettings({ LOCAL_DATABASE_URL: 'postgresql://a@127.0.0.1:5435/x' }, 'local').DATABASE_URL).toBeTruthy();
  });

  it('asks for the target on production and the handle on delete', () => {
    expect(requiredConfirmations('dev', 'change')).toEqual([]);
    expect(requiredConfirmations('production', 'change')).toEqual(['production']);
    expect(requiredConfirmations('production', 'delete', 'quiet_fern')).toEqual(['production', 'quiet_fern']);
    expect(requiredConfirmations('dev', 'delete', 'quiet_fern')).toEqual(['quiet_fern']);
  });

  const base = (over: object) => {
    const out: string[] = [];
    let performed = 0;
    const opts = {
      target: 'dev' as const, apply: false, kind: 'change' as const, lines: ['would remove post X'],
      perform: async () => { performed++; return ['removed']; }, print: (l: string) => out.push(l), ...over,
    };
    return { opts, out, count: () => performed };
  };

  it('does nothing without --apply', async () => {
    const t = base({});
    expect(await guardedApply(t.opts)).toBe('dry-run');
    expect(t.count()).toBe(0);
    expect(t.out.join('\n')).toMatch(/dry run: nothing was changed/);
  });

  it('refuses a wrong confirmation and applies a right one', async () => {
    const wrong = base({ target: 'production', apply: true, ask: async () => 'nope' });
    await expect(guardedApply(wrong.opts)).rejects.toThrow(/Nothing was changed/);
    expect(wrong.count()).toBe(0);
    const right = base({ target: 'production', apply: true, kind: 'delete', handle: 'quiet_fern', ask: async (q: string) => (q.includes('production') ? 'production' : 'quiet_fern') });
    expect(await guardedApply(right.opts)).toBe('applied');
    expect(right.count()).toBe(1);
  });

  it('--yes skips prompts off production but never on production', async () => {
    const ok = base({ apply: true, yes: true, kind: 'delete', handle: 'h', ask: async () => { throw new Error('asked'); } });
    expect(await guardedApply(ok.opts)).toBe('applied');
    const prod = base({ target: 'production', apply: true, yes: true, ask: async () => 'wrong' });
    await expect(guardedApply(prod.opts)).rejects.toThrow(AdminError);
  });
});

describe('admin service methods follow the owner rules', () => {
  let ctx: Ctx;
  beforeAll(async () => { ctx = await createCtx(); });
  afterAll(async () => { await ctx.app.close(); });
  beforeEach(() => resetDb(ctx));

  it('removes a post like an owner delete: text, photos, replies gone, wait kept', async () => {
    const a = await signup(ctx);
    const b = await signup(ctx);
    const photo = await uploadPostPhoto(ctx, a);
    const made = await ctx.http().post('/posts').set(a.auth).send({ text: 'one', mood: 'calm', photoKeys: [photo.key] }).expect(201);
    await ctx.http().post(`/posts/${made.body.id}/replies`).set(b.auth).send({ text: 'hi' }).expect(201);
    const other = await ctx.prisma.post.count();
    await ctx.app.get(PostsService).removeAsAdmin(made.body.id);
    const row = await ctx.prisma.post.findUnique({ where: { id: made.body.id } });
    expect(row?.text).toBe('');
    expect(row?.deletedAt).not.toBeNull();
    expect(await ctx.prisma.reply.count()).toBe(0);
    expect(await ctx.prisma.postImage.count()).toBe(0);
    expect(await ctx.store.head(`${photo.key}/feed.jpg`)).toBeNull();
    expect(other).toBe(1);
    expect((await ctx.http().get('/posts/cooldown').set(a.auth)).body.canPost).toBe(false);
    await expect(ctx.app.get(PostsService).removeAsAdmin(made.body.id)).rejects.toThrow();
  });

  it('suspends and restores sign-in without touching data', async () => {
    const a = await signup(ctx);
    const users = ctx.app.get(UsersService);
    await users.setActiveAsAdmin(a.user.id, false);
    await ctx.http().get('/users/me').set(a.auth).expect(401);
    await users.setActiveAsAdmin(a.user.id, true);
    await ctx.http().get('/users/me').set(a.auth).expect(200);
  });

  it('deletes an account without the password, leaving others alone', async () => {
    const a = await signup(ctx);
    const b = await signup(ctx);
    await ctx.http().post('/posts').set(b.auth).send({ text: 'keep', mood: 'calm' }).expect(201);
    await ctx.app.get(UsersService).deleteAccountAsAdmin(a.user.id);
    expect(await ctx.prisma.user.count({ where: { id: a.user.id } })).toBe(0);
    expect(await ctx.prisma.user.count({ where: { id: b.user.id } })).toBe(1);
    expect(await ctx.prisma.post.count()).toBe(1);
  });
});
