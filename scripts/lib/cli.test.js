'use strict';
const test = require('node:test');
const { after } = test;
const assert = require('node:assert');
const { parseArgs, requireEnv, assertLocalDatabase, envUrl, isLocalUrl, confirmTyped, CliError } = require('./cli');

test('parseArgs reads flags, values and positionals', () => {
  const { flags, positional } = parseArgs(['find', 'SunnyFern12', '--env', 'dev', '--apply', '--target=staging']);
  assert.deepStrictEqual(positional, ['find', 'SunnyFern12']);
  assert.strictEqual(flags.env, 'dev');
  assert.strictEqual(flags.apply, true);
  assert.strictEqual(flags.target, 'staging');
});

test('a missing or unknown --env fails', () => {
  assert.throws(() => requireEnv({}), CliError);
  assert.throws(() => requireEnv({ env: 'prod' }), /no default/);
  assert.strictEqual(requireEnv({ env: 'staging' }), 'staging');
});

test('local-only commands refuse a database that is not local', () => {
  assert.doesNotThrow(() => assertLocalDatabase('postgresql://echo@127.0.0.1:5435/echo_dev'));
  assert.doesNotThrow(() => assertLocalDatabase('postgres://u:p@localhost:5432/x'));
  assert.throws(() => assertLocalDatabase('postgresql://u:p@db.internal.railway.app:5432/railway'), /not this machine/);
  assert.throws(() => assertLocalDatabase(undefined), /not set/);
});

test('every environment has a URL and localhost is only local', () => {
  for (const e of ['local', 'dev', 'staging', 'production']) assert.ok(envUrl(e).startsWith('http'));
  assert.strictEqual(isLocalUrl(envUrl('local')), true);
  assert.strictEqual(isLocalUrl(envUrl('production')), false);
  assert.strictEqual(isLocalUrl('http://10.0.2.2:3000'), true);
});

test('confirmation: --yes skips the prompt only where allowed, and a non-interactive run cannot confirm', async () => {
  const tty = process.stdin.isTTY;
  process.stdin.isTTY = false;
  after(() => { process.stdin.isTTY = tty; });
  await assert.doesNotReject(confirmTyped('production', { yes: true }));
  await assert.rejects(confirmTyped('production', { yes: true, allowYes: false }), /Confirmation needed/);
  await assert.rejects(confirmTyped('production'), /Confirmation needed/);
});
