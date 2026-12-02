---
name: ui-boards
description: "Boards-first workflow for any change to what a user sees in Echo. Use before adding or changing a screen, component, color, type, spacing, visible copy or icon, when asked to draft, approve, promote or ship a board, or when the user says a board is approved."
---

# UI changes: boards first, then code

Settings are in `ui-boards/config.json` at the repo root; board conventions are in the file its `runbook` names. Detail loads on demand from `references/` next to this file. Scripts are in `scripts/`.

## 0. Check the setup
- No `ui-boards/config.json`: the skill is not installed in this repo. Say so, name `references/bootstrap.md`, and stop.
- Run `sh <this folder>/scripts/doctor.sh` when anything below looks wrong. It lists missing settings and files.
- Read `backend` in the config, then `references/backends/<backend>.md`: it says how to read the index, read a board, draft, promote and flip a status. If its tool is missing or you cannot edit the boards, see `references/failures.md`.
- `artifactUrl` (or the backend's equivalent) empty: the boards do not exist yet. Follow `references/bootstrap.md`.

## Before any code
1. Is it a UI change? Anything a `userNoun` sees differently in any state counts. Logic, refactors and tests do not.
2. Read the boards' Index, then the screen's board by name (`Row.Screen`). Re-read every board file you will change, because someone may have edited them since.
3. If `behaviorSpec` is set, check it for the behavior. If not, skip this step.
4. Draft the change in the Sandbox: every affected state, the config's `themes` one above the other and its `states` left to right in that order, "n/a" where a state does not apply. Use only the shared stylesheet; add a new component to it and to Foundations first. Layout rules (scrolling screens, splits, labels) are in the runbook.
5. Show `approver` and stop. Write no code.

## After the approver says yes in chat
6. Promote in one update (`references/promoting.md`): the screen, its status strip and label, the removal of the draft, the index changes. Color the strip blue and badge it Approved. If `statusManifest` is set, run `scripts/status.sh set Row.Screen Approved <file globs>` in the same change.
7. Implement. Verify every state in every theme against the board, using `verification` from the config and the file named by `parityDoc`.
8. Flip the board, its status strip and its label to Shipped in one update (and `status.sh set Row.Screen Shipped`). Re-read both and confirm they match.

## Always
- Build only from Approved boards. With none, go back to step 4.
- A shared component or token change checks every board that uses it.
- No descriptions, notes or captions on the App page: Approved and Shipped boards hold the screen, its status strip, its label and the row title only. Notes stay on Sandbox drafts and come off when the draft is promoted.
- Never leave an Approved board that will not be built. If the change is abandoned, restore the previous board and say so.
- The closing summary names the boards changed and their final status.

## References
`promoting.md` (statuses, one-update promotion, conflicts) · `failures.md` (missing tool, no edit access, refusals) · `bootstrap.md` (create the boards for a new repo) · `verification.md` · `status-manifest.md` · `config.md` (every config key) · `codex.md` · `backends/`
