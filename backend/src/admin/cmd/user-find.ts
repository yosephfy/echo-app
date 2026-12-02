import { PrismaService } from '../../prisma/prisma.service';
import { AdminError } from '../admin';
import { runAdmin } from '../run';

runAdmin(async (ctx, args, target) => {
  const q = args.positional[0];
  const prisma = ctx.get(PrismaService);
  const u = await prisma.user.findFirst({
    where: { OR: [{ handle: q }, { email: q.toLowerCase() }] },
    select: { id: true, handle: true, active: true, createdAt: true },
  });
  if (!u) throw new AdminError(`No account matches "${q}" on ${target}.`, 1);
  const [posts, replies, reports] = await Promise.all([
    prisma.post.count({ where: { authorId: u.id, deletedAt: null } }),
    prisma.reply.count({ where: { authorId: u.id } }),
    prisma.report.count({ where: { post: { authorId: u.id } } }),
  ]);
  const out = (l: string) => process.stdout.write(`${l}\n`);
  out(`target: ${target}`);
  out(`handle: ${u.handle}`);
  out(`id: ${u.id}`);
  out(`status: ${u.active ? 'active' : 'suspended'}`);
  out(`joined: ${u.createdAt.toISOString()}`);
  out(`posts: ${posts}  replies: ${replies}  reports on their posts: ${reports}`);
}, 1);
