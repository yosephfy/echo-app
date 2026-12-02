'use strict';
const { parseArgs, out, run, assertLocalDatabase, CliError } = require('./lib/cli');
const local = require('./lib/local');

run(() => {
  const { positional } = parseArgs(process.argv.slice(3));
  const mode = process.argv[2];
  const url = process.env.DATABASE_URL || local.devUrl;
  assertLocalDatabase(url);
  if (mode === 'apply') {
    local.start();
    local.exec('npm', ['--workspace=backend', 'run', 'prisma:migrate:deploy'], { env: { DATABASE_URL: url } });
    out('migrations applied');
  } else if (mode === 'new') {
    const name = positional[0];
    if (!name || !/^[a-z0-9_]+$/.test(name)) throw new CliError('Pass a migration name in snake_case: npm run db:migrate:new -- add_something', 2);
    local.start();
    local.exec('npx', ['prisma', 'migrate', 'dev', '--name', name], { cwd: require('./lib/cli').ROOT + '/backend', env: { DATABASE_URL: url } });
    out(`created and applied migration "${name}"; commit backend/prisma/migrations`);
  } else throw new CliError('Use: db-migrate.js apply | new <name>', 2);
});
