'use strict';
/** The local development stack: a Homebrew PostgreSQL on port 5435. */
const { spawnSync, execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { ROOT, CliError, out } = require('./cli');

const PORT = 5435;
const DATA_DIR = path.join(ROOT, '.local', 'pgdata');
const LOG_FILE = path.join(ROOT, '.local', 'postgres.log');
const DEV_DB = 'echo_dev';
const TEST_DB = 'echo_test';
const devUrl = `postgresql://echo@127.0.0.1:${PORT}/${DEV_DB}`;
const testUrl = `postgresql://echo@127.0.0.1:${PORT}/${TEST_DB}`;
const pgEnv = { ...process.env, LC_ALL: 'en_US.UTF-8', LANG: 'en_US.UTF-8' };

function pgBin(name) {
  const candidates = [process.env.PG_BIN_DIR, '/opt/homebrew/opt/postgresql@16/bin', '/opt/homebrew/bin', '/usr/local/opt/postgresql@16/bin', '/usr/local/bin'].filter(Boolean);
  for (const dir of candidates) if (fs.existsSync(path.join(dir, name))) return path.join(dir, name);
  const found = spawnSync('which', [name], { encoding: 'utf8' });
  if (found.status === 0) return found.stdout.trim();
  throw new CliError(`PostgreSQL tool "${name}" was not found. Install it with: brew install postgresql@16`, 5);
}

const sh = (bin, args, opts = {}) => spawnSync(pgBin(bin), args, { encoding: 'utf8', env: pgEnv, ...opts });

function isRunning() {
  return sh('pg_isready', ['-h', '127.0.0.1', '-p', String(PORT)]).status === 0;
}

function psql(db, sql) {
  const r = sh('psql', ['-h', '127.0.0.1', '-p', String(PORT), '-U', 'echo', '-d', db, '-tAc', sql]);
  if (r.status !== 0) throw new CliError(`psql failed: ${(r.stderr || '').trim()}`, 5);
  return r.stdout.trim();
}

function ensureDatabases() {
  for (const db of [DEV_DB, TEST_DB]) {
    if (psql('postgres', `select 1 from pg_database where datname='${db}'`) !== '1') {
      psql('postgres', `create database ${db}`);
      out(`created database ${db}`);
    }
  }
}

function start() {
  if (isRunning()) { out(`local Postgres already running on port ${PORT}`); ensureDatabases(); return; }
  fs.mkdirSync(path.dirname(DATA_DIR), { recursive: true });
  if (!fs.existsSync(path.join(DATA_DIR, 'PG_VERSION'))) {
    const r = sh('initdb', ['-D', DATA_DIR, '-U', 'echo', '--auth=trust', '-E', 'UTF8']);
    if (r.status !== 0) throw new CliError(`initdb failed: ${(r.stderr || '').trim()}`, 5);
    out(`initialised ${path.relative(ROOT, DATA_DIR)}`);
  }
  const r = sh('pg_ctl', ['-D', DATA_DIR, '-o', `-p ${PORT}`, '-l', LOG_FILE, '-w', 'start']);
  if (r.status !== 0) throw new CliError(`pg_ctl start failed. See ${path.relative(ROOT, LOG_FILE)}`, 5);
  out(`local Postgres started on port ${PORT}`);
  ensureDatabases();
}

function stop() {
  if (!isRunning()) { out('local Postgres is not running'); return; }
  const r = sh('pg_ctl', ['-D', DATA_DIR, '-m', 'fast', '-w', 'stop']);
  if (r.status !== 0) throw new CliError(`pg_ctl stop failed: ${(r.stderr || '').trim()}`, 5);
  out('local Postgres stopped');
}

/** Runs a command from the repo root, streaming its output; throws on a non-zero exit. */
function exec(cmd, args, { cwd = ROOT, env = {} } = {}) {
  const r = spawnSync(cmd, args, { cwd, stdio: 'inherit', env: { ...process.env, ...env } });
  if (r.status !== 0) throw new CliError(`"${[cmd, ...args].join(' ')}" failed${r.status ? ` (exit ${r.status})` : ''}.`, r.status || 1);
}

module.exports = { pgBin, PORT, DATA_DIR, DEV_DB, TEST_DB, devUrl, testUrl, isRunning, psql, ensureDatabases, start, stop, exec, execFileSync };
