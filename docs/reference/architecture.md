# Architecture

The mobile app calls one NestJS HTTP API and connects to its Socket.IO root namespace with a JWT. NestJS owns authorization and the rules in [business rules](./business-rules.md). PostgreSQL stores accounts, posts, replies, reactions, relations, reports and chat through Prisma; the schema is `backend/prisma/schema.prisma` and `prisma migrate` is the only way it changes. A private Railway S3-compatible bucket stores post and chat photos; the database stores object keys.

## Backend modules

`auth` (codes, sessions, reset), `users` (profile, handle roll, avatar, deletion), `posts`, `replies`, `engagement` (reactions, caps, saves), `explore` (search, mood-word and hashtag pages), `reports`, `relations` (mute and block), `activity`, `chat`, `storage` (upload grants, photo processing, cleanup), `mail`, `realtime` (sockets), `legal` and `prisma`. Services return explicit response shapes and never a database model.

## Photos

The app asks for an upload grant, uploads straight to the bucket, then asks the backend to complete it. The backend re-encodes the image with `sharp`, strips its metadata, stores a feed-size and a thumbnail version and deletes the original. Posts reference photos by key; responses carry short-lived signed URLs. Tests use an in-memory object store (`STORAGE_DRIVER=memory`). `npm run dev` without `S3_BUCKET` uses a disk store (`STORAGE_DRIVER=disk`): files go to `backend/.local-storage`, and the grant and photo links point at the backend's own `/storage/local/...` route, signed with `JWT_SECRET` and limited in time and size. The backend refuses to start with the disk store when `NODE_ENV` is `production`.

## Email

Sign-up and reset codes are sent through Resend from `MAIL_FROM` (`support@mail.tezerayo.com`) when `RESEND_API_KEY` is set. Without a key (development and tests) the code is kept in memory and nothing is sent.

## Environments

Three protected branches map to three Railway environments, promoted in order: `dev`, then `staging`, then `main`. See [deployment](../runbooks/deployment.md).

## Mobile

The app uses Expo and `expo-notifications` for the device reminder. The server sends no remote push notifications and calls no moderation provider.
