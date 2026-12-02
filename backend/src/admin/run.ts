import 'reflect-metadata';
import { INestApplicationContext } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { AdminError, parseEnvFile, parseTarget, Target, targetSettings } from './admin';

export type Args = { positional: string[]; flags: Record<string, string | true> };

export function parseArgv(argv: string[], booleans = ['apply', 'yes']): Args {
  const flags: Record<string, string | true> = {};
  const positional: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) { positional.push(a); continue; }
    const [key, inline] = a.slice(2).split(/=(.*)/s, 2);
    if (inline !== undefined) flags[key] = inline;
    else if (booleans.includes(key) || i + 1 >= argv.length || argv[i + 1].startsWith('--')) flags[key] = true;
    else flags[key] = argv[++i];
  }
  return { positional, flags };
}

/** Starts the backend services (no HTTP server) against the chosen target, runs a command, then closes. */
export async function runAdmin(
  main: (ctx: INestApplicationContext, args: Args, target: Target) => Promise<void>,
  expectedPositionals = 0,
) {
  try {
    const args = parseArgv(process.argv.slice(2));
    const target = parseTarget(args.flags.target);
    if (args.positional.length < expectedPositionals) {
      throw new AdminError(`Missing argument. Usage: see docs/reference/commands.md`, 2);
    }
    const file = path.resolve(__dirname, '..', '..', '..', '.env.admin');
    let text = '';
    if (fs.existsSync(file)) text = fs.readFileSync(file, 'utf8');
    const settings = targetSettings(parseEnvFile(text), target);
    // Only this target's values are used; nothing from the shell can redirect the command.
    for (const k of ['DATABASE_URL', 'S3_BUCKET', 'S3_ENDPOINT', 'S3_REGION', 'S3_ACCESS_KEY_ID', 'S3_SECRET_ACCESS_KEY']) delete process.env[k];
    Object.assign(process.env, settings);
    process.env.JWT_SECRET = process.env.JWT_SECRET || 'admin-script-not-used-for-signing';
    process.env.NODE_ENV = process.env.NODE_ENV || 'script';
    if (!settings.S3_BUCKET) process.env.STORAGE_DRIVER = 'memory';
    // Import after the environment is set, so the services read this target's settings.
    const { AppModule } = await import('../app.module');
    const ctx = await NestFactory.createApplicationContext(AppModule, { logger: false });
    try {
      await main(ctx, args, target);
    } finally {
      await ctx.close();
    }
  } catch (e) {
    const err = e as Error & { exitCode?: number };
    process.stderr.write(`error: ${err.message.split('\n')[0]}\n`);
    process.exit(err instanceof AdminError ? err.exitCode : 1);
  }
}
