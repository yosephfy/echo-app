'use strict';
const { parseArgs, out, run, assertLocalDatabase, confirmTyped } = require('./lib/cli');
const local = require('./lib/local');

run(async () => {
  const { flags } = parseArgs(process.argv.slice(2), { booleans: ['seed', 'yes'] });
  const url = process.env.DATABASE_URL || local.devUrl;
  assertLocalDatabase(url);
  const db = new URL(url).pathname.slice(1);
  local.start();
  out(`This drops and recreates the local database "${db}". Everything in it is lost.`);
  await confirmTyped(db, { yes: flags.yes });
  local.psql('postgres', `drop database if exists "${db}" with (force)`);
  local.psql('postgres', `create database "${db}"`);
  out(`recreated ${db}`);
  local.exec('npm', ['--workspace=backend', 'run', 'prisma:migrate:deploy'], { env: { DATABASE_URL: url } });
  if (flags.seed) local.exec('node', ['scripts/seed.js'], { env: { DATABASE_URL: url } });
  out('done');
});
