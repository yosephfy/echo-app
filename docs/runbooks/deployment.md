# Development deployment

1. Run `npm ci` at the repository root. Set backend variables from `backend/.env.example`; for a fresh local Postgres database only, set `DB_SYNCHRONIZE=true` for first startup, then return it to `false`. Do not reset existing Railway Postgres data.
2. Run `npm --workspace=backend run build`, `npm --workspace=backend test -- --runInBand`, and `npm --workspace=mobile run typecheck`.
3. Set `EXPO_PUBLIC_API_URL` to a backend URL reachable from the device. Follow `mobile/.env.example`. Run Expo locally with `npm --workspace=mobile start`; build with the native Android or iOS toolchain.
4. In Railway, link the backend's `S3_BUCKET`, `S3_ENDPOINT`, `S3_REGION`, `S3_ACCESS_KEY_ID`, and `S3_SECRET_ACCESS_KEY` to private bucket variables. Keep `DATABASE_URL`, `JWT_SECRET`, and `JWT_EXPIRES_IN` in the backend. Railway supplies `PORT`. Keep `DB_SYNCHRONIZE=false`.
5. Deploy the verified backend source. Check `/`, authenticated `GET /users/me`, posting and reporting, and avatar/chat image upload and read on a device. A report must leave the post published. Verify a second concurrent post receives a cooldown response.
6. After backend and mobile work without Redis, Firebase, or the Railway Expo server, remove their obsolete variables and services. Keep Postgres and the bucket.

The [plan](../plans/lean-app-overhaul.md) records unfinished cutover checks. Passing compilation does not mean the app is deployed or device verified.
