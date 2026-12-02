# `ui-boards/config.json`

The repo owns this file; updates never overwrite it. Paths are relative to the repo root. `scripts/doctor.sh` validates it.

| Key | Meaning |
| --- | --- |
| `version` | Config format version (1). |
| `appName` | Name used in the skill's description, the hook and the instruction blocks. |
| `userNoun` | What the people using the app are called (user, member, customer). |
| `approver` | Who approves boards in chat ("the user", "the owner"). |
| `backend` | Where boards live: `claude-artifact` (default), `figma` or `html`. See `backends/`. |
| `artifactUrl` | The boards artifact, for `claude-artifact`. |
| `figmaFileKey` | The Figma file key, for `figma`. |
| `uiPaths` | Globs of the repo files that draw what users see. The hook fires on these. |
| `uiIgnore` | Globs excluded from `uiPaths` (tests, JSON). |
| `runbook` | This repo's board conventions. Default `ui-boards/runbook.md`; may point anywhere, for example into a docs folder. |
| `parityDoc` | How to compare the app with the boards. Default `ui-boards/parity.md`. |
| `behaviorSpec` | Optional path to a spec of product behavior. Empty means step 3 is skipped. Read-only for this skill. |
| `verification` | Free-text instruction for the verify step; wins over presets in `verification.md`. |
| `themes` | The themes every board shows, top to bottom (default light, dark). |
| `states` | The state order, left to right. |
| `routeSource` | `{"type":"files","dir":"app","ignore":[...]}` or `{"type":"manual","rows":[...]}`; read by `scripts/routes.sh`. |
| `statusManifest` | Path of the status manifest, or empty for off. |

The installer only creates files under `ui-boards/`. If `runbook`, `parityDoc` or `behaviorSpec` point elsewhere, those files are the repo's and are checked, never written.
