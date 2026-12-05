# Development and deployment

## Branches and environments

Three protected branches, never deleted or force-pushed and changed only by pull request: `dev`, `staging`, `main`. Work happens on short-lived feature branches merged into `dev`. Promote in order with pull requests, each after its checks pass: `dev` to `staging`, then `staging` to `main`. Each branch deploys to its own Railway environment (development, staging, production) with its own Postgres, private bucket and backend.

## Local backend

Every command is described in [Project commands](../reference/commands.md).

1. `npm run setup` installs dependencies, generates the Prisma client and creates `backend/.env` from the example. Without `RESEND_API_KEY` no email is sent.
2. `npm run db:local:start` starts a local PostgreSQL 16 with `echo_dev` and `echo_test` (it needs Homebrew's `postgresql@16`).
3. `npm run dev` applies migrations and runs the backend. `npm run dev:seed` adds demo accounts. To change the schema, edit `backend/prisma/schema.prisma`, run `npm run db:migrate:new -- <name>` and commit the generated migration.
4. `npm run check` typechecks, builds and runs the backend tests (they use `TEST_DATABASE_URL`, apply migrations themselves and keep photos in memory). Without `S3_BUCKET`, `npm run dev` keeps photos in `backend/.local-storage`.
5. `npm run smoke -- --env dev` checks a deployed backend; `npm run mobile:start -- --env dev` points the app at it.

## Railway (each environment)

1. Set `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `PORT=3000`, the five `S3_*` references to the environment's private bucket, `RESEND_API_KEY` and `MAIL_FROM`. Keep secrets out of the repository and the app.
2. The build runs `npm ci` and `npm run build`; the pre-deploy command is `npm --workspace=backend run deploy:db` (it runs `prisma migrate deploy`); the start command is `npm run start:prod`.
3. To empty a development database that holds old data, set `WIPE_DATABASE_ON_DEPLOY=true` on the backend for one deploy (it drops and recreates the public schema before migrating), then delete the variable. Never leave it set.
4. After a deploy check `/`, a sign-up through the emailed code, authenticated `GET /users/me`, posting twice quickly (the second gets the wait), a photo upload and read, and `/legal/terms`.

## Mobile

`npm run mobile:ios -- --env <local|dev|staging>` builds and runs the app on the iOS simulator pointed at that environment's backend (URLs in `mobile/environments.json`); `npm run mobile:build:ios -- --env <env>` makes a release build. Testing on the simulator is in [device testing](./device-testing.md).

The app's JavaScript reaches phones only with a new app build. The EAS Update check on pull requests fails until the Expo account is linked to a GitHub user with access to the repository.
