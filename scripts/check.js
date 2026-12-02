'use strict';
const { out, run } = require('./lib/cli');
const local = require('./lib/local');

run(() => {
  local.start();
  const steps = [
    ['backend typecheck and build', 'npm', ['--workspace=backend', 'run', 'build']],
    ['mobile typecheck', 'npm', ['--workspace=mobile', 'run', 'typecheck']],
    ['backend integration tests', 'npm', ['--workspace=backend', 'test']],
  ];
  for (const [name, cmd, args] of steps) {
    out(`\n== ${name}`);
    local.exec(cmd, args, { env: { TEST_DATABASE_URL: process.env.TEST_DATABASE_URL || local.testUrl } });
    out(`ok  ${name}`);
  }
  out('\nall checks passed');
});
