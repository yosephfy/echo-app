# Backend: `html`

The boards are static HTML files kept in the repo, so any agent (Claude, Codex) and any reviewer can read and edit them, and git is the version history. Set `"backend": "html"` and `"statusManifest": "ui-boards/status.json"` (the manifest is how this backend records status), then run the installer with `--update`.

Create the folders and starter files with `sh .claude/skills/ui-boards/scripts/init-html.sh` (it never overwrites). It writes `index.html`, `ui.css`, `boards.css` and `foundations.html`; `templates/html/board.html` in the skill is the starting point for each board.

## Layout

```
ui-boards/boards/
  index.html            the map of every board by row; links each board
  ui.css                tokens and component styles, shared by every board
  boards.css            board frame, status strip, status badge, state grid, Fold line
  foundations.html      each component once per theme
  sandbox/Row.Screen.html   Drafts
  app/Row.Screen.html       Approved and Shipped
```

Each board file shows every state in every theme (themes top to bottom, states left to right) using only `ui.css`. Open the files in a browser to look at them.

| Operation | How |
| --- | --- |
| Read the index / a board | Read `ui-boards/boards/index.html` and `app/Row.Screen.html`. |
| Draft | Create `sandbox/Row.Screen.html`; list it on the index under Sandbox. |
| Promote | In one commit: `git mv sandbox/Row.Screen.html app/Row.Screen.html`, update the index, and `sh .claude/skills/ui-boards/scripts/status.sh set Row.Screen Approved <globs>`. |
| Flip to Shipped | `status.sh set Row.Screen Shipped` and update the strip class, the badge and the index entry. |
| Conflict | Ordinary git merge. |
| Restore | `git checkout <commit> -- ui-boards/boards/app/Row.Screen.html`. |

Status of this backend: `init-html.sh`, `status.sh`, `check-status.sh` and the doctor check are tested. The board files themselves are written by the agent from `templates/html/board.html`; no viewer or board generator ships with the skill, and the templates have not been used on a real app yet.
