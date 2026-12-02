import { PostsService } from '../../posts/posts.service';
import { PrismaService } from '../../prisma/prisma.service';
import { AdminError, guardedApply } from '../admin';
import { runAdmin } from '../run';

runAdmin(async (ctx, args, target) => {
  const id = args.positional[0];
  const post = await ctx.get(PrismaService).post.findFirst({
    where: { id, deletedAt: null },
    select: { text: true, mood: true, author: { select: { handle: true } }, _count: { select: { replies: true, images: true } } },
  }).catch(() => null);
  if (!post) throw new AdminError(`No live post with id "${id}" on ${target}.`, 1);
  await guardedApply({
    target, kind: 'change', apply: args.flags.apply === true, yes: args.flags.yes === true,
    lines: [
      `would remove post ${id} by ${post.author.handle} (mood ${post.mood})`,
      `text: ${post.text.replace(/\s+/g, ' ').slice(0, 120)}`,
      `would also remove ${post._count.replies} replies and ${post._count.images} photos; the author's 24-hour wait stays.`,
    ],
    perform: async () => { await ctx.get(PostsService).removeAsAdmin(id); return [`removed post ${id}.`]; },
  });
}, 1);
