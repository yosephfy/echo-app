import { PrismaService } from '../prisma/prisma.service';

/**
 * Authors whose content the viewer must not see: people the viewer muted or
 * blocked, and people who blocked the viewer.
 */
export async function hiddenAuthorIds(
  prisma: PrismaService,
  viewerId: string,
): Promise<string[]> {
  const rows = await prisma.userRelation.findMany({
    where: {
      OR: [
        { actorId: viewerId },
        { targetId: viewerId, kind: 'BLOCK' },
      ],
    },
    select: { actorId: true, targetId: true },
  });
  const ids = new Set<string>();
  for (const r of rows) ids.add(r.actorId === viewerId ? r.targetId : r.actorId);
  return [...ids];
}

/** True when either person has blocked the other. */
export async function isBlockedEitherWay(
  prisma: PrismaService,
  a: string,
  b: string,
): Promise<boolean> {
  const n = await prisma.userRelation.count({
    where: {
      kind: 'BLOCK',
      OR: [
        { actorId: a, targetId: b },
        { actorId: b, targetId: a },
      ],
    },
  });
  return n > 0;
}
