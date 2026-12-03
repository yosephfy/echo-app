'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { ROOT, parseArgs, requireEnv, envUrl, isLocalUrl, confirmTyped, out, run, CliError } = require('./lib/cli');
const local = require('./lib/local');
const ios = require('./lib/ios');

const MODES = {
  start: { desc: 'Expo dev server', args: ['expo', 'start'], release: false },
  web: { desc: 'Expo web preview', args: ['expo', 'start', '--web'], release: false },
  ios: { desc: 'debug app on an iOS simulator', run: (url) => ios.runDebug(url), release: false, platform: 'ios' },
  android: { desc: 'debug app on an Android emulator or device', args: ['expo', 'run:android'], release: false, platform: 'android' },
  'build-ios': { desc: 'release iOS build on a simulator', run: (url) => ios.runRelease(url), release: true, platform: 'ios' },
  'build-android': { desc: 'release Android build', args: ['expo', 'run:android', '--variant', 'release'], release: true, platform: 'android' },
};

function freeGiB(dir) {
  const r = spawnSync('df', ['-k', dir], { encoding: 'utf8' });
  const cols = (r.stdout.split('\n')[1] || '').trim().split(/\s+/);
  return Number(cols[3]) / 1024 / 1024;
}

function checkIos() {
  if (process.platform !== 'darwin') throw new CliError('iOS builds need macOS.', 5);
  const rt = spawnSync('xcrun', ['simctl', 'list', 'runtimes', 'available'], { encoding: 'utf8' });
  if (rt.status !== 0 || !/iOS \d/.test(rt.stdout)) {
    throw new CliError('No iOS simulator runtime is available, so an iOS build cannot run. Install full Xcode and an iOS simulator runtime, then run: sudo xcode-select -s /Applications/Xcode.app', 5);
  }
}

function checkAndroid() {
  const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT || path.join(os.homedir(), 'Library', 'Android', 'sdk');
  if (!fs.existsSync(sdk)) throw new CliError(`No Android SDK found at ${sdk}. Install Android Studio or set ANDROID_HOME.`, 5);
  const free = freeGiB(ROOT);
  if (free < 10) throw new CliError(`Only ${free.toFixed(1)} GiB of disk is free; an Android build needs about 10 GiB. Free some space and try again.`, 5);
}

run(async () => {
  const mode = process.argv[2];
  const spec = MODES[mode];
  if (!spec) throw new CliError(`Use: mobile.js ${Object.keys(MODES).join(' | ')} --env local|dev|staging|production`, 2);
  const { flags } = parseArgs(process.argv.slice(3), { booleans: ['yes'] });
  const env = requireEnv(flags);
  let url = envUrl(env);
  if (spec.platform === 'android' && env === 'local') url = url.replace('localhost', '10.0.2.2');
  out(`${mode}: ${spec.desc}`);
  out(`backend: ${env} -> ${url}`);
  if (spec.release && isLocalUrl(url)) throw new CliError('A release build must not point at localhost. Use --env dev, staging or production.', 3);
  if (env === 'production') await confirmTyped('production', { yes: flags.yes, prompt: `This points the app at the PRODUCTION backend. Type "production" to continue: ` });
  if (spec.platform === 'ios') checkIos();
  if (spec.platform === 'android') checkAndroid();
  if (spec.run) return spec.run(url);
  const args = [...spec.args];
  local.exec('npx', args, { cwd: path.join(ROOT, 'mobile'), env: { EXPO_PUBLIC_API_URL: url, LANG: 'en_US.UTF-8', LC_ALL: 'en_US.UTF-8' } });
});
