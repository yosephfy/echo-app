import { Ctx, createCtx } from '../testing/helpers';

describe('legal pages', () => {
  let ctx: Ctx;
  beforeAll(async () => { ctx = await createCtx(); });
  afterAll(async () => { await ctx.app.close(); });

  it('serves the Terms and the Privacy Policy without signing in', async () => {
    const terms = await ctx.http().get('/legal/terms').expect(200);
    expect(terms.headers['content-type']).toContain('text/html');
    expect(terms.text).toContain('<h1>Terms</h1>');
    const privacy = await ctx.http().get('/legal/privacy').expect(200);
    expect(privacy.text).toContain('Privacy Policy');
    await ctx.http().get('/legal/other').expect(404);
  });
});
