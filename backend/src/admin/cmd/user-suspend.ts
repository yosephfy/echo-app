import { PrismaService } from '../../prisma/prisma.service';
import { UsersService } from '../../users/users.service';
import { AdminError, guardedApply } from '../admin';
import { runAdmin } from '../run';

runAdmin(async (ctx, args, target) => {
  const handle = args.positional[0];
  const u = await ctx.get(PrismaService).user.findUnique({ where: { handle }, select: { id: true, active: true } });
  if (!u) throw new AdminError(`No account with handle "${handle}" on ${target}.`, 1);
  if (u.active === false) {
    process.stdout.write(`target: ${target}\n${handle} is already suspended. Nothing to do.\n`);
    return;
  }
  await guardedApply({
    target, kind: 'change', apply: args.flags.apply === true, yes: args.flags.yes === true,
    lines: [`would suspend ${handle}: sign-in and every session stop working; their data stays.`],
    perform: async () => { await ctx.get(UsersService).setActiveAsAdmin(u.id, false); return [`${handle} suspended.`]; },
  });
}, 1);
