# Architecture

The mobile app calls one NestJS HTTP API and connects to its Socket.IO root namespace with a JWT. NestJS owns authorization and the rules in [business rules](./business-rules.md). PostgreSQL stores accounts, posts, replies, reactions, relations, reports and chat through Prisma; the schema is `backend/prisma/schema.prisma` and `prisma migrate` is the only way it changes. A private Railway S3-compatible bucket stores post and chat photos; the database stores object keys.

## Backend modules

`auth` (codes, sessions, reset), `users` (profile, handle roll, avatar, deletion), `posts`, `replies`, `engagement` (reactions, caps, saves), `explore` (search, mood-word and hashtag pages), `reports`, `relations` (mute and block), `activity`, `chat`, `storage` (upload grants, photo processing, cleanup), `mail`, `realtime` (sockets), `legal` and `prisma`. Services return explicit response shapes and never a database model.

## Photos

The app asks for an upload grant, uploads straight to the bucket, then asks the backend to complete it. The backend re-encodes the image with `sharp`, strips its metadata, stores a feed-size and a thumbnail version and deletes the original. Posts reference photos by key; responses carry short-lived signed URLs. Tests use an in-memory object store (`STORAGE_DRIVER=memory`). `npm run dev` without `S3_BUCKET` uses a disk store (`STORAGE_DRIVER=disk`): files go to `backend/.local-storage`, and the grant and photo links point at the backend's own `/storage/local/...` route, signed with `JWT_SECRET` and limited in time and size. The backend refuses to start with the disk store when `NODE_ENV` is `production`.

## Email

Sign-up and reset codes are sent through Resend from `MAIL_FROM` (`support@mail.tezerayo.com`) when `RESEND_API_KEY` is set. Without a key (development and tests) nothing is sent and the code is kept in memory; `npm run dev` also prints it in the backend log (`MAIL_LOG_CODES`, never in production).

## Environments

Three protected branches map to three Railway environments, promoted in order: `dev`, then `staging`, then `main`. See [deployment](../runbooks/deployment.md).

## Mobile

The app is Expo (SDK 58, React Native 0.88). `mobile/src` has `api` (HTTP client, queries, socket, uploads), `app` (navigation and the tab bar), `features` (one folder per board row: auth, onboarding, read, write, explore, activity, messages, you, profile, safety, settings), `lib` (session, query client, rules, time, reminders) and `ui` (the design system from the boards' Foundations). Data comes through TanStack Query; the cache lives in memory only.

The app counts itself offline when a request can't reach the server, checks again every 10 seconds, and refreshes the screen once the server answers. While offline, screens show what was loaded since the app opened and disable actions that need the server. The last profile is kept on the device with the session, so the app opens offline.

`expo-notifications` schedules the device reminder. The server sends no remote push notifications and calls no moderation provider.
