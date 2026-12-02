'use strict';
const { parseArgs, requireEnv, envUrl, out, run, CliError } = require('./lib/cli');

async function call(base, method, path, body) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 20_000);
  try {
    const res = await fetch(`${base}${path}`, {
      method, signal: ctl.signal,
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    let json = null;
    try { json = JSON.parse(text); } catch { /* not JSON */ }
    return { status: res.status, text, json };
  } finally { clearTimeout(timer); }
}

run(async () => {
  const { flags } = parseArgs(process.argv.slice(2), { booleans: ['with-email'] });
  const env = requireEnv(flags);
  const base = envUrl(env);
  out(`smoke ${env}: ${base}`);
  const checks = [
    ['root answers 200', () => call(base, 'GET', '/'), (r) => r.status === 200],
    ['Terms page answers 200', () => call(base, 'GET', '/legal/terms'), (r) => r.status === 200 && /Terms/.test(r.text)],
    ['Privacy page answers 200', () => call(base, 'GET', '/legal/privacy'), (r) => r.status === 200 && /Privacy/.test(r.text)],
    ['a wrong login answers 401', () => call(base, 'POST', '/auth/login', { email: 'nobody@example.com', password: 'not a password' }), (r) => r.status === 401],
    ['a short password is refused with TOO_SHORT', () => call(base, 'POST', '/auth/register/start', { email: 'smoke@example.com', password: 'short' }), (r) => r.status === 400 && r.json?.code === 'TOO_SHORT'],
    ['the feed needs a session (401)', () => call(base, 'GET', '/posts/feed'), (r) => r.status === 401],
  ];
  // Real email is sent only on dev and staging unless --with-email is given.
  if (env !== 'production' || flags['with-email']) {
    checks.push(['a sign-up code request is accepted (Resend test address)', () => call(base, 'POST', '/auth/register/start', { email: 'delivered@resend.dev', password: 'a long smoke phrase' }), (r) => r.status === 200 && r.json?.ok === true]);
  }
  let failed = 0;
  for (const [name, doCall, pass] of checks) {
    try {
      const r = await doCall();
      if (pass(r)) out(`ok    ${name}`);
      else { failed++; out(`FAIL  ${name} (status ${r.status})`); }
    } catch (e) {
      failed++;
      out(`FAIL  ${name} (${e.name === 'AbortError' ? 'timed out' : e.message})`);
    }
  }
  out(failed ? `\n${failed} of ${checks.length} checks failed` : `\nall ${checks.length} checks passed`);
  if (failed) throw new CliError('smoke check failed', 1);
});
