# Backend: `claude-artifact` (default)

The boards are a Claude Artifact of the Design type, named by `artifactUrl`. This is the backend the skill was first built around. It needs the Artifact tool in the session, and edit access to the artifact for anything but reading.

| Operation | How |
| --- | --- |
| Read the index | Artifact tool, `action: "read"` on `artifactUrl`. Never fetch the page with a web tool. |
| Read a board | `read` with `path` (or `paths`) set to the board's file, named `Row.Screen`. Also re-read `project/canvas.json` and every file you will change before editing. |
| Draft | Publish a new file for the board on the Sandbox page, and its entry in `project/canvas.json` (page, x, y, w, h, title). |
| Promote | One publish (`files` map) carrying the screen file at its App-page path, its strip and label files, the removal of the draft (map it to `null`), the `project/canvas.json` changes, and any Index edit. Never split it across publishes. |
| Flip to Shipped | One publish changing the board's title, its strip color and its label together. Re-read both. |
| Conflict | A publish is refused when someone saved in between. Re-read what the refusal gives you, merge your change onto it, publish again. After the third refusal stop. Never force-overwrite. |
| Restore | Copy the earlier version of the file back with the `files` map's `{artifact, path, ver}` source (needs edit access), or redraw it. |

`project/canvas.json` entries do not all have the same shape (some boards have no `page`), so edit only the entries you mean to change.
