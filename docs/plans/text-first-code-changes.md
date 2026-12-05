# Text-first code changes

Status: Shipped (one check waits for the owner: a code email to a real inbox)

## Goal

Make the running Echo app, backend and mobile, match the 30 Approved boards and the rules in the [text-first social experience plan](./text-first-social-experience.md), so that every board can be marked Shipped. This plan covers every code change that gets there: a new database model on Prisma in place of TypeORM, new endpoints, removals, and a restructuring of the mobile app around the boards' rows.

## Scope

- **Backend** (NestJS, Prisma, PostgreSQL, Railway bucket): identity and sign-up (password rule, emailed codes, password reset, avatars from a list, rolled handles, locked email), posts (one typed mood word, intent, up to 10 photos, delete only, Helpful marker), reactions (Like, Dislike, Cap with public counts), mute and block, activity, author profile, mood-word pages, and the removals that follow from the rules (editing, streaks, preset moods, avatar upload).
- **Database and data layer:** drop the whole database and model it again in Prisma. TypeORM is removed from the backend (package, 20 entities, module registrations), and every service moves to the Prisma client. The schema starts from one fresh Prisma Migrate migration. The development database and bucket hold nothing worth keeping and are wiped when the new backend first deploys (owner's decision), so nothing is mapped or preserved. The code's word "secret" becomes "post" in the schema, the API and the app, to match the boards.
- **Mobile** (Expo 54, React Native 0.81): a new design system from Foundations, a feature-based folder structure that mirrors the board rows, a rebuilt navigation shell, every Approved screen rebuilt to its board, and removal of the screens and code the boards dropped.
- **Shared rules:** the few constants both sides must agree on (avatar ids, mood word rules, password length, limits), kept in one small file per side and checked against each other by a test.
- **Legal pages:** Terms and Privacy Policy written once and served by the backend as web pages that the app opens.
- **Branches and environments:** three protected, non-deletable branches (`dev`, `staging`, `main`) with a Railway environment each, deployed in that order.
- **Tests and verification** for every item above, in both themes on a device.
- **Docs:** business rules, architecture, ADRs, runbooks and the in-app Help, About, Terms and Privacy text.

## Out of scope

- Anything the design plan lists as out of scope: automated moderation, an admin dashboard or report review, personalized ranking, photos in replies or chat
- The Popular feed's ranking rule. The feed and its switch stay as they are today; the rule is decided later.
- Photo moderation. The owner has put it out of scope, so photos publish immediately like text, and no vendor check, hold or review path is built. This is an accepted risk (the design plan's moderation-gate point is superseded).
- Final avatar artwork. Avatars use a placeholder set of emoji (see Phase 5) until artwork is supplied.
- Terms and Privacy beyond the first version. Once written, the text is not worked on further here.
- Preserving or converting existing development data. There is none to keep.

## Pre-implementation brief

Constraints that apply, from the docs and the code as they are today:

- **Boards are the spec.** Build only from Approved boards. A visible change that has no board gets a draft first (`ui-boards/runbook.md`). Behavior comes from [business rules](../reference/business-rules.md), which must be updated to the design plan's decisions in the same changes (docs rule: business rules live in exactly one reference file).
- **The lean overhaul's rules stay:** one authoritative implementation per rule, one mobile API, socket and upload path, Postgres-only cooldown, local reminders only, private bucket with signed URLs. See [lean app overhaul](./lean-app-overhaul.md); its remaining work (native builds, fuller API coverage, upload size binding) is not repeated here unless a step below depends on it.
- **No data to preserve.** The app is at a development stage; the owner allows dropping and remodeling the whole database and wiping the bucket. This supersedes the lean plan's line that no database wipe is planned, and the owner has chosen Prisma to replace TypeORM. Schema sync stays off; Prisma Migrate is the only way the schema changes.
- **Today's backend** is about 5,400 lines in 20 TypeORM entities with 33 query-builder or raw-SQL uses, and a user-row lock that enforces the cooldown. It has these modules: auth, users, secrets, replies, reactions, reply-reactions, caps, bookmarks, tags, moods, streaks, settings, reports, chat, storage. `Secret` has a many-to-many preset `Mood` catalog (10 moods), a `PUBLISHED/UNDER_REVIEW/REMOVED` status, and `PATCH /secrets/:id` and `PATCH /replies/:replyId` edit endpoints. Reactions are an enum (`like, love, haha, wow, sad`), one per user and post, separate from `Cap`. `UserBlock` exists but only chat start reads it and account deletion removes it; no endpoint creates a block, and the new `user_relation` table replaces it. Auth has only `register` and `login`. `PATCH /users/me/credentials` still accepts a new email and an 8-character password. `User.avatarUrl` points at an uploaded file.
- **Today's mobile app** has four tabs (Feed, Discover, Chats, Profile), stack screens (SecretDetail, AccountSettings, UserPicker, ChatThread), a custom theme context (`theme/themes.ts`) with the old palette, no custom fonts, a modal composer with an edit mode and a multi-mood picker, ten Settings screens, `react-query` for server data and `zustand` for auth and composer state. `localReminders.ts` still schedules a 21-hour and a 24-hour reminder.
- **Git today:** `origin` is `yosephfy/echo-app`; all work is on `main` and the lean plan allowed pushing straight to it. The new three-branch flow supersedes that once protection is on. Old remote branches (`chat-feature`, `discover-feat`, `userstats-patch`, two `copilot/*`) are left alone.
- **Unknown until measured:** the exact set of callers of each removed endpoint, hook and setting. Each removal step starts with a search and records what it found.

## Target structure

### Backend

Keep the NestJS module-per-domain layout. Changes by module:

| Module | Change |
| --- | --- |
| `auth` | Registration becomes start, verify, resend. Adds password reset (forgot, verify, reset). Adds the password rule and common-password check. Sessions end on reset (token version check). |
| `mail` (new) | A `MailService` with a console transport for development and a Resend transport for real sending, from `support@mail.tezerayo.com` (set as `MAIL_FROM`). Sends verification and reset codes. |
| `legal` (new) | Serves the Terms and the Privacy Policy as public web pages (`/legal/terms`, `/legal/privacy`) rendered from Markdown files in `backend/legal/`. |
| `users` | Rolled handles (roll and confirm), avatar id instead of upload URL, bio, public author profile by handle with the person's mood words, email read-only, account deletion that checks the password. Removes typed-handle and email-change paths. |
| `secrets` becomes `posts` | One typed mood word, optional intent, photos, delete only, feed and search that respect mute and block. Removes `PATCH`, the preset mood relation and `UNDER_REVIEW` writes. |
| `post-images` (new, inside `posts`) | The `PostImage` model, ordering, derivatives and cleanup. |
| `replies` | Delete only, Helpful marker, respect mute and block. Removes `PATCH`. |
| `reactions`, `caps` | Like, Dislike and Cap with public counts on every post response. The reaction enum shrinks. |
| `relations` (new) | Mute and block between users, replacing the old block table. Used by feed, search, replies, activity and chat. |
| `activity` (new) | Reads replies to you, Helpful marks on your replies and grouped Likes, with a per-user seen marker. |
| `moods` | Becomes a mood-word service over the `Post.mood` column: mood-word pages and each person's most used words. The preset catalog is retired. |
| `storage` | Adds the `post` media kind, size binding, re-encoding with metadata stripped, derivatives and unattached-upload cleanup. Retires the avatar upload kind for new uploads. |
| `chat` | Respects relations (block ends messaging both ways). Chat photos unchanged. |
| `prisma` (new) | A global `PrismaService`, the schema, migrations and test helpers. Replaces `TypeOrmModule` everywhere. |
| `streaks`, `settings` | `streaks` is removed. `settings` is audited and removed if the new Settings screens do not use it (reminder and appearance are on the device). |
| `reports` | Unchanged apart from the shared visibility rule. |

### Shared rules

The server is the authority for every rule. The app repeats a few for instant feedback while typing: mood word shape, password length, post and reply limits, intent values and the list of avatar ids. Each side keeps them in one plain TypeScript file with no framework imports (`backend/src/common/rules.ts` and `mobile/src/lib/rules.ts`), and one backend test imports both and fails if they differ. No shared package, so nothing depends on how Metro resolves workspaces.

### Mobile

Reorganize `mobile/src` by feature, one folder per board row, plus shared layers. Screens are migrated one row at a time (strangler order), not rewritten in one change.

```
mobile/src/
  app/            navigation shell, providers, session handling, notices
  ui/             design system: tokens, fonts, components from Foundations
  features/
    auth/         Welcome, SignIn, SignUp, VerifyEmail, ForgotPassword
    onboarding/   Profile (avatar and handle roll)
    read/         Feed, PostDetail, DeletePost, DeleteReply, ReportPost, post card, gallery
    write/        Composer, draft store, photo strip, cooldown
    explore/      Search, mood-word and hashtag pages
    activity/     List, bell and count
    messages/     List, NewChat, Thread, PhotoViewer
    you/          Profile, Saved
    profile/      Author
    safety/       Block and mute sheets, list hook
    settings/     Home, Password, DeleteAccount, Help, About, Blocked, Legal
  api/            one client, one socket, one upload adapter
  lib/            storage, reminders, time, sanitizing, errors
```

Rules for the new layout: a feature imports from `ui`, `api` and `lib`, never from another feature's internals; shared server hooks live in the feature that owns the data; `ui` imports nothing from features.

## Board to code map

Every Approved board and the work it needs. "Rebuild" means a new screen to the board; the old screen is deleted when the new one ships.

| Board | Today | Work |
| --- | --- | --- |
| Auth.Welcome | no screen | New. |
| Auth.SignIn | `auth/SignInScreen` | Rebuild; add Forgot password? link. |
| Auth.SignUp | `auth/SignUpScreen` | Rebuild; 10-character rule, Show, length bar, legal line. |
| Auth.VerifyEmail | none | New; needs `auth` verify and resend. |
| Auth.ForgotPassword | none | New; needs `auth` reset. |
| Auth.Notices | none | New; session ended, account deleted. |
| Onboarding.Profile | `ChooseProfileScreen` | Rebuild; avatar grid, handle roll. |
| Nav.WriteButton | `ComposeButtonComponent`, tab bar | New tab bar with the locked ring; needs cooldown time. |
| Read.Feed | `FeedScreen` | Rebuild with the new post card, Recent and Popular, bell. |
| Read.PostDetail | `SecretDetailScreen` | Rebuild; replies oldest first, Helpful, gallery. |
| Read.DeletePost, Read.DeleteReply | menus and modals | New confirm sheets; delete endpoints exist, behavior changes. |
| Read.ReportPost | `useReport` | Rebuild sheet; remove Edit post from the own-post menu. |
| Write.Composer | `ComposerModal`, `MoodPickerModal` | Rebuild; typed mood word, intent, photos, confirm sheet, cooldown. |
| Explore.Search | `DiscoverScreen` | Rebuild; grouped results, mood-word and hashtag pages. |
| Activity.List | none | New; needs `activity`. |
| Messages.List, NewChat, Thread, PhotoViewer | `Chat/*`, `UserPickerScreen` | Rebuild; one-to-one NewChat, photo viewer, mute and block in the menu. |
| You.Profile | `ProfileScreen` | Rebuild; edit avatar, handle roll and bio in place; posting status line. |
| You.Saved | `BookmarksScreen` | Rebuild on the new card. |
| Profile.Author | none | New; needs the public author endpoint. |
| Safety.Block | `useReport` area, none | New sheets on Profile.Author and Thread. |
| Settings.Home | `SettingsHomeScreen` | Rebuild; inline reminder and appearance, People section, legal rows. |
| Settings.Password | `ChangePasswordScreen` | Rebuild to the 10-character rule. |
| Settings.DeleteAccount | `DeleteAccountScreen` | Rebuild; three steps. |
| Settings.Help, About | markdown in `assets/docs` | Rewrite the text and the screens. |
| Settings.Blocked | none | New. |
| Settings rows and the Sign up line | none | Terms and Privacy Policy rows and the legal line open the web pages; no in-app screens (the Settings.Legal board is retired). |

## Data model

The whole database is dropped and remodeled in `backend/prisma/schema.prisma`; the first migration creates it. Names are proposals. Every id is a UUID, every model has `createdAt`, and cascades follow ownership (deleting a user deletes what they own).

| Model | Fields and rules |
| --- | --- |
| `User` | email (unique, never changed), password hash, handle (unique, only generated), avatar id, bio (up to 300), `passwordChangedAt` (a reset ends other sessions), `activitySeenAt`, active. |
| `PendingSignup`, `PendingReset` | email, code hash, expiry, attempt count, last sent. A signup row becomes a `User` only on a correct code. |
| `Post` | text, `mood` (lowercase letters, 2 to 20), `intent` (optional enum: just sharing, looking for advice, need to vent), author, `deletedAt`. Delete clears the text and removes photos; the row stays so the 24-hour wait still counts. No status enum: reports never change a post. |
| `PostImage` | post, object key, position (1 to 10), width, height, placeholder. The 10-per-post limit is enforced in the publish transaction. |
| `Hashtag` and its link to `Post` | Up to five per post, as today. |
| `Reply` | post, author, text (up to 1,000), `helpful` (set by the post's author on advice posts, one per reply, confirm in design). |
| `Reaction` | user, post, type `like` or `dislike`, unique per user and post. |
| `ReplyReaction` | user, reply, like only. |
| `Cap` | user, post, unique. Counts are public. |
| `SavedPost` | user, post, unique. |
| `Report` | user, post, optional reason up to 500, unique per user and post; never changes the post. |
| `UserRelation` | blocker, target, kind (mute or block), unique per pair and kind. |
| `Conversation`, `ConversationParticipant`, `Message`, `MessageClientToken` | As today, with the sender-and-conversation scoped idempotency tokens. Messages keep one optional photo key. |
| `Upload` | owner, key, kind (avatar kind retired; post, chat), size, attached or not, expiry. Lets cleanup remove unattached uploads and binds the size the grant allowed. |

Removed with the old schema: streaks, the preset mood catalog and its link table, the old block table, the settings definition and audit tables (unless the Settings audit finds a user), the `UNDER_REVIEW` status, and the old reaction types.

Two things Prisma does differently that the steps account for: the full-text index on post text is written as SQL inside the migration and searched with `$queryRaw`, and the cooldown's user-row lock becomes a `SELECT … FOR UPDATE` through `$queryRaw` inside an interactive `$transaction`.

## API changes

The route base `/secrets` becomes `/posts` everywhere, in the backend and the app.

| Endpoint | Change |
| --- | --- |
| `POST /auth/register` | Replaced by `POST /auth/register/start`, `POST /auth/register/verify`, `POST /auth/register/resend`. |
| `POST /auth/password/forgot`, `/verify`, `/reset` | New. Responses never reveal whether an email has an account. |
| `PATCH /users/me/credentials` | Password only, under the new rule. Email removed. |
| `PATCH /users/me/profile` | Bio only. No handle. |
| `POST /users/me/handle/roll`, `/confirm` | New. |
| `PATCH /users/me/avatar` | Takes an avatar id from the list. The upload kind is retired. |
| `DELETE /users/me` | Requires the current password. |
| `GET /users/by-handle/:handle` | New public author profile: handle, avatar id, join month, bio, mood words, no counts. |
| `GET /users/:id/stats`, `/users/me/stats`, `/streaks/me` | Removed. |
| `POST /posts` | One mood word, optional intent, photo keys in order, hashtag limit as today. |
| `PATCH /posts/:id` | Removed. |
| `DELETE /posts/:id` | Soft delete with redaction and photo removal. |
| `GET /posts/feed`, `/trending`, `/search`, `/find/:id` | Include photos, mood, intent, Like, Dislike and Cap counts; skip muted and blocked people. |
| `GET /moods/:word`, `/moods/:word/posts` | Mood-word page and its posts. The preset list endpoint is removed. |
| `PATCH /replies/:replyId` | Removed. `DELETE` stays. |
| `POST /replies/:id/helpful` | New, author of an advice post only. |
| `POST /posts/:id/reactions` | Like or Dislike. Counts are public. |
| `GET /activity`, `/activity/count`, `POST /activity/seen` | New. |
| `POST /relations`, `DELETE /relations/:userId`, `GET /relations` | New: mute, block, undo, list. |
| `POST /storage/upload-intent`, `/complete` | Adds the `post` kind and bound sizes; avatar kind refused. |
| Settings endpoints | Removed if unused after the audit step. |

## Steps

Each phase ends with its checks passing and the docs for that phase updated in the same change. The schema is replaced wholesale, so the old TypeORM modules cannot run against it: backend phases 1 to 4 land on one branch and the backend is deployed only when phase 4 is complete. Phase 5 (mobile foundation) can run in parallel with them; phase 6 screens start when the endpoints they need exist. Locally, Postgres runs from `docker compose`.

### Phase 0. Decide and prepare

- [x] Owner approves this plan. No open question blocks phase 1.
- [x] Record a baseline (see Current checkpoint).
- [x] Create three Railway environments, one per branch, each with its own Postgres, private bucket, backend service and variables (`DATABASE_URL`, `JWT_SECRET`, bucket variables, `RESEND_API_KEY`, `MAIL_FROM`). Each backend deploys from its branch. Check cost and the owner's agreement before creating the extra databases and buckets. Mobile has one environment file per target pointing at its backend.
- [x] Work on short-lived feature branches off `dev` and merge them by pull request. Backend phases 1 to 4 are one branch (`feat/backend-rebuild`) because they must land together; mobile foundation is another; each screen row after that is its own branch. Do not commit or push without the owner's request.

### Phase 1. Backend foundations

- [x] Add Prisma: `prisma` and `@prisma/client`, `backend/prisma/schema.prisma` with the whole model above (including enums), the first migration with the full-text index SQL, a global `PrismaService`, scripts for generate, migrate dev and migrate deploy, and `prisma generate` on install. Record any binary target the Railway build needs.
- [x] Add a test database helper that runs the migration on a separate local database and resets it between tests. Backend tests use this real Postgres, not mocked repositories.
- [x] Port the modules with no feature change straight to Prisma: `chat` (conversations, messages, tokens), `tags`, `bookmarks` (as saved posts), `reports`, `caps`, `reply-reactions` and the record-keeping side of `storage`. Port their existing tests to the real-database helper.
- [x] Rename `secrets` to `posts` and `Secret` to `Post` in the module, routes and DTOs as each module is rewritten.
- [x] Remove TypeORM when no module imports it: the `typeorm`, `@nestjs/typeorm` and `pg` dependencies, every `*.entity.ts`, every `TypeOrmModule` registration and `DB_SYNCHRONIZE`. Check imports first.
- [x] Update the deployment runbook and add the Prisma ADR (the Railway build and pre-deploy commands are set when the environments are created).
- [x] Add `backend/src/common/rules.ts` and `mobile/src/lib/rules.ts` with the shared constants and pure rules, unit tests for the rules, and the parity test that compares the two files.
- [x] Add the common-password list as a bundled file and its check, with a test that 9 characters fail and 10 pass.
- [x] Add a `MailService` with a console transport and a Resend transport (the owner chose Resend, sender `support@mail.tezerayo.com`, already set up in Resend). The API key is a backend-only Railway variable and never reaches the app or logs. Code limits: 6 digits, 10 minutes, a new code after 60 seconds, 5 wrong tries per code before a new one is needed, and at most 5 codes per email address per hour for sign-up and reset together. Tests cover each limit.
- [x] Do not port `PATCH /posts/:id` or `PATCH /replies/:replyId`. Do not port the streak module, its endpoints or the streak update on post creation.
- [x] Audit the `settings` module against the new Settings screens; do not port it if nothing needs it.
- [x] Introduce explicit response mappers for posts, replies, users and activity so no Prisma model reaches a response (lean plan, step 2).

### Phase 2. Identity and auth

- [x] Registration start, verify and resend with `PendingSignup`: hashed code, 10-minute life, 60-second resend wait, attempt limit; the account is created only on a correct code. Tests: wrong, expired and replaced codes are refused; a correct code creates the account once.
- [x] Password reset with `PendingReset`; a successful reset sets `passwordChangedAt` and the JWT strategy rejects older tokens. Tests as above, plus other sessions end.
- [x] Apply the password rule on register and change. Remove the email change path from credentials. Tests: no endpoint or field changes an email.
- [x] Avatar list: replace `avatarUrl` with `avatarId`, assign one at random at registration, accept only ids from the list. Retire the avatar upload kind.
- [x] Handle roll and confirm; registration assigns a unique generated handle; remove every typed-handle path. Tests: a roll returns a unique handle without saving it; a confirm changes the handle everywhere it shows.
- [x] Public author profile by handle, with the person's most used mood words.
- [x] `DELETE /users/me` requires the current password; it removes relations, activity markers and pending rows too.

### Phase 3. Posts, reactions and media

- [x] The `Post`, `PostImage`, `Reply` and `Reaction` services on Prisma: mood, intent, `deletedAt`, `helpful` and the like and dislike enum.
- [x] Post create: one mood word under the shared rule, optional intent, text required unless photos exist, photo keys with order and the 10-photo limit in the publish transaction. Tests for each rule, including photo-only and text-only posts.
- [x] Storage: the `post` kind, size binding on upload grants, re-encoding with metadata stripped, a feed-size version and a thumbnail, cleanup of unattached uploads, signed short-lived URLs. Tests: 10 allowed, 11 rejected, wrong type or size rejected, another person's key rejected, expiry.
- [x] Delete post: redact text, remove photos, drop replies' visibility, keep the 24-hour wait. Delete reply. Tests that only the owner can delete and that the wait stays.
- [x] Reactions: Like and Dislike endpoints and public counts for all three on every post response; remove the picker's other types.
- [x] Helpful marker: only the author of an advice post, one per reply.
- [x] Mood-word service and pages; hashtag pages stay. Feed and search return the new post shape.
- [x] Popular feed placeholder rule: posts from the last 48 hours ordered by replies times 3, plus saves times 2, plus Likes, ties newest first; Dislikes and Caps do not count. Record it in the business rules as the placeholder it is, to be replaced when the real rule is chosen.

### Phase 4. Safety and activity

- [x] `UserRelation` with mute and block. Apply it in feed, search, replies, activity, author profile and chat start; a block refuses messages both ways and hides the chat. Tests for each surface and that neither side is notified.
- [x] Activity read model: replies to your posts, Helpful marks on your replies and grouped Likes, newest first, with `activitySeenAt` and a count endpoint. Dislikes and Caps never appear. Tests for grouping, blocked people and deleted posts.
- [x] Socket events that update the bell count (reuse the shared authenticated socket).

### Phase 5. Mobile foundation

- [x] Add the dependencies the boards need: fonts (Fraunces and Figtree through `expo-font`), an image picker, and anything the gallery and drag-reorder need beyond the gesture and animation libraries already installed. Record each addition.
- [x] Build `ui/`: tokens from Foundations (light and dark, replacing `theme/themes.ts`), and the shared components in the Foundations list (buttons, inputs including the password field and code boxes, post card, reaction buttons, photo strip and gallery, avatar from the list, sheets, banners, toasts, skeletons, empty states, rows, switch, segmented choice, top bar, tab bar). Each is compared with Foundations in both themes.
- [x] Add a placeholder avatar set: 12 emoji, each on a soft colored circle, with stable ids (`a01` to `a12`) defined in `rules.ts` and drawn by the `Avatar` component. No image files. Replacing them later only changes that one definition.
- [x] Rebuild the navigation shell: Read, Explore, Messages, You, the raised Write button with the locked ring and cooldown time, and the stacks for Activity, Settings, Auth and Onboarding. Add session handling for the Notices (session ended, account deleted).
- [x] One API client, one socket lifecycle and one upload adapter in `api/`; typed against the response DTOs and `rules.ts`.
- [x] Move shared utilities into `lib/` and delete duplicates.

### Phase 6. Screens, row by row

Each item: build to the board in both themes, delete the old screen and hooks it replaces, update the board's status manifest globs, test, and ask before marking the board Shipped.

- [x] Auth: Welcome, SignIn, SignUp, VerifyEmail, ForgotPassword, Notices.
- [x] Onboarding.Profile.
- [x] Read: Feed with the bell and Recent and Popular, PostDetail, DeletePost, DeleteReply, ReportPost.
- [x] Write: Composer with typed mood, intent, photo strip, confirm sheet, cooldown, a per-account draft that survives restarts and failures, and a single 24-hour reminder.
- [x] Nav.WriteButton states.
- [x] Explore: grouped search, mood-word and hashtag pages.
- [x] Activity.List and the bell count.
- [x] Messages: List, NewChat, Thread, PhotoViewer with mute and block in the menu.
- [x] You: Profile (in-place avatar, handle roll, bio, posting status) and Saved. Profile.Author.
- [x] Safety: Block and mute sheets and the Blocked list.
- [x] Settings: Home, Password, DeleteAccount, Help, About. The Terms and Privacy Policy rows and the Sign up line open the legal web pages in the browser.
- [x] Legal pages: write the Terms and the Privacy Policy as Markdown in `backend/legal/`, serve them from the `legal` module, and test that both URLs load without signing in. The text must match what Echo actually does: email, password hash, posts, photos and messages are stored; hosting and the bucket are on Railway; email is sent with Resend; deleting an account removes the data. It is written by Claude, is not legal advice, and is not worked on further after this step.
- [x] Boards: the Settings.Legal board is retired with the owner's approval, because the Terms and Privacy pages are web pages. The rows and the Sign up line stay as drawn on Settings.Home and Auth.SignUp.

### Phase 7. Remove the old

- [x] Delete screens, hooks, stores and components replaced above: `MoodPickerModal`, `constants/moods.ts`, the reaction picker, the edit mode of `composer.ts`, `EditProfileScreen`, `ChangeEmailScreen`, `AccountScreen`, `SecurityScreen`, `NotificationsScreen`, `AppearanceScreen`, streak and stats hooks, and anything with no remaining importer. Check imports before each deletion.
- [x] Remove the 21-hour reminder and any push-only setting left in `localReminders.ts`.
- [x] Drop unused dependencies after an import check.

### Phase 8. Verify and release

- [x] Run every check below. Fix or record each failure honestly.
- [x] Run each board's parity check in light against the running app (`ui-boards/parity.md`). This plan covers the light theme only; the dark theme is checked in a later plan.
- [x] Deploy in order. After the owner's confirmation: merge into `dev`, wipe the Railway development database and bucket (already allowed; check the target is the development environment first), run `prisma migrate deploy`, deploy, and smoke-test with disposable accounts that are deleted afterward. Then a pull request `dev` to `staging` and the same checks there, then `staging` to `main` and the same checks in production. Each step waits for the previous one to pass.
- [x] Mark each board Shipped (status, strip, label and title together) once every reachable state matches in light on the staging build.
  - 28 boards are Shipped. The owner accepted the light checks against the local backend on the same commit, plus the signed-out screens checked on the staging build (a staging account needs a real emailed code). Messages.List followed after the owner approved redrawing its offline state with the search field (the app now also dims the new-chat button offline, as the board draws it). Messages.PhotoViewer followed once local photos worked: its viewing state matches, and swiping down now closes it as the board's hint says. All 30 boards are Shipped in light.
- [x] Close out the docs (see Docs to update). Deleting this plan and the design plan waits for the owner's yes.

## Current checkpoint

Phase 0 baseline, recorded on `main` at `10e5942` with 36 uncommitted entries (27 deleted legacy files, 3 modified, 6 untracked: `.claude/`, `AGENTS.md`, `CLAUDE.md`, `ui-boards/`, and the two new plans).

- Passing: `npm ci --dry-run` (lockfile consistent), backend build, mobile typecheck, 6 backend suites with 26 tests, `docs-check`.
- Broken before any work: root `npm run lint` failed because ESLint 9 needs a flat config; fixed with a root `eslint.config.mjs`.
- Coverage: the 26 tests are repository-mocked unit tests; there is no Postgres integration test yet and no mobile test.
- Machine: 18 GiB free on a 96%-full disk, which already stopped an Android native build once.
- GitHub: `origin` is `yosephfy/echo-app` (public, admin rights). Only `main` is a working branch; `main` is not protected. Stale remote branches are left alone.
- Railway: project `Echo-app` has one environment, named `production`, holding the dev stack (Postgres with a 5 GB volume, the backend deploying from `main`, and the bucket `echo-media-dev`). There is no staging or second environment yet.
- Screens with code today: rebuilds are needed for Auth.SignIn, Auth.SignUp, Onboarding.Profile, Read.Feed, Read.PostDetail, Write.Composer, Explore.Search, Messages.List, NewChat and Thread, You.Profile, You.Saved, Settings.Home, Password, DeleteAccount, Help and About. New screens with no code: Auth.Welcome, VerifyEmail, ForgotPassword, Notices, Nav.WriteButton, Read.DeletePost, DeleteReply, ReportPost sheet changes, Activity.List, Profile.Author, Safety.Block and Settings.Blocked. `check-status.sh --strict` already lists Activity.List, Auth.VerifyEmail and Auth.Welcome as having no file.
- Phase 5 to 7 built on `feat/mobile-foundation`: the whole app was rebuilt to the 30 boards and the old screens, hooks, stores, assets and unused dependencies were removed (`expo-doctor` passes 18 of 18, mobile typecheck clean). Screens were checked in the Expo web preview against the local backend in dark mode only (feed, detail, composer with a real publish, the locked Write ring, Explore, You). Light mode, native devices, photo upload to a real bucket and most states are not verified yet, so no board is marked Shipped.
- Backend phases 1 to 4 are merged into `dev` (PR 10): 56 integration tests pass against PostgreSQL.
- Branches: `dev`, `staging` and `main` exist and are protected (no deletion, no force-push, pull requests only). All new code is on `dev` only; `staging` and `main` still hold the old app, so Railway production (which deploys `main`) is untouched and still runs the old backend. Do not promote to `main` until its database is wiped, because the old database holds TypeORM tables that `prisma migrate deploy` will refuse.
- Railway: the owner created the `dev` and `staging` environments. Each now has its own Postgres, its own private bucket (dev and staging; production keeps the original `echo-media-dev` bucket), its own `JWT_SECRET`, `MAIL_FROM`, and the pre-deploy command `npm --workspace=backend run deploy:db`. The new backend is deployed in order dev, staging, then production (`main`); each database was emptied once by the deploy script and the wipe variable is back to `false`. Smoke checks on all three passed: `/` returns 200, `/legal/terms` returns 200, a wrong login returns 401 and a short password returns the password-rule error, so the Prisma schema is live. Still missing: `RESEND_API_KEY` in every environment, so no code email can be sent and sign-up cannot finish on any of them yet; a full sign-up, post and photo smoke test, and the mobile builds pointed at each environment.

- Light-mode parity on the iOS 27 simulator (Expo SDK 58), run with the Maestro flows in `mobile/.maestro/parity/` against the seeded local backend. Fixed along the way: the message box in a conversation sat behind the keyboard, and the seed wrote posts without hashtag rows, so Explore listed no hashtags. No board is Shipped yet.
  - Match the board: Auth.Welcome, Auth.ForgotPassword (email and code steps), Read.DeletePost, Read.DeleteReply, Safety.Block, Settings.Home, Settings.Blocked (empty), Activity.List, Messages.NewChat, Nav.WriteButton (open and locked ring).
  - Fixed to match the boards (the owner chose the boards every time): Fraunces now loads at text optical sizes (19 for people's words, 24 for titles) from `mobile/assets/fonts`, post detail text is 20, and hashtags take the size of the text around them; post cards (22pt reaction icons, 14pt counts, 18pt padding, shadow, bordered mood chip), Write.Composer, Explore.Search, Messages.List (search, + button, day-aware times), Messages.Thread (avatar header, day headings, bubble shape, photo icon, empty state at the top), Read.ReportPost (left title with Close, hint under the label), the menu sheet (no dividers), Profile.Author, You.Profile and You.Saved, Settings.Password, Settings.DeleteAccount (one screen with the password), Settings.Help and Settings.About text, Auth.SignIn and Auth.SignUp links. The parity flows pass on these screens.
  - Still different:
    - Two boards disagreed: Nav.WriteButton "Tapped while locked" kept the tab bar, while Write.Composer "Cooldown" shows "Read posts" and "Remind me". Write.Composer won; the owner approved redrawing Nav.WriteButton state 6 to match, and it is promoted on the App page (Approved). The app already matches it.
  - Sign-up and the code: locally, `npm run dev` now prints each code in the backend log (never in production and never when Resend is set), so the parity flows reach Auth.VerifyEmail (code, checking, verified) and Onboarding.Profile. Both were rebuilt to their boards: a "Email verified" step, and onboarding with the rolled handle, "Roll a new handle", the avatar sheet and "Skip for now". Auth.Notices (account deleted, session ended) matches; a session-ended notice now opens Sign in.
  - Also fixed: Read.ReportPost opens full screen so the keyboard no longer hides Send report, shows the reason you gave when you already reported, and the sent, password-changed and reset-done screens sit at the top with the board's check badge; Settings.Password shows the board's field errors.
  - The earlier sign-up failure was not an app bug: iOS offered its strong-password sheet, which Maestro cannot see. The flows now run with AutoFill Passwords off on the test simulator.
  - Offline (backend stopped, `offline-a.yaml` then `offline-b.yaml`): the app now counts itself offline when the server can't be reached and back online on the next answer (it checks every 10 seconds and refreshes the screen). Read.Feed, Read.PostDetail ("Reconnect to reply"), Activity.List, Profile.Author, Explore.Search ("Reconnect to search"), Messages.List, Messages.Thread ("Reconnect to send messages"), You.Profile, You.Saved, Write.Composer (draft kept, Publish and photos off) and Nav.WriteButton ("Checking when you can post…") match their offline boards. Fixed on the way: opening the app offline kept the session without a profile and the You tab crashed; the last profile is now kept on the device with the session.
    - Known gap: "saved on this device" means what the app loaded since it was opened. Lists are not kept across a restart; opened offline, a screen with nothing loaded shows its error state.
  - Not reached in light mode: the loading and server-error states of every screen (they last too short or need a failing server).

## Verification

- [x] `npm ci` from a clean checkout, backend build, mobile typecheck and lint pass.
- [x] Backend tests cover each rule in the design plan's Verification list: photos, handles, verification codes, deletes, email lock, password rule, mood rules, avatars, reset, mute and block, activity.
- [x] `prisma validate` passes and `prisma migrate deploy` builds the schema on an empty database with no drift (`prisma migrate diff` is empty). A Postgres integration run proves atomic posting with the cooldown under concurrent requests, published-only visibility and that mute and block hide content on every surface.
- [x] API and socket tests prove no secret field leaks, a blocked person cannot message, and unauthorized users cannot read chat media.
- [x] Each board is compared with the app in light; a board is Shipped only when every state matches in light. Record any state that cannot be reached on the available devices.
- [x] On an iOS and an Android device or emulator: sign up with a code, reset a password, post with 10 photos, delete a post, block and unblock, receive activity, and the lock ring counting down. If native builds are still blocked (the lean plan's open checkpoint), say so and list what was verified instead.
  - iOS 27 simulator against the local backend (the owner scoped this plan to iOS; Android is not run): sign up with a code, reset a password and sign in with it, publish, a reply arriving as activity with the bell count, delete a post (the wait is not reset), block and unblock from the profile and from Settings, and the lock ring with "Opens in 23h 59m" all work. Fixed on the way: a photo that failed to upload could not be removed (each photo now has the board's × button), and the person who blocked someone got "This profile isn't available" instead of the board's blocked profile with Unblock.
  - Posting 10 photos: the local backend kept photos in memory (`memory://` links the phone can't upload to). With the owner's yes, `npm run dev` now keeps them on disk and serves them from the backend (see [architecture](../reference/architecture.md)), tested in `local-storage.spec.ts`. On the simulator a post with 10 photos published and showed all 10, and a chat photo opened in the viewer.
- [x] The Terms and Privacy URLs load without signing in on each environment, and the app opens them.
- [x] `gh api` shows `dev`, `staging` and `main` protected against deletion and force-push, and each environment's backend deploys from its own branch.
- [ ] A code email reaches a real inbox from `support@mail.tezerayo.com` through Resend on `dev`.
- [x] No TypeORM, streak, Edited, preset mood or avatar upload text or code remains (`grep` for each in app and docs).
- [x] `sh .claude/skills/docs-workflow/scripts/docs-check.sh docs`, `check-status.sh`, `check-status.sh --routes`, the ui-boards doctor and `git diff --check` pass.

## Docs to update

- `reference/business-rules.md`: rewrite to the design plan's decided rules (single source). `reference/architecture.md`: the new modules, the Prisma schema, the shared rules files and the mobile folder layout. Add an API reference page if none covers the endpoints above.
- `decisions/`: ADRs for Prisma replacing TypeORM and the dropped database; the single typed mood word replacing preset moods; Like, Dislike and Cap; avatars from a provided list; shared rules kept in two files with a parity test; email codes for sign-up and reset with Resend; the three-branch, three-environment flow; mute and block semantics. Link, do not repeat, the rules.
- `runbooks/`: branches, protection and the promotion order, the three Railway environments, creating a database and applying Prisma migrations (replacing the TypeORM notes in the deployment runbook), mail provider setup, avatar set updates, device verification, and the Railway rollout order.
- In-app: `mobile/assets/docs/help.md` and `about.md`. The Terms and Privacy text lives in `backend/legal/` and is served as web pages.
- The design plan [text-first social experience](./text-first-social-experience.md): its decisions move into `reference/` and its reasons into `decisions/` at close-out; the plan is then deleted with the owner's yes. Its open points that this plan resolves are removed.
- `README.md` index entries for every new file. No `diagrams/` folder exists.

## Open questions

- None. The owner's decisions on photo moderation, email, avatars, legal pages, Popular and branches are written into the sections above.
