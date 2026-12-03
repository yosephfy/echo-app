# Checking Echo against the boards

The boards are the design source for Echo. Every screen is a `Row.Screen` board; its status says whether it is Approved (code is owed) or Shipped. Where the app and a board differ, fix the app, unless the board is the mistake; then fix the board and say so.

## Method

1. Put the app in the state you are checking (seed data, a test account, a flag).
2. For each theme in the config, run the app (or the automated flow in the table) and take a screenshot of every state.
3. Compare each screenshot with the board's render at the same width and theme: layout, spacing, type size and weight, colors, icons, copy, and tap target size. Check the largest text size on text-heavy screens.
4. Record anything that differs. Fix the app, or fix the board and say so.

## Running the flows

Reset and seed the local database (`npm run db:reset:local -- --seed --yes`), start the backend (`npm run dev`) and the app (`npm run mobile:ios -- --env local`), set the simulator's appearance (`xcrun simctl ui booted appearance light`), then run a flow with `maestro test <file>`. Each flow names its screenshots `Row.Screen--state`; Maestro saves them under `~/.maestro/tests/<run>/`. Compare each one with the same state on the board.

## Parity table

Each row is a route's row on the boards; every board on it is compared. Add a row when a route gets its first board.

| Row | App screen | Flow or seed |
| --- | --- | --- |
| Auth | Welcome, Sign in, Reset password | `mobile/.maestro/parity/auth.yaml` |
| Auth | Create account, Verify email | `mobile/.maestro/parity/auth-signup.yaml` |
| Read, Activity, Profile, Safety, Explore, Messages, You, Settings, Write | Signed-in screens as `demo@example.com` | `mobile/.maestro/parity/signed-in.yaml` |
| Settings, Write, Nav | Settings home, filled composer, publish and the locked Write button | `mobile/.maestro/parity/signed-in-extra.yaml` |
