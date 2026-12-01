# Lean app architecture overhaul

Status: In progress

## Goal

Run Echo during development on a small, understandable stack: one NestJS backend, PostgreSQL, a private Railway storage bucket, and locally built Expo/React Native apps. Publish posts immediately, store user reports for a future admin dashboard, schedule only on-device reminders, and remove Redis, Firebase, OpenAI moderation, Expo Push Service, EAS, and placeholder.co from the running system. Make business rules, access controls, code boundaries, deployment configuration, and documentation consistent.

## Scope

- Backend, mobile app, shared contracts, tests, dependencies, local setup, and the connected Railway development deployment.
- Create a Railway bucket. Existing Firebase media does **not** need copying or backfilling; this is a development app and old media may be discarded. Do not add a data migration framework solely for this overhaul.
- Keep the existing Railway Postgres data in place. No database wipe or schema reset is planned. Legacy rows and unused tables can remain until their exact cleanup impact is reviewed separately.
- Review every application module, route, entity, hook, screen, service, dependency, and deployment setting as each phase is executed. Record any newly discovered material change in this plan before implementing it.
- Treat the uncommitted changes already in this checkout as candidates to review and finish, not as completed or deployed work. Keep unrelated user changes intact.
- Prefer one authoritative implementation per business rule and one mobile API/socket/upload path. Extract shared code only where callers genuinely duplicate behavior.

## Out of scope

- Automated content moderation, an admin dashboard or report-resolution workflow, remote push notifications, Expo EAS, a Redis replacement service, or copying existing Firebase files.
- New product features, speculative service boundaries, analytics, billing, or a general redesign of the interface.
- Deleting a Railway service, bucket, database, or development data before the replacement path is verified. Production deployment requires its own explicit confirmation.

## Pre-implementation brief

- The repo now has a root `docs/` tree with `reference/`, `decisions/`, `runbooks/`, and `plans/`, plus legacy root documents (`BACKEND_CHANGES.md`, uncommitted `LEAN_ARCHITECTURE.md`) and in-app pages under `mobile/assets/docs/`. There is no accepted ADR or docs generator. The docs check command is recorded in `docs/RULES.md`.
- Railway currently has backend, mobile Expo development server, Postgres, and Redis services, and no bucket. The backend's latest deployment failed. Its pre-deploy command includes `npm install; npm audit`; mobile runs `npx expo start --clear`. Recheck this baseline before changing Railway.
- Local backend build, mobile typecheck, and 12 targeted tests passed after the uncommitted integration removals. The full backend suite still has 13 failing suites, mostly tests lacking Nest providers. A live Postgres/device end-to-end check has not run.
- Code and docs drift: `mobile/assets/docs/about.md` still claims automated filtering, `mobile/assets/docs/help.md` says an admin can review reports now, and `LEAN_ARCHITECTURE.md` still calls for Firebase media migration. The user has chosen immediate publication, report storage only for now, and no media migration.
- Railway buckets are private; temporary presigned URLs can be used for direct upload/download. `expo-notifications` supports local scheduled notifications without Expo Push Service. Sources: [Railway bucket guidance](https://docs.railway.com/storage-buckets/uploading-serving), [Expo notifications](https://docs.expo.dev/versions/latest/sdk/notifications/).

## Steps

### 1. Establish contracts and review the existing changes

- [x] Recheck the Git diff, dependency lockfile, Railway service settings/variable **names**, and the current app behavior. Review the already changed moderation, Redis, notification, avatar, EAS, admin guard, and docs files before extending them; split or revert any unsafe partial change. In particular, remove or disable the unneeded admin report route/UI while keeping report submission and storage.
- [x] Write one normative business-rules document covering immediate publication, the 24-hour cooldown (including removed posts), the UTC or chosen streak day boundary, post visibility and engagement, report storage, chat privacy, media access, account deletion, and notification limits. State plainly that reports do not trigger automatic review or removal yet. Resolve contradictions between code and in-app text.
- [ ] Define and test API contracts for pagination, allowed post/reply/chat lengths, validation errors, safe response fields, and mobile settings. Enforce limits on the server rather than only in UI controls.

### 2. Close access and data-exposure gaps before rollout

- [ ] Return explicit safe DTOs from user/profile, secret/detail/list, report, and WebSocket boundaries. Never serialize `passwordHash`, private user fields, or full ORM entities into public events. Decide whether feed/reply real-time events are public to signed-in users or subscription-scoped, and enforce that policy.
- [ ] Require authentication for relevant sockets and conversation membership before joining chat rooms. Scope message idempotency tokens to sender and conversation; reject cross-conversation token reuse. Test unauthorized room joins, event payloads, and token collisions.
- [ ] Apply one published/owner visibility policy to feed, search, detail, bookmarks, reactions, caps, replies, and reporting. Removed posts must not be fetched or engaged through an alternate route. Store a report without changing the post status; reject duplicate or invalid reports.
- [ ] Remove or disable the existing admin report routes and mobile panel until the later dashboard is designed. Keep report records durable and accessible to a future authorized workflow, but expose no report list or resolution action now. Test that ordinary users cannot read reports or remove posts through those routes. Add minimal abuse controls for immediate posting and report submission without Redis.

### 3. Finish the PostgreSQL business rules

- [ ] Verify the Redis-free cooldown under concurrent requests using a real Postgres test: one insert succeeds, the other gets a cooldown response, and deleting a post does not reset the timer. Keep the post, mood/tag relations, usage counts, and streak update in one transaction so a failed request leaves no partial state.
- [ ] Stop creating or presenting `UNDER_REVIEW` posts in application code. Leave existing Railway rows and obsolete tables untouched; old rows may remain hidden by the new published-only read policy. Remove obsolete moderation/notification code and seed definitions. Keep schema synchronization off in Railway; document how a fresh development database is created without requiring a reset of the existing one.
- [x] Implement `DELETE /users/me` and complete account deletion across related database rows and owned bucket objects. The mobile app calls the API before local sign-out; the old JWT must no longer authorize actions afterward.

### 4. Replace Firebase Storage with a Railway bucket

- [x] Create one private Railway storage bucket in the app's region. Configure bucket name, endpoint, region, access key, and secret key as backend-only Railway variable references. Keep credentials out of the mobile bundle and logs; verify a small test object can be uploaded and read.
- [ ] Add a minimal backend storage service with server-generated object keys and short-lived direct-upload grants. Validate authenticated ownership, media kind, MIME type, and size; confirm the object exists before accepting its key as an avatar or chat attachment. Reject client-supplied arbitrary attachment URLs.
- [ ] Store object keys in database fields. Serve stable backend media routes that redirect to short-lived bucket URLs; require conversation membership for chat media and define access for avatars. Cover upload, read, replace, delete, expiry, and unauthorized access on a device and in API tests.
- [ ] Switch the existing mobile avatar and chat image callers to one upload adapter. Remove Firebase custom-token sign-in, Firebase storage utilities/modules, Firebase SDK dependencies, and Firebase variables after both upload flows pass. Old development Firebase URLs/files are intentionally left behind; no copy or backfill is planned.

### 5. Simplify mobile and shared code

- [ ] Finish and device-test local 21-hour/24-hour cooldown reminders, including permission denial, app restart, cancellation when disabled, and account switch. Remove obsolete push tokens, queues, backend endpoint, and push-only settings. Document that chat/comment notifications require the app to be open.
- [ ] Finish initials-based avatar fallback and remove placeholder.co requests and random-avatar controls. Keep uploaded-avatar removal working.
- [ ] Remove EAS configuration and verify local Android/iOS development and release build commands with native toolchains. Decide whether the Railway `mobile` Expo development server serves any remaining purpose; remove it after local/mobile access is verified.
- [ ] Replace hardcoded production and localhost API/socket URLs with one validated environment-specific mobile base URL. Share one authenticated socket connection lifecycle for feed/replies/chat where practical; verify reconnect, logout, and room membership.
- [ ] Consolidate duplicated secret visibility/DTO/count mapping across feed, trending, search, bookmarks, reactions, and caps; duplicated pagination/filter parsing; and settings validation/audit writes. Remove unused Firebase upload and pagination helpers, dead options, and backend/mobile misplaced dependencies after import checks. Keep modules focused on their own domain.

### 6. Verify, deploy, and remove unused Railway resources

- [ ] Replace or repair the 13 failing backend stub suites with meaningful tests. Run backend build/full tests, mobile typecheck, clean-install/lockfile checks, and focused API/Postgres/device flows for posting, report persistence, chat privacy, upload, deletion, and reminders. Record any unavoidable device/tooling gap.
- [x] Fix Railway backend build/pre-deploy commands so dependency audit findings cannot fail an otherwise valid deployment; use reproducible installs, an appropriate start command, and a health check. Confirm the backend deploys and serves authenticated API requests before removing dependencies.
- [x] Set the minimum backend variables: `DATABASE_URL`, `JWT_SECRET`, a deliberate JWT expiry, `PORT=3000`, and bucket credentials/references. No admin email variable is needed until the dashboard work. Remove unused OpenAI, Redis, Firebase, duplicate host/port, and client-only Firebase variables from the backend only after the corresponding code is live. Check variable **names**, never print secret values in reports.
- [ ] Deploy in this order after explicit Railway deployment confirmation: bucket and backend storage/config, backend with the security/business-rule changes, local mobile build, then smoke tests. Once the deployed backend no longer connects to Redis/Firebase and the mobile build needs no Railway Expo server, delete the Redis and mobile services and obsolete variables. Do not delete Postgres or the new bucket.
- [ ] Perform a final file-by-file architecture/dependency review and update `docs/reference/`, `docs/decisions/`, and `docs/runbooks/` plus the in-app About/Help pages to match shipped behavior. Record the vendor and moderation decisions in a decision record, remove stale duplicate facts from `BACKEND_CHANGES.md`/`LEAN_ARCHITECTURE.md`, and update `docs/README.md` links. Run the docs checker and `git diff --check`; do not commit unless requested.

## Verification

- [x] `npm ci` succeeds from a clean checkout and the lockfile matches both workspace manifests.
- [x] `npm --workspace=backend run build` and `npm --workspace=mobile run typecheck` pass.
- [x] `npm --workspace=backend test -- --runInBand` passes with no missing-provider stub suites.
- [ ] Postgres integration tests prove atomic posting/cooldown, published-only visibility, safe DTOs, report persistence without status changes, and account deletion. The existing Railway database remains intact.
- [ ] API/socket tests prove no secret fields leak, removed content cannot be engaged, and unauthorized chat users cannot join/read a room or media object.
- [ ] Local iOS/Android checks prove avatar/chat uploads, bucket reads, initials fallback, and scheduled reminders without Expo Push or EAS.
- [x] Railway shows a healthy backend, Postgres, and private bucket; no Redis/mobile development service or obsolete vendor variables after cutover. Verify service status and variable names without exposing values.
- [ ] In-app About/Help, business rules, architecture, deployment steps, and actual code agree; `sh .agents/skills/docs-workflow/scripts/docs-check.sh docs` and `git diff --check` pass.

## Current checkpoint

- The backend is online at `https://backend-production-c054.up.railway.app/`; its `/` health endpoint returned 200 after setting `PORT=3000`. The variable-cleanup deployment of source commit `f5ded7c` succeeded, with no staged Railway changes. PostgreSQL and the private Railway bucket are online. The Redis and Railway Expo development services and detached Redis volume have been removed. The backend now has `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `PORT`, and five `S3_*` variables.
- A clean `npm ci`, backend build, 26 backend tests, mobile typecheck, docs checker, and `git diff --check` pass locally. The 13 provider-free stub suites were removed; focused report, chat, and storage boundary tests were added. Bookmarks now paginate in PostgreSQL and filter unpublished posts; S3 account cleanup checks per-object deletion errors. Mobile socket listeners and room joins now follow token changes without duplicate reconnect handlers. This is not yet exhaustive API or device coverage.
- Isolated PostgreSQL API checks confirmed one of two concurrent posts succeeded, the other got a cooldown response, and a report was stored. With a local no-object S3 response stub, account deletion removed the account and its post, and the old JWT returned 401. A live disposable account then uploaded a tiny avatar, read its signed bucket URL (200), deleted the account (200), and received 404 from that same signed URL afterward.
- Live Railway checks registered three disposable accounts and verified authenticated profile reads, avatar and chat image uploads through the bucket, public avatar reads, member-only chat media reads, report persistence and duplicate rejection, chat membership enforcement, and account deletion. The disposable accounts were deleted afterward.
- An iOS native build attempt installed CocoaPods but could not proceed because the local Xcode installation lacks `Simulator.app`. A clean Android Expo prebuild passed the picker path that previously failed, and Gradle compiled that module, but `assembleDebug` stopped during native compilation with `No space left on device`. About 3.1 GiB remained afterward. No Android device or emulator is available for runtime flows.
- Remaining work includes native app testing and fuller API/security coverage. The owner explicitly approved deleting the obsolete backend variables and Redis volume; both cleanup actions and the resulting Railway deployment are complete. Presigned PUT uploads can leave oversized unreferenced objects because the current grant does not bind the actual byte length; a constrained upload policy or bucket cleanup should be designed before opening uploads to a large audience.

## Owner decisions and actions

- The owner authorized committing and pushing this overhaul directly to `main` for Railway deployment.
- Install the missing iOS Simulator component or provide a device for the final iOS check. Free enough disk space for the Android native build, then run it and use an Android device or emulator for runtime validation. No device is currently available to the agent.

## Docs to update

- `reference/`: `docs/reference/business-rules.md` (sole normative business-rules source), `docs/reference/architecture.md`, and API/permissions reference; also update `mobile/assets/docs/about.md` and `help.md`.
- `decisions/`: one numbered ADR for Postgres-only cooldown, report storage with dashboard deferred, local reminders/builds, and Railway bucket storage; link rather than repeat normative rules.
- `runbooks/`: `docs/runbooks/deployment.md` with local build, bucket/env setup, verification, and service removal steps.
- Existing docs: reconcile or replace `LEAN_ARCHITECTURE.md`, `BACKEND_CHANGES.md`, and the Nest template `backend/README.md`; index every retained docs file in `docs/README.md`. No diagrams folder exists.
- Docs check/generate: run the checker recorded in `docs/RULES.md`; no generator is configured. Do not install a new hook, CI job, or script without separate approval.

## Open questions

- None for this draft. The future admin dashboard will have its own plan and access decision.
