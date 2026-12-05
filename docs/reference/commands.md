# Project commands

Every command runs from the repository root as `npm run <name>`. Arguments go after `--`, for example `npm run smoke -- --env dev`. All commands print plain lines, finish with a result line, and exit with a code: `0` success, `1` failure, `2` bad or missing arguments, `3` refused by a guard, `4` a typed confirmation was missing or wrong, `5` a prerequisite is missing. Errors print as `error: <message>` on the error stream. No command prints a database URL, token or bucket secret.

Environments are `local`, `dev`, `staging` and `production`. Their backend URLs are in [`mobile/environments.json`](../../mobile/environments.json).

## Local setup and run

| Command | Arguments | What it changes | Risk |
| --- | --- | --- | --- |
| `setup` | none | Installs dependencies, generates the Prisma client, creates `backend/.env` from the example if missing | local |
| `db:local:start` | none | Starts the Homebrew PostgreSQL in `.local/pgdata` on port 5435 and creates `echo_dev` and `echo_test` if missing | local |
| `db:local:stop` | none | Stops that PostgreSQL | local |
| `dev` | none | Starts the database if needed, applies migrations, runs the backend in watch mode | local |
| `db:migrate` | none | Applies pending migrations | local database only |
| `db:migrate:new` | `<name>` in snake_case | Creates a migration from schema changes and applies it | local database only |
| `db:reset:local` | `--seed`, `--yes` | Drops and recreates the local development database, migrates it, optionally seeds it | destructive, local only |
| `dev:seed` | none | Adds three demo accounts with posts and replies | local database only |

Output on success:

- `setup`: `ok  node <version>`, `ok  <tool> found`, `ok  dependencies installed, Prisma client generated`, `ok  backend/.env exists` (or `created ... from the example`), then `next: npm run db:local:start, then npm run dev`.
- `db:local:start`, `db:local:stop`: `done`.
- `dev`: `database: <host>/<name>`, `migrations applied; starting the backend on http://localhost:3000 (Ctrl+C to stop)`, then the backend's own log. Without `RESEND_API_KEY` no email is sent, and each sign-up or reset code appears in that log as `SIGNUP code for <email> is <code>` (or `RESET`). Without `S3_BUCKET`, photos are kept on disk in `backend/.local-storage` and served by the backend, so photo uploads work on a simulator.
- `db:migrate`: `migrations applied`. `db:migrate:new`: `created and applied migration "<name>"; commit backend/prisma/migrations`.
- `db:reset:local`: `This drops and recreates the local database "<name>". Everything in it is lost.`, a prompt to type the database name (skipped with `--yes`), `recreated <name>`, then `done`.
- `dev:seed`: `seeded 3 accounts (password: "correct horse battery"): demo@example.com, fern@example.com, june@example.com`.

Refusals and failures:

- `db:migrate`, `db:migrate:new`, `db:reset:local` and `dev:seed` stop with `Refusing to run: the database host is "<host>", not this machine...` (exit 3) when `DATABASE_URL` points elsewhere.
- `db:migrate:new` without a valid name: `Pass a migration name in snake_case...` (exit 2).
- `db:reset:local` with a wrong typed name: `Confirmation did not match. Nothing was changed.` (exit 4); with no terminal and no `--yes`: `Confirmation needed...` (exit 4).
- `setup` with Node older than 20: `Node <version> is too old...` (exit 5).

Example: `npm run db:reset:local -- --seed --yes`.

## Checks

| Command | Arguments | What it changes | Risk |
| --- | --- | --- | --- |
| `check` | none | Nothing in the repository. Typechecks both workspaces, builds the backend, runs the backend integration tests against the local `echo_test` database | local |
| `test:scripts` | none | Nothing. Runs the unit tests of the commands themselves | local |
| `smoke` | `--env <e>`, `--with-email` | Nothing in the data, apart from one sign-up code request on non-production environments | read-only |

- `check` prints `== <step>` before each step and `ok  <step>` after it, then `all checks passed`. It stops at the first failing step and exits with that step's code.
- `smoke` prints `smoke <env>: <url>`, one line per check (`ok    <check>` or `FAIL  <check> (<reason>)`), then `all <n> checks passed` or `<k> of <n> checks failed` (exit 1). The checks are: root answers 200, Terms and Privacy pages answer 200, a wrong login answers 401, a short password is refused with `TOO_SHORT`, the feed needs a session, and a sign-up code request to the Resend test address `delivered@resend.dev` is accepted. That last check runs on `local`, `dev` and `staging`, and on `production` only with `--with-email`. A wrong URL or an unreachable server shows `FAIL` lines with the reason or `timed out`.
- Missing `--env`: `Pass --env local|dev|staging|production. There is no default.` (exit 2).

Example: `npm run smoke -- --env staging`.

## Mobile, against a chosen server

| Command | What it does |
| --- | --- |
| `mobile:start` | Starts the Expo dev server |
| `mobile:web` | Starts the Expo web preview |
| `mobile:ios` | Builds a debug app, installs it on an iOS simulator, starts Metro and opens the app on it |
| `mobile:android` | Builds and runs a debug app on an Android emulator or device |
| `mobile:build:ios` | Builds a release app with the JavaScript and URL built in, installs it on an iOS simulator and launches it |
| `mobile:build:android` | Release-variant Android build |

All take `--env <e>` (required) and `--yes`. They change nothing in the repository; the chosen URL is passed to the app as `EXPO_PUBLIC_API_URL`.

Output: `<mode>: <what it does>`, then `backend: <env> -> <url>`, then the tool's own output.

The iOS commands build with `xcodebuild` rather than `expo run:ios`, because Expo looks for a `Simulator.app` that current Xcode does not ship. They use the booted simulator, or boot the first available iPhone. They generate `mobile/ios` if it is missing, point Xcode at the Node that runs the command, and run `pod install` when the pods are out of date. Builds are signed for the simulator: an unsigned build has no keychain access, so sign-in cannot save its token. Extra output: `building <Debug|Release> for <device>`, then for `mobile:ios` `installed <bundle id> on <device>` and `app opened; Metro is running (Ctrl+C to stop)`, and for `mobile:build:ios` `release build installed and launched on <device>: <path to .app>`.

Refusals:

- A release build with `--env local`: `A release build must not point at localhost...` (exit 3).
- `--env production`: asks you to type `production`; `--yes` skips the prompt. Wrong text or no terminal: exit 4.
- iOS without the Xcode Simulator component: `No iOS simulator runtime is available...` (exit 5).
- Android without an SDK (`ANDROID_HOME`) or with under 10 GiB free: a message naming which (exit 5).

Example: `npm run mobile:web -- --env dev`.

### UI flows

`mobile:e2e` runs the Maestro flows in `mobile/.maestro/` on the booted iOS simulator, in the order set in `mobile/.maestro/config.yaml`: `welcome` (the signed-out start and sign-in screens), `sign-in` (signs in as `demo@example.com`) and `tabs-light` (signs in, then screenshots the four tabs). It takes no arguments and changes nothing in the repository.

Before it runs:
- **Maestro:** Maestro is installed (`brew install mobile-dev-inc/tap/maestro`).
- **Backend:** the local backend is running and seeded (`npm run dev`, `npm run dev:seed`).
- **App and Metro:** `npm run mobile:ios -- --env local` is running, which installs the debug app and serves it from Metro on port 8081.

Output: one line per step, then `[Passed] <flow> (<time>)` or `[Failed] <flow>` per flow and `<n>/<n> Flows Passed`. A JUnit report is written to `mobile/.maestro/report.xml` (ignored by git), and screenshots go to `~/.maestro/tests/<run>/`. Any failed flow exits 1.

## Admin

Admin commands act on a database you choose with `--target local|dev|staging|production`. There is no default and no admin API. They reuse the backend's own service code, so an admin removal follows the same rules as the owner's delete.

**Target guard** (applies to every admin command; recorded here only):

- The database URL and bucket settings come from `.env.admin` at the repository root, which git ignores. Copy `.env.admin.example` and fill in the targets you need. A command reads only keys that start with its own target, for example `STAGING_DATABASE_URL`. A missing URL is an error (exit 2). A `local` target must point at this machine (exit 3).
- Commands that change data print what they would change and do nothing unless `--apply` is given: the last line is `dry run: nothing was changed. Run again with --apply to do it.`
- With `--apply` on `production`, you must type `production` first; `admin:user:delete` also asks for the account's handle on every target. `--yes` skips these prompts everywhere except `production`. With no terminal and no `--yes`: `A confirmation is needed, but this is not an interactive terminal. Nothing was changed.` (exit 4). A wrong answer: `Confirmation did not match. Nothing was changed.` (exit 4).
- Applied actions are not recorded anywhere beyond the printed result.

Every admin command starts with `target: <target>`.

| Command | Arguments | What it does | Risk |
| --- | --- | --- | --- |
| `admin:user:find` | `<handle or email>` | Prints `handle`, `id`, `status` (active or suspended), `joined`, and counts of posts, replies and reports on their posts | read-only |
| `admin:reports:list` | none | Prints up to 100 reports, newest first: time, post id, author, mood, the post text (first 120 characters) and any reason; `no reports.` when empty | read-only |
| `admin:post:remove` | `<post id>` | Clears the text, removes photos, replies, reactions and saves; the author's 24-hour wait stays | user data |
| `admin:user:suspend` | `<handle>` | Sets the account inactive, which stops sign-in and every session; data stays | user data |
| `admin:user:unsuspend` | `<handle>` | Sets the account active again | user data |
| `admin:user:delete` | `<handle>` | Deletes the account, its posts, replies and bucket files, as self-deletion does | user data, irreversible |

Output of the commands that change data, after `target:`: the lines describing what would change, then either the dry-run line, or on `--apply` the result line (`removed post <id>.`, `<handle> suspended.`, `<handle> restored.`, `deleted <handle>.`) and `applied.`. When nothing needs doing: `<handle> is already active. Nothing to do.` (or `suspended`). When the target does not exist: `error: No account with handle "<handle>" on <target>.` or `No live post with id "<id>" on <target>.` (exit 1).

Examples:

```
npm run admin:user:find -- --target staging QuietLantern42
npm run admin:post:remove -- --target dev <post id>            # dry run
npm run admin:post:remove -- --target dev <post id> --apply
```
