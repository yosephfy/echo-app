'use strict';
/**
 * Builds and runs the iOS app on a simulator without `expo run:ios`, which looks for a
 * Simulator.app that Xcode 27 no longer ships. Builds are signed for the simulator (ad hoc),
 * which the keychain needs; never build with CODE_SIGNING_ALLOWED=NO.
 */
const fs = require('node:fs');
const net = require('node:net');
const path = require('node:path');
const { spawn, spawnSync } = require('node:child_process');
const { ROOT, CliError, out } = require('./cli');

const MOBILE = path.join(ROOT, 'mobile');
const IOS = path.join(MOBILE, 'ios');
const UTF8 = { LANG: 'en_US.UTF-8', LC_ALL: 'en_US.UTF-8' };

function sh(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { stdio: 'inherit', ...opts, env: { ...process.env, ...UTF8, ...(opts.env || {}) } });
  if (r.status !== 0) throw new CliError(`"${[cmd, ...args].join(' ')}" failed${r.status ? ` (exit ${r.status})` : ''}.`, r.status || 1);
}

function json(cmd, args) {
  const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (r.status !== 0) throw new CliError(`"${[cmd, ...args].join(' ')}" failed.`, 1);
  return JSON.parse(r.stdout);
}

/** The booted simulator, or the first available iPhone, booted. */
function simulator() {
  const all = Object.values(json('xcrun', ['simctl', 'list', 'devices', 'available', '--json']).devices).flat();
  const booted = all.find((d) => d.state === 'Booted');
  if (booted) return booted;
  const phone = all.find((d) => /^iPhone/.test(d.name));
  if (!phone) throw new CliError('No iPhone simulator is available. Add one in Xcode > Settings > Components.', 5);
  out(`booting ${phone.name}`);
  sh('xcrun', ['simctl', 'boot', phone.udid]);
  return phone;
}

/** Generates ios/ if missing, points Xcode at this Node, and installs pods when they are out of date. */
function prepare() {
  if (!fs.existsSync(IOS)) sh('npx', ['expo', 'prebuild', '--platform', 'ios', '--no-install'], { cwd: MOBILE });
  fs.writeFileSync(path.join(IOS, '.xcode.env.local'), `export NODE_BINARY=${process.execPath}\n`);
  const lock = path.join(IOS, 'Podfile.lock');
  const manifest = path.join(IOS, 'Pods', 'Manifest.lock');
  const stale = !fs.existsSync(manifest) || !fs.existsSync(lock) || fs.readFileSync(lock, 'utf8') !== fs.readFileSync(manifest, 'utf8');
  if (stale) sh('pod', ['install'], { cwd: IOS });
  const ws = fs.readdirSync(IOS).find((f) => f.endsWith('.xcworkspace'));
  if (!ws) throw new CliError('No Xcode workspace in mobile/ios. Delete mobile/ios and run again to regenerate it.', 1);
  return ws.replace(/\.xcworkspace$/, '');
}

function build(name, configuration, device, apiUrl) {
  out(`building ${configuration} for ${device.name}`);
  sh('xcodebuild', [
    '-workspace', `${name}.xcworkspace`, '-scheme', name, '-configuration', configuration,
    '-destination', `id=${device.udid}`, '-derivedDataPath', 'build', '-quiet', 'build',
  ], { cwd: IOS, env: { EXPO_PUBLIC_API_URL: apiUrl } });
  const app = path.join(IOS, 'build', 'Build', 'Products', `${configuration}-iphonesimulator`, `${name}.app`);
  if (!fs.existsSync(app)) throw new CliError(`The build finished but ${app} is missing.`, 1);
  return app;
}

function bundleId(app) {
  return spawnSync('/usr/libexec/PlistBuddy', ['-c', 'Print CFBundleIdentifier', path.join(app, 'Info.plist')], { encoding: 'utf8' }).stdout.trim();
}

function waitForPort(port, ms) {
  const end = Date.now() + ms;
  return new Promise((resolve, reject) => {
    const tryOnce = () => {
      const s = net.connect(port, '127.0.0.1');
      s.once('connect', () => { s.end(); resolve(); });
      s.once('error', () => (Date.now() > end ? reject(new CliError(`Metro did not start on port ${port}.`, 1)) : setTimeout(tryOnce, 500)));
    };
    tryOnce();
  });
}

/** Debug: build, install, start Metro with the chosen URL and open the app on it. Stays running with Metro. */
async function runDebug(apiUrl) {
  const name = prepare();
  const device = simulator();
  const app = build(name, 'Debug', device, apiUrl);
  const id = bundleId(app);
  sh('xcrun', ['simctl', 'install', device.udid, app]);
  out(`installed ${id} on ${device.name}`);
  const metro = spawn('npx', ['expo', 'start', '--dev-client', '--port', '8081', '--clear'], {
    cwd: MOBILE, stdio: 'inherit', env: { ...process.env, ...UTF8, EXPO_PUBLIC_API_URL: apiUrl },
  });
  await waitForPort(8081, 120_000);
  sh('xcrun', ['simctl', 'launch', '--terminate-running-process', device.udid, id], { stdio: 'ignore' });
  sh('xcrun', ['simctl', 'openurl', device.udid, `${id}://expo-development-client/?url=${encodeURIComponent('http://localhost:8081')}`]);
  out('app opened; Metro is running (Ctrl+C to stop)');
  await new Promise((resolve) => metro.on('exit', resolve));
}

/** Release: the JavaScript and the chosen URL are built into the app; install and launch it. */
function runRelease(apiUrl) {
  const name = prepare();
  const device = simulator();
  const app = build(name, 'Release', device, apiUrl);
  const id = bundleId(app);
  sh('xcrun', ['simctl', 'install', device.udid, app]);
  sh('xcrun', ['simctl', 'launch', '--terminate-running-process', device.udid, id], { stdio: 'ignore' });
  out(`release build installed and launched on ${device.name}: ${app}`);
}

module.exports = { runDebug, runRelease };
