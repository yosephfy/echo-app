# 0003 Text-first product decisions

Status: Accepted

## Context

The product moves to a calmer, text-first experience. Several earlier choices (preset moods, five reactions, uploaded avatars, editable posts, typed handles) are replaced. The rules themselves are in [business rules](../reference/business-rules.md).

## Decision

- One typed mood word per post replaces the preset mood list, so the app has no mood catalog.
- Like, Dislike and Cap replace the five reaction types, with public counts and no effect on visibility.
- Avatars come from a fixed list and handles are only generated and rolled, so identity needs no uploads or text validation.
- Posts and replies are never edited, only deleted, so a reply never answers text that has since changed. Deleting keeps the 24-hour wait.
- Sign-up and password reset use a 6-digit emailed code sent with Resend, and the sign-in email can never change.
- Mute and block are separate choices; neither tells the other person.
- Photos publish without moderation, an accepted risk while the app is in development.
- Terms and Privacy are web pages served by the backend, not in-app screens.

## Consequences

Fewer tables and screens, and simpler validation. A typo in a post can only be fixed by deleting it and waiting. Photo moderation, avatar artwork and the real Popular ranking remain to be decided later.
