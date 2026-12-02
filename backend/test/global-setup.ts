import { execSync } from 'node:child_process';

export default async function globalSetup() {
  const url = process.env.TEST_DATABASE_URL || 'postgresql://echo@127.0.0.1:5435/echo_test';
  execSync('npx prisma migrate deploy', {
    cwd: __dirname + '/..',
    env: { ...process.env, DATABASE_URL: url },
    stdio: 'pipe',
  });
}
