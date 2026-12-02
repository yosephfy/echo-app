'use strict';
/**
 * Shared behaviour for every project command: flag parsing, plain output,
 * typed confirmation and the guards that keep local-only commands local.
 */
const fs = require('node:fs');
const path = require('node:path');
const readline = require('node:readline');

const ROOT = path.resolve(__dirname, '..', '..');
const ENVIRONMENTS = ['local', 'dev', 'staging', 'production'];

class CliError extends Error {
  constructor(message, code = 1) {
    super(message);
    this.exitCode = code;
  }
}

/** Parses `--flag`, `--key value` and `--key=value`; the rest are positional. */
function parseArgs(argv, { booleans = [] } = {}) {
  const flags = {};
  const positional = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) { positional.push(a); continue; }
    const [key, inline] = a.slice(2).split(/=(.*)/s, 2);
    if (inline !== undefined) flags[key] = inline;
    else if (booleans.includes(key) || i + 1 >= argv.length || argv[i + 1].startsWith('--')) flags[key] = true;
    else flags[key] = argv[++i];
  }
  return { flags, positional };
}

function requireEnv(flags, name = 'env', allowed = ENVIRONMENTS) {
  const value = flags[name];
  if (typeof value !== 'string' || !allowed.includes(value)) {
    throw new CliError(`Pass --${name} ${allowed.join('|')}. There is no default.`, 2);
  }
  return value;
}

function environments() {
  return JSON.parse(fs.readFileSync(path.join(ROOT, 'mobile', 'environments.json'), 'utf8'));
}

function envUrl(env) {
  const url = environments()[env];
  if (!url) throw new CliError(`No URL is set for "${env}" in mobile/environments.json.`, 2);
  return url.replace(/\/$/, '');
}

function isLocalUrl(url) {
  try {
    const host = new URL(url).hostname;
    return host === '127.0.0.1' || host === 'localhost' || host === '10.0.2.2';
  } catch {
    return false;
  }
}

/** Local-only commands refuse a database that is not on this machine. */
function assertLocalDatabase(databaseUrl) {
  if (!databaseUrl) throw new CliError('DATABASE_URL is not set.', 2);
  let host;
  try { host = new URL(databaseUrl).hostname; } catch { throw new CliError('DATABASE_URL is not a valid URL.', 2); }
  if (host !== '127.0.0.1' && host !== 'localhost') {
    throw new CliError(`Refusing to run: the database host is "${host}", not this machine. This command only works on a local database.`, 3);
  }
}

function ask(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => rl.question(question, (a) => { rl.close(); resolve(a.trim()); }));
}

/** Requires the person to type `expected` exactly. `--yes` skips it only when allowed. */
async function confirmTyped(expected, { yes = false, allowYes = true, prompt } = {}) {
  if (yes && allowYes) return;
  if (!process.stdin.isTTY) {
    throw new CliError(`Confirmation needed: type "${expected}" in an interactive terminal${allowYes ? ' or pass --yes' : ''}.`, 4);
  }
  const answer = await ask(prompt || `Type "${expected}" to continue: `);
  if (answer !== expected) throw new CliError('Confirmation did not match. Nothing was changed.', 4);
}

const out = (line = '') => process.stdout.write(`${line}\n`);

function run(main) {
  Promise.resolve()
    .then(main)
    .catch((e) => {
      process.stderr.write(`error: ${e.message}\n`);
      process.exit(e instanceof CliError ? e.exitCode : 1);
    });
}

module.exports = { ROOT, ENVIRONMENTS, CliError, parseArgs, requireEnv, envUrl, environments, isLocalUrl, assertLocalDatabase, confirmTyped, out, run };
