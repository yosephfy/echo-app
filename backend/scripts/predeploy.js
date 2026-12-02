/**
 * Runs before each Railway deploy: applies the Prisma migrations.
 *
 * Setting WIPE_DATABASE_ON_DEPLOY=true for ONE deploy first empties the
 * database (drops and recreates the public schema). It exists to reset a
 * development database that holds old data; remove the variable right after.
 */
const { execSync } = require('node:child_process');
const { PrismaClient } = require('@prisma/client');

(async () => {
  if (process.env.WIPE_DATABASE_ON_DEPLOY === 'true') {
    const prisma = new PrismaClient();
    await prisma.$executeRawUnsafe('DROP SCHEMA public CASCADE');
    await prisma.$executeRawUnsafe('CREATE SCHEMA public');
    await prisma.$disconnect();
    console.log('WIPE_DATABASE_ON_DEPLOY: the database was emptied.');
  }
  execSync('npx prisma migrate deploy', { stdio: 'inherit' });
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
