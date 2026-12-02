# Creating the boards for a new repo

The installer puts the skill, the config and the runbook in the repo. The boards themselves (the design file the skill reads and edits) are created once, here. Do this with the user, in their session, because it publishes something.

## 1. Fill in the config

Edit `ui-boards/config.json`: `appName`, `userNoun`, `approver`, `uiPaths` (globs of the files that draw what users see), `routeSource`, `verification`, and `behaviorSpec` if the repo has a spec. Keys are explained in `config.md`. Then `sh .claude/skills/ui-boards/scripts/doctor.sh`.

## 2. Create the boards (backend `claude-artifact`, the default)

Do not hand-write the artifact's canvas JSON. Create the artifact from the Design artifact type (the Artifact tool's quickstart with `intent: "design"` lists it), then add the pages:

| Page | Holds |
| --- | --- |
| Index | The statuses, the legend, and the map of every board by row. |
| Foundations | The shared stylesheet's components, one theme over the other. |
| App | Approved and Shipped screens, one row per route. |
| Sandbox | Drafts and scratch work. |

Then:
1. Add a shared stylesheet (tokens for every theme, then the component styles) and a board-frame stylesheet (frame, status strip, status badge, state grid, Fold line). Boards load both and never redraw a component. Start the tokens from the app's own token file so the two cannot disagree.
2. Add a Foundations board that shows each component once per theme.
3. Add the first screen as a Draft in the Sandbox (the normal flow: draft, approve, promote).
4. Write the artifact's URL into `artifactUrl` in the config and into the runbook.
5. Run `scripts/routes.sh` to list the routes that need rows and note them on the Index.

Read an existing design artifact's `project/canvas.json` before editing it: board entries do not all share one shape, so edit only the entries you mean to change and publish through the Artifact tool, which refuses a stale write.

## 3. Other backends

`html`: run `scripts/init-html.sh` (see `backends/html.md`). `figma`: create the file and note its key in `figmaFileKey` (`backends/figma.md`).

## 4. Turn on the status manifest (optional)

Set `statusManifest` to `ui-boards/status.json` and re-run the installer with `--update`. The hook then tells a session which board covers the file it is editing. See `status-manifest.md`.
