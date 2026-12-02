# Statuses and promotion

Three statuses exist, and each board's title carries its status.

| Status | Lives | Meaning |
| --- | --- | --- |
| Draft | Sandbox | Exploration. Nobody builds from it. It may be incomplete. |
| Approved | App page | The approver signed off in chat. The code does not match yet, so code is owed. |
| Shipped | App page | The board matches the app, checked in every theme. |

## Promoting a draft

A promotion is one update, so the boards are never half changed.

- **Before:** the approver approved these boards in chat; every state exists in every theme with "n/a" marked; the draft uses only shared components; and you have just re-read the index and every file you will touch.
- **During:** one update carries the screen file, its status strip, its label, the removal of the draft, the index changes (including moved rows) and any Index page edit. A modified screen replaces its file at the same path. A new screen takes the next free slot at the right end of its row. A removed screen is deleted with its label, and the row closes up.
- **Strip the notes:** a draft's descriptions, annotations and captions do not go onto the App page. Only the screen, its strip, its label and the row title are promoted.
- **If refused** because someone saved in between: re-read the files the refusal names, redo the edit on the current content and retry. After a third refusal, stop and tell the approver.
- **After:** re-read the board, its strip and its label and confirm all three show the same status (strip blue for Approved, green for Shipped). Tell the approver which boards changed.

Approving a modification overwrites the Shipped board. If an approved change is abandoned, say so in chat and restore the previous board from version history, or redraw it. Never leave an Approved board that will not be built.

## The status manifest

When `statusManifest` is set in the config, record every promotion and ship in it in the same change: `sh scripts/status.sh set Row.Screen Approved <globs of the files that draw it>`. See `status-manifest.md`.
