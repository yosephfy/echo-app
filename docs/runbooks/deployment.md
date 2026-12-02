# Development and deployment

## Branches and environments

Three protected branches, never deleted or force-pushed and changed only by pull request: `dev`, `staging`, `main`. Work happens on short-lived feature branches merged into `dev`. Promote in order with pull requests, each after its checks pass: `dev` to `staging`, then `staging` to `main`. Each branch deploys to its own Railway environment (development, staging, production) with its own Postgres, private bucket and backend.

## Local backend

1. Run `npm ci` at the repository root (it also runs `prisma generate`).
2. Have a PostgreSQL 16 database. Create `echo_dev` and `echo_test`, then set `DATABASE_URL` for `echo_dev` and copy the other variables from `backend/.env.example`. Without `RESEND_API_KEY` no email is sent.
3. Apply the schema with `npx prisma migrate deploy` in `backend/`. To change the schema, edit `backend/prisma/schema.prisma` and run `npx prisma migrate dev --name <change>`; commit the generated migration.
4. Run `npm --workspace=backend run start:dev`.
5. Tests: `npm --workspace=backend test`. They use `TEST_DATABASE_URL` (default `postgresql://echo@127.0.0.1:5433/echo_test`), apply migrations themselves and keep photos in memory.

## Railway (each environment)

1. Set `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `PORT=3000`, the five `S3_*` references to the environment's private bucket, `RESEND_API_KEY` and `MAIL_FROM`. Keep secrets out of the repository and the app.
2. The build runs `npm ci` and `npm run build`; the pre-deploy command is `npm --workspace=backend run deploy:db` (it runs `prisma migrate deploy`); the start command is `npm run start:prod`.
3. To empty a development database that holds old data, set `WIPE_DATABASE_ON_DEPLOY=true` on the backend for one deploy (it drops and recreates the public schema before migrating), then delete the variable. Never leave it set.
4. After a deploy check `/`, a sign-up through the emailed code, authenticated `GET /users/me`, posting twice quickly (the second gets the wait), a photo upload and read, and `/legal/terms`.

## Mobile

Set `EXPO_PUBLIC_API_URL` for the target environment (see `mobile/.env.example`), run Expo with `npm --workspace=mobile start` and build with the native Android or iOS toolchain.

The [lean overhaul plan](../plans/lean-app-overhaul.md) records unfinished device checks.
