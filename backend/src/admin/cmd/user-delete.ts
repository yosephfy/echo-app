import { PrismaService } from '../../prisma/prisma.service';
import { UsersService } from '../../users/users.service';
import { AdminError, guardedApply } from '../admin';
import { runAdmin } from '../run';

runAdmin(async (ctx, args, target) => {
  const handle = args.positional[0];
  const prisma = ctx.get(PrismaService);
  const u = await prisma.user.findUnique({ where: { handle }, select: { id: true } });
  if (!u) throw new AdminError(`No account with handle "${handle}" on ${target}.`, 1);
  const [posts, replies] = await Promise.all([
    prisma.post.count({ where: { authorId: u.id } }),
    prisma.reply.count({ where: { authorId: u.id } }),
  ]);
  await guardedApply({
    target, kind: 'delete', handle, apply: args.flags.apply === true, yes: args.flags.yes === true,
    lines: [`would delete ${handle} for good: the account, ${posts} posts, ${replies} replies, and their bucket files. This cannot be undone.`],
    perform: async () => { await ctx.get(UsersService).deleteAccountAsAdmin(u.id); return [`deleted ${handle}.`]; },
  });
}, 1);
