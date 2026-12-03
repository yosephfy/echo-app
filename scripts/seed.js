'use strict';
const path = require('node:path');
const { ROOT, out, run, assertLocalDatabase } = require('./lib/cli');
const local = require('./lib/local');

run(async () => {
  const url = process.env.DATABASE_URL || local.devUrl;
  assertLocalDatabase(url);
  process.env.DATABASE_URL = url;
  const { PrismaClient } = require(path.join(ROOT, 'node_modules', '@prisma', 'client'));
  const argon2 = require(path.join(ROOT, 'node_modules', 'argon2'));
  const prisma = new PrismaClient();
  try {
    const hash = await argon2.hash('correct horse battery');
    const user = (email, handle, avatarId, bio) =>
      prisma.user.upsert({ where: { email }, update: {}, create: { email, passwordHash: hash, handle, avatarId, bio } });
    const me = await user('demo@example.com', 'QuietLantern42', 'a05', 'Learning to answer honestly.');
    const fern = await user('fern@example.com', 'SundayFern17', 'a04', 'I write when I cannot sleep.');
    const june = await user('june@example.com', 'JuneAfter88', 'a10', null);
    if ((await prisma.post.count()) === 0) {
      const hours = 3_600_000;
      // Hashtag rows are written the way publishing writes them, so Explore lists them.
      const tags = (text) => [...new Set([...text.matchAll(/#([\p{L}\p{N}_]+)/gu)].map((m) => m[1].toLowerCase()))];
      const post = (authorId, text, mood, intent, ago) =>
        prisma.post.create({ data: {
          authorId, text, mood, intent, createdAt: new Date(Date.now() - ago * hours),
          hashtags: { create: tags(text).map((slug) => ({ hashtag: { connectOrCreate: { where: { slug }, create: { slug } } } })) },
        } });
      const p1 = await post(fern.id, "Couldn't sleep until I told her the truth. Still wide awake. #family", 'restless', 'VENT', 3);
      await post(june.id, 'How do you tell a friend their business idea will not work? #friends', 'curious', 'ADVICE', 26);
      const p3 = await post(me.id, "I finally told my sister I'm not coming home for the holidays this year. It went better than I feared. #family", 'relieved', 'ADVICE', 30);
      await prisma.reply.create({ data: { postId: p3.id, authorId: fern.id, text: 'Tell her the date you will call. A plan makes the distance easier.', helpfulAt: new Date() } });
      await prisma.reply.create({ data: { postId: p3.id, authorId: june.id, text: 'I did the same last year. The guilt faded before the day did.' } });
      await prisma.reaction.createMany({ data: [
        { userId: fern.id, postId: p3.id, type: 'LIKE' }, { userId: june.id, postId: p3.id, type: 'LIKE' }, { userId: me.id, postId: p1.id, type: 'LIKE' },
      ] });
    }
    out('seeded 3 accounts (password: "correct horse battery"): demo@example.com, fern@example.com, june@example.com');
  } finally {
    await prisma.$disconnect();
  }
});
