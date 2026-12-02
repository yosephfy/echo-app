import { PrismaService } from '../../prisma/prisma.service';
import { UsersService } from '../../users/users.service';
import { AdminError, guardedApply } from '../admin';
import { runAdmin } from '../run';

runAdmin(async (ctx, args, target) => {
  const handle = args.positional[0];
  const u = await ctx.get(PrismaService).user.findUnique({ where: { handle }, select: { id: true, active: true } });
  if (!u) throw new AdminError(`No account with handle "${handle}" on ${target}.`, 1);
  if (u.active === true) {
    process.stdout.write(`target: ${target}\n${handle} is already active. Nothing to do.\n`);
    return;
  }
  await guardedApply({
    target, kind: 'change', apply: args.flags.apply === true, yes: args.flags.yes === true,
    lines: [`would restore ${handle}: sign-in and sessions work again.`],
    perform: async () => { await ctx.get(UsersService).setActiveAsAdmin(u.id, true); return [`${handle} restored.`]; },
  });
}, 1);
