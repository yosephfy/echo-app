'use strict';
const { out, run, CliError } = require('./lib/cli');
const local = require('./lib/local');

run(() => {
  const action = process.argv[2];
  if (action === 'start') local.start();
  else if (action === 'stop') local.stop();
  else throw new CliError('Use: db-local.js start | stop', 2);
  out('done');
});
