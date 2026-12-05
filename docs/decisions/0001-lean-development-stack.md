# 0001 Lean development stack

Status: Accepted

## Context

The development app has one backend, PostgreSQL, Redis, Firebase media, remote notification code, and an Expo development service on Railway. These overlap with capabilities already available in the app or Railway.

## Decision

Use PostgreSQL for cooldown and app state, a private Railway bucket for media, and local Expo builds and cooldown reminders. Publish immediately and store reports for a later dashboard. Remove Redis, Firebase, OpenAI moderation, Expo Push Service, EAS, and placeholder image requests after their replacements are verified.

## Consequences

The running stack can become backend, Postgres, and bucket. Chat and reply notifications require the app to be open. Old Firebase media is not migrated in this development phase. The report dashboard and human review workflow require later design. Cutover status was tracked in a plan that has since shipped and been deleted.
