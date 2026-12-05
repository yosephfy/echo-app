'use strict';
const { parseArgs, out, run, assertLocalDatabase } = require('./lib/cli');
const local = require('./lib/local');

run(() => {
  parseArgs(process.argv.slice(2));
  local.start();
  const url = process.env.DATABASE_URL || local.devUrl;
  assertLocalDatabase(url);
  out(`database: ${new URL(url).host}${new URL(url).pathname}`);
  local.exec('npm', ['--workspace=backend', 'run', 'prisma:migrate:deploy'], { env: { DATABASE_URL: url } });
  out('migrations applied; starting the backend on http://localhost:3000 (Ctrl+C to stop)');
  local.exec('npm', ['--workspace=backend', 'run', 'start:dev'], {
    env: {
      DATABASE_URL: url,
      JWT_SECRET: process.env.JWT_SECRET || 'local-development-secret-change-me-please',
      JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '30d',
      STORAGE_DRIVER: process.env.S3_BUCKET ? '' : 'disk',
      // Without a bucket, photos are kept in backend/.local-storage and served by this backend.
      STORAGE_DIR: process.env.STORAGE_DIR || require('node:path').join(__dirname, '..', 'backend', '.local-storage'),
      ENABLE_CORS: 'true',
      // Without RESEND_API_KEY no email is sent; print sign-up and reset codes in the log instead.
      MAIL_LOG_CODES: 'true',
      PORT: '3000',
    },
  });
});
