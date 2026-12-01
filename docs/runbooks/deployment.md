# Development deployment

1. Run `npm ci` at the repository root. Set backend variables from `backend/.env.example`; for a fresh local Postgres database only, set `DB_SYNCHRONIZE=true` for first startup, then return it to `false`. Do not reset existing Railway Postgres data.
2. Run `npm --workspace=backend run build`, `npm --workspace=backend test -- --runInBand`, and `npm --workspace=mobile run typecheck`.
3. Set `EXPO_PUBLIC_API_URL` to a backend URL reachable from the device. Follow `mobile/.env.example`. Run Expo locally with `npm --workspace=mobile start`; build with the native Android or iOS toolchain.
4. In Railway, link the backend's `S3_BUCKET`, `S3_ENDPOINT`, `S3_REGION`, `S3_ACCESS_KEY_ID`, and `S3_SECRET_ACCESS_KEY` to private bucket variables. Keep `DATABASE_URL`, `JWT_SECRET`, and `JWT_EXPIRES_IN` in the backend. Railway supplies `PORT`. Keep `DB_SYNCHRONIZE=false`.
5. Deploy the verified backend source. Check `/`, authenticated `GET /users/me`, posting and reporting, and avatar/chat image upload and read on a device. A report must leave the post published. Verify a second concurrent post receives a cooldown response.
6. Remove obsolete backend variable names (`BACKEND_HOST`, `BACKEND_PORT`, `FIREBASE_*`, `OPENAI_API_KEY`, `REDIS_*`, and manually set `PORT`) after the backend cutover. The Redis and Railway Expo development services have already been removed. Keep Postgres and the bucket. A detached old Redis volume requires a separate deletion decision.

The [plan](../plans/lean-app-overhaul.md) records unfinished device checks and variable cleanup. The backend is deployed; a local native build and device behavior still need verification.
