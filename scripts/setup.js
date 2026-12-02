'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { ROOT, out, run, CliError } = require('./lib/cli');
const local = require('./lib/local');

run(() => {
  const major = Number(process.versions.node.split('.')[0]);
  if (major < 20) throw new CliError(`Node ${process.versions.node} is too old. Use Node 20 or newer.`, 5);
  out(`ok  node ${process.versions.node}`);
  for (const tool of ['initdb', 'pg_ctl', 'psql']) {
    local.pgBin(tool);
    out(`ok  ${tool} found`);
  }
  local.exec('npm', ['ci']);
  out('ok  dependencies installed, Prisma client generated');
  const env = path.join(ROOT, 'backend', '.env');
  if (!fs.existsSync(env)) {
    fs.copyFileSync(path.join(ROOT, 'backend', '.env.example'), env);
    out('ok  created backend/.env from the example');
  } else out('ok  backend/.env exists');
  out('next: npm run db:local:start, then npm run dev');
});
