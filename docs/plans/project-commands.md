# Project commands

Status: In progress

## Goal

Give Echo one small set of `npm run` commands that wrap its repeated multi-step work: running and checking the project locally, building and running the mobile app against a chosen server (local, dev, staging or production), a basic smoke check of a deployed backend, and a few admin actions on accounts and posts. Finish with one document in `docs/` that explains the shape and output of every command.

## Scope

All commands run from the repository root as `npm run <name>` (arguments after `--`). Scripts live in `scripts/` (shared and mobile commands) and `backend/scripts/admin/` (admin commands). The commands are:

**Local setup and run**

| Command | What it does | Risk |
| --- | --- | --- |
| `setup` | Installs dependencies, generates the Prisma client, checks Node, the local Postgres and `.env` | local |
| `db:local:start`, `db:local:stop` | Start or stop the local Postgres (Homebrew, port 5435, databases `echo_dev` and `echo_test`) | local |
| `dev` | Starts the local database if needed, applies migrations, runs the backend with watch mode | local |
| `db:migrate` | Applies migrations, only to a local database | local |
| `db:migrate:new <name>` | Creates a migration from schema changes | local |
| `db:reset:local` | Drops and recreates the local database, migrates it, optionally seeds it | local, destructive |
| `dev:seed` | Fills the local database with demo accounts, posts and replies; refuses any non-local database | local |

**Checks**

| Command | What it does | Risk |
| --- | --- | --- |
| `check` | Typechecks both workspaces, builds the backend, runs the backend integration tests | local |
| `smoke --env <e>` | Non-destructive HTTP checks on a deployed backend: root, legal pages, a wrong login gives 401, password-rule errors, auth required | read-only |

**Mobile, against a chosen server**

| Command | What it does | Risk |
| --- | --- | --- |
| `mobile:start --env <e>` | Starts Expo pointed at that backend | local |
| `mobile:ios --env <e>` | Builds and runs a debug app on an iOS simulator or device | local |
| `mobile:android --env <e>` | Builds and runs a debug app on an Android emulator or device | local |
| `mobile:web --env <e>` | Expo web preview against that backend | local |
| `mobile:build:ios --env <e>` | Release-mode iOS build with that backend's URL built in | local |
| `mobile:build:android --env <e>` | Release-mode Android build with that backend's URL built in | local |

`--env` is `local`, `dev`, `staging` or `production`. Each environment's base URL lives in one file, `mobile/environments.json`. A command prints the URL it will use before it starts. Pointing at `production` asks the person to type `production` (skipped with `--yes`). A release build refuses a `localhost` URL.

**Admin (act on a database you point them at)**

| Command | What it does | Risk |
| --- | --- | --- |
| `admin:user:find <handle or email>` | Shows account status, join date, counts of posts, replies and reports | read-only |
| `admin:reports:list` | Lists stored reports, newest first, with the post text | read-only |
| `admin:post:remove <id>` | Removes a post as an owner deletion does (text cleared, photos and replies removed, the author's 24-hour wait kept) | user data |
| `admin:user:suspend <handle>`, `admin:user:unsuspend <handle>` | Sets the account inactive or active again, which stops or restores sign-in and sessions | user data |
| `admin:user:delete <handle>` | Deletes the account and its bucket files, the same as self-deletion | user data, irreversible |

## Out of scope

- Anything that talks to Railway: promote, deploy, environment and secret checks, the one-time wipe flow, branch checks.
- Docs and boards check commands, which the current process already covers (`docs-check.sh`, `check-status.sh`, the ui-boards doctor).
- A GitHub Actions workflow, an audit table for admin actions, a generated commands document, a `help` command, log tailing, a raw SQL console, bulk admin actions and restoring a deleted post.
- Fixing the native toolchain (see the brief) and the broken root `npm run lint`.

## Pre-implementation brief

- **Docs rules.** A plan needs the owner's approval before implementation; docs and code change together; every file in `docs/` is linked from `README.md`; no fact is stated in two places. The commands document is a reference page, so it describes current behavior only.
- **Today's scripts.** The root has `lint`, `format`, `build`, `dev:deps` (Docker, which does not run on this machine), `dev:backend`, `dev:mobile`, `start:prod` and `start`. `backend` has Nest and Jest scripts plus `prisma:generate`, `prisma:migrate:dev`, `prisma:migrate:deploy` and `deploy:db`, which Railway runs before each deploy and must keep working. `mobile` has `start` and `typecheck`. The new commands replace the root ones that overlap (`dev:deps`, `dev:backend`, `dev:mobile`) and leave the rest alone.
- **Local database.** Tests and local runs use a Homebrew PostgreSQL 16 started with `initdb` and `pg_ctl` on port 5435, with `LC_ALL=en_US.UTF-8` set. The backend reads `DATABASE_URL`; tests read `TEST_DATABASE_URL` (default `postgresql://echo@127.0.0.1:5435/echo_test`) and apply migrations themselves.
- **Environments.** Base URLs: dev `https://backend-dev-fd35e71f.up.railway.app`, staging `https://backend-staging-704499fd.up.railway.app`, production `https://backend-production-c054.up.railway.app`, local `http://localhost:3000` (an Android emulator uses `http://10.0.2.2:3000`). The mobile app reads `EXPO_PUBLIC_API_URL`, and a release build requires it.
- **Native blockers.** The iOS commands need the Xcode Simulator component, which is missing on this machine. The Android commands need more free disk space (18 GiB of a 96%-full disk already stopped one build). Until fixed, those commands must stop with a clear message instead of failing deep inside a build. The web preview and `mobile:start` work today.
- **Admin access.** There is no admin API and no Railway access from scripts. Admin commands connect directly with Prisma and the bucket variables. The database URL for each target comes from a gitignored `.env.admin` file the owner fills in from the Railway dashboard. A command only ever reads the URL for the target it was given.
- **Reuse, not copies.** `admin:post:remove` and `admin:user:delete` must use the same service code as the owner's own delete (`PostsService.remove`, `UsersService.deleteAccount`) through a Nest application context, so the rules cannot drift. That needs a small admin method on each service that skips the owner and password checks.
- **Existing suspension flag.** `User.active` already exists and `JwtStrategy` and socket authentication already reject inactive accounts, so suspending needs no schema change.

## Conventions

- Scripts are Node (CommonJS) files for shared and mobile commands, and TypeScript run with `ts-node` for admin commands that import backend code.
- One small shared helper (`scripts/lib/`) parses flags, prints errors and prompts for typed confirmation, so every command behaves the same: `--env`/`--target` required where it matters, `--yes` for non-interactive use, a non-zero exit code on any failure, and a final line saying what happened.
- **Admin guards.** `--target local|dev|staging|production` is required; the database URL comes only from `.env.admin` for that target; a command that changes data prints exactly what it would change and does nothing without `--apply`; on production `--apply` also asks the person to type the target name, and `admin:user:delete` also asks for the handle; database URLs and bucket secrets are never printed; applied actions are not recorded anywhere beyond their printed result.
- **Local guards.** `db:migrate`, `db:reset:local` and `dev:seed` refuse a `DATABASE_URL` whose host is not `127.0.0.1` or `localhost`.

## Steps

- [x] **Shared helper and registry.** Add `scripts/lib/` (flag parsing, output, typed confirmation, environment lookup) and `mobile/environments.json`, with unit tests for flag parsing, the production confirmation and the localhost guard (Node's built-in test runner).
- [x] **Local setup and run.** Add `setup`, `db:local:start`, `db:local:stop`, `dev`, `db:migrate`, `db:migrate:new`, `db:reset:local` and `dev:seed` (the seed grows from the demo data used for the web preview). Remove the overlapping root scripts `dev:deps`, `dev:backend` and `dev:mobile`.
- [x] **Checks.** Add `check` (typecheck, backend build, integration tests, stop at the first failure) and `smoke --env <e>` (HTTP only, with a clear pass or fail line per check and a non-zero exit on any failure; the sign-up code request to `delivered@resend.dev` runs on dev and staging only unless `--with-email` is given).
- [x] **Mobile commands.** Add the six mobile commands. Each prints the chosen URL, applies the production confirmation and the `localhost` refusal for release builds, checks the prerequisite for its platform before starting (Simulator for iOS, free disk space and an SDK for Android) and exits with a plain message when it is missing.
- [x] **Admin plumbing.** Add `backend/scripts/admin/` with the shared guard (target, `.env.admin`, dry-run, confirmation), `.env.admin` to `.gitignore` and an `.env.admin.example`, plus the admin methods on `PostsService` and `UsersService` with integration tests that prove they follow the same rules as the owner's delete.
- [x] **Read-only admin commands.** Add `admin:user:find` and `admin:reports:list`.
- [x] **Data-changing admin commands.** Add `admin:post:remove`, `admin:user:suspend`, `admin:user:unsuspend` and `admin:user:delete`, in that order, each with its dry-run output and guards tested before the next is added.
- [x] **Documentation.** Write `docs/reference/commands.md`: for every command, its name, arguments and flags, what it changes, its risk, an example invocation and the shape of its output (the lines printed on success, a dry run, a refusal and a failure, and the exit code). Link it from `docs/README.md`, update `docs/runbooks/deployment.md` to point at the commands that replace its manual steps, and record the admin target guard in one place only.
- [x] **Cleanup.** Re-read every command against the document, remove any command or flag the document does not describe, and set the plan to Shipped.

## Verification

- [x] The helper's unit tests pass: a missing `--env` or `--target` fails, `production` without the typed confirmation fails, a non-local database refuses the local-only commands, and `--yes` skips only the prompts it is allowed to skip.
- [x] On a clean checkout `setup`, `db:local:start`, `dev`, `db:reset:local`, `dev:seed`, `check` and `db:local:stop` run in order and succeed.
- [x] `smoke` passes against dev and staging; an unreachable server prints a `FAIL` line with the reason.
- [x] `mobile:web --env dev` and `mobile:start --env staging` start against the right backend. `mobile:ios` and `mobile:android` either build or stop with the specific missing-prerequisite message. A release build for `localhost` is refused.
- [x] Admin commands against a local database: `find` and `reports:list` print what the database holds; `post:remove`, `suspend` and `delete` show a dry run without `--apply`, change only the named post or account with it, leave other data unchanged, and the removed post's author still has the 24-hour wait. The integration tests for the new service methods pass.
- [x] No command prints a database URL, token or bucket secret, and `.env.admin` is ignored by git.
- [x] `sh .claude/skills/docs-workflow/scripts/docs-check.sh docs`, the backend tests, the mobile typecheck and `git diff --check` pass.

## Docs to update

- `reference/`: new `commands.md` describing the shape and output of every command (the documentation step above).
- `decisions/`: none. The guards follow rules already recorded; a decision record is added only if a guard changes.
- `runbooks/`: `deployment.md` points to the commands that replace its manual local steps.
- `README.md`: add `commands.md` and this plan; remove the plan entry when it ships.

## Open questions

- None. The owner decided: no Railway scripts, no docs or boards check commands, no CI workflow, no audit table, and admin commands are local scripts that use a database URL the owner provides.
