# 0005 Shared rules in two files with a parity test

Status: Accepted

## Context

The backend and the app must agree on a few limits (password length, mood word length, post and reply lengths, photo count, avatar ids, code length). The two sides are separate packages with separate builds, and a shared package would add build and tooling work for a handful of constants.

## Decision

Keep the constants in `backend/src/common/rules.ts` and repeat them in `mobile/src/lib/rules.ts`. A backend test (`rules.spec.ts`) imports both and fails if they differ. The server enforces every rule; the app uses its copy only to guide people before they send.

## Consequences

Changing a limit means editing two files in one commit, and the test catches a forgotten one. There is no shared package to build or publish.
