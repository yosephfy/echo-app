# Device testing on the iOS simulator

How to run Echo on the iOS simulator and drive it with Maestro, for checking screens against the boards ([parity method](../../ui-boards/parity.md)) and walking through features.

## Prepare the simulator (once)

1. Install Xcode and an iOS simulator runtime, and Maestro (`brew install maestro`).
2. Set the simulator to light: `xcrun simctl ui booted appearance light`.
3. In the simulator's Settings, turn off Passwords > AutoFill Passwords and Suggest Strong Passwords. Maestro cannot see the system password sheets, and they cover the sign-up and password fields.
4. For photo tests, add images to the library: `xcrun simctl addmedia booted <files>`.

## Run the app

1. Start the local backend: `npm run db:local:start`, then `npm run dev`. Seed demo accounts with `npm run dev:seed` (password `correct horse battery`).
2. `npm run mobile:ios -- --env local` builds the app, installs it and starts Metro. Use `--env dev` or `--env staging` to point at a deployed backend.
3. Sign-up and reset codes appear in the backend log (`SIGNUP code for <email> is <code>`). On a deployed backend the code goes to the inbox, so only an address you can read works there.
4. Photos upload to `backend/.local-storage` when no bucket is set.

## Maestro flows

Flows live in `mobile/.maestro/`; run one with `maestro test <file>`. Screenshots land in `~/.maestro/tests/<run>/`.

| Flow | Covers |
| --- | --- |
| `sign-in.yaml` | Signs in as `demo@example.com` |
| `parity/auth.yaml`, `parity/auth-signup.yaml` | Welcome, sign in, reset password, create account |
| `parity/verify-start.yaml`, `parity/verify-finish.yaml` | Sign up with a code and onboarding: run the first with `-e EMAIL=<address>`, read the code from the backend log, then the second with `-e CODE=<code>` |
| `parity/signed-in.yaml`, `parity/signed-in-extra.yaml`, `parity/states.yaml` | Signed-in screens and their states |
| `parity/notice-deleted.yaml`, `parity/notice-session-a.yaml`, `parity/notice-session-b.yaml` | Account deleted and session ended notices (suspend the account with `npm run admin:user:suspend` between the two session flows) |
| `parity/offline-a.yaml`, `parity/offline-b.yaml` | Offline states: run the first with the backend up, stop the backend, run the second |

## Things that trip flows

- The app is only offline after a request fails, so pull to refresh before checking an offline screen.
- iOS hides typed passwords and the keyboard in screenshots; tap a field by its label and press Return before tapping a button under the keyboard.
- A notification permission prompt appears after the first post; tap Allow or Don't Allow before continuing.
- Loading states last too short to capture, and server errors need a failing server; record them as not reached.
