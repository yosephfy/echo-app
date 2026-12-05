# 0006 Local disk photo storage for development

Status: Accepted

## Context

The phone uploads photos straight to the bucket with a signed link and the server never receives the bytes. Without a bucket, local development used an in-memory store whose links the phone cannot reach, so posting photos and opening chat photos could not be tested on a simulator. Copying a bucket's keys onto a laptop was the alternative.

## Decision

`npm run dev` without `S3_BUCKET` uses a disk store (`STORAGE_DRIVER=disk`). Files live in `backend/.local-storage`, and the store hands out links to the backend's own `/storage/local/...` route, signed with `JWT_SECRET` and limited in time and size, so the app follows the same upload path as with a bucket. The backend refuses to start with the disk store in production, and the route answers 404 with any other store. Tests keep the in-memory store.

## Consequences

Photo features work locally with no keys on the laptop. The local route is extra code that only development uses; it is covered by its own tests.
