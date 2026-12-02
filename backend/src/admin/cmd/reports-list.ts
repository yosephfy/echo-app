import { PrismaService } from '../../prisma/prisma.service';
import { runAdmin } from '../run';

runAdmin(async (ctx, _args, target) => {
  const rows = await ctx.get(PrismaService).report.findMany({
    orderBy: { createdAt: 'desc' },
    take: 100,
    select: {
      createdAt: true, reason: true,
      post: { select: { id: true, text: true, mood: true, deletedAt: true, author: { select: { handle: true } } } },
    },
  });
  const out = (l: string) => process.stdout.write(`${l}\n`);
  out(`target: ${target}`);
  if (!rows.length) { out("no reports."); return; }
  for (const r of rows) {
    const text = r.post.deletedAt ? '(already removed)' : r.post.text.replace(/\s+/g, ' ').slice(0, 120);
    out(`${r.createdAt.toISOString()}  post ${r.post.id}  by ${r.post.author.handle}  mood ${r.post.mood}`);
    out(`  text: ${text}`);
    if (r.reason) out(`  reason: ${r.reason}`);
  }
  out(`${rows.length} report${rows.length === 1 ? '' : 's'} (newest first, at most 100).`);
});
