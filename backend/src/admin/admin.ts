import * as readline from 'node:readline';

export const TARGETS = ['local', 'dev', 'staging', 'production'] as const;
export type Target = (typeof TARGETS)[number];

export class AdminError extends Error {
  constructor(
    message: string,
    public readonly exitCode = 1,
  ) {
    super(message);
  }
}

export function parseTarget(value: unknown): Target {
  if (typeof value !== 'string' || !(TARGETS as readonly string[]).includes(value)) {
    throw new AdminError(`Pass --target ${TARGETS.join('|')}. There is no default.`, 2);
  }
  return value as Target;
}

/** Reads KEY=value lines; ignores blanks and comments; strips surrounding quotes. */
export function parseEnvFile(text: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const i = line.indexOf('=');
    if (i < 1) continue;
    let value = line.slice(i + 1).trim();
    if (/^(['"]).*\1$/.test(value)) value = value.slice(1, -1);
    out[line.slice(0, i).trim()] = value;
  }
  return out;
}

const KEYS = ['DATABASE_URL', 'S3_BUCKET', 'S3_ENDPOINT', 'S3_REGION', 'S3_ACCESS_KEY_ID', 'S3_SECRET_ACCESS_KEY'] as const;

/**
 * The settings for ONE target, read from keys prefixed with that target
 * (for example STAGING_DATABASE_URL). Values for any other target are never used.
 */
export function targetSettings(file: Record<string, string>, target: Target): Record<string, string> {
  const prefix = `${target.toUpperCase()}_`;
  const settings: Record<string, string> = {};
  for (const key of KEYS) {
    const value = file[prefix + key];
    if (value) settings[key] = value;
  }
  if (!settings.DATABASE_URL) {
    throw new AdminError(`.env.admin has no ${prefix}DATABASE_URL. Add it (see .env.admin.example).`, 2);
  }
  if (target === 'local') {
    const host = new URL(settings.DATABASE_URL).hostname;
    if (host !== '127.0.0.1' && host !== 'localhost') {
      throw new AdminError(`LOCAL_DATABASE_URL points at "${host}", which is not this machine.`, 3);
    }
  }
  return settings;
}

/** What the person must type before a change is applied. */
export function requiredConfirmations(target: Target, kind: 'change' | 'delete', handle?: string): string[] {
  const needed: string[] = [];
  if (target === 'production') needed.push('production');
  if (kind === 'delete' && handle) needed.push(handle);
  return needed;
}

export type Ask = (question: string) => Promise<string>;

export const askOnTerminal: Ask = (question) =>
  new Promise((resolve, reject) => {
    if (!process.stdin.isTTY) {
      reject(new AdminError('A confirmation is needed, but this is not an interactive terminal. Nothing was changed.', 4));
      return;
    }
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });

/**
 * Prints what would change. Without `apply` it stops there. With `apply` it asks for the
 * typed confirmations (production always asks; `yes` skips only the non-production ones).
 */
export async function guardedApply(opts: {
  target: Target;
  apply: boolean;
  yes?: boolean;
  kind: 'change' | 'delete';
  handle?: string;
  lines: string[];
  perform: () => Promise<string[]>;
  ask?: Ask;
  print?: (line: string) => void;
}): Promise<'dry-run' | 'applied'> {
  const print = opts.print ?? ((l: string) => process.stdout.write(`${l}\n`));
  const ask = opts.ask ?? askOnTerminal;
  print(`target: ${opts.target}`);
  for (const l of opts.lines) print(l);
  if (!opts.apply) {
    print('dry run: nothing was changed. Run again with --apply to do it.');
    return 'dry-run';
  }
  const needed = requiredConfirmations(opts.target, opts.kind, opts.handle);
  for (const word of needed) {
    const skippable = opts.target !== 'production' && opts.yes;
    if (skippable) continue;
    const answer = await ask(`Type "${word}" to continue: `);
    if (answer !== word) throw new AdminError('Confirmation did not match. Nothing was changed.', 4);
  }
  for (const l of await opts.perform()) print(l);
  print('applied.');
  return 'applied';
}
