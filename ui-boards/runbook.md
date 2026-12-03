# Changing Echo's UI

Every change to what a user sees in Echo starts on the design boards and only then reaches code. Boards show what the app looks like, or is approved to look like, and nothing else. Where a board and the app differ after a change ships, the change is not done.

This file holds this repo's board conventions. The process (draft, approve, promote, build, verify, ship) is in the `ui-boards` skill and its `references/`. Settings are in `ui-boards/config.json`. Edit this file freely; the installer never overwrites it.

## Statuses

Only three exist, and each board's title carries its status.

| Status | Where | Meaning |
| --- | --- | --- |
| **Draft** | Sandbox | Exploration. Nobody builds from it. It may be incomplete. |
| **Approved** | App | the user signed off in chat. The code does not match yet, so code is owed. |
| **Shipped** | App | The board matches the app, checked in every theme the current plan covers (light for now; dark comes with a later plan). |

A session builds only from Approved boards. With none, it drafts one and stops for approval.

## Pages

| Page | Holds |
| --- | --- |
| Index | The rules above, the status legend, and the map of every board by row. Read it first. |
| Foundations | The shared stylesheet's components, one theme over the other. |
| App | Every Approved and Shipped screen, one row per route. |
| Sandbox | Drafts and scratch work. Dead ends stay here. |

## Boards

- **Rows are routes.** Every route has one row. A route with tabs, steps or sheets has one board for each. Things that are not routes (notifications, widgets, reference boards) share rows titled "Outside the app". The list of routes comes from `routeSource` in the config (`sh .claude/skills/ui-boards/scripts/routes.sh`).
- **Name** a board `Row.Screen`, for example `Settings.Home`. Open the file by name; do not pan the canvas to find it.
- **Layout.** One board per screen. The themes in the config run top to bottom, and the states from `states` in the config run left to right in that order. A state that does not apply is marked "n/a", never left blank. Add a state for any look that depends on scroll position.
- **Shared stylesheet.** Every board loads one shared stylesheet with the tokens and component styles. Boards never redraw a component. A new component goes into the stylesheet and onto Foundations first. Changing an existing component's look means checking every board that uses it.
- **Tokens** start from the app's own token file (TODO: name it here); the stylesheet and the app must not disagree.
- **Device.** One standard width (TODO: set it, for example 390 px for a phone). Height is the device height unless the screen scrolls.
- **Label.** Each board has a label to its left with the row's name, the screen title in large type, the status badge and the number of states. The label stays neutral, because the strip carries the color. Edit a label only in the same publish as its board.
- **Status strip.** So status reads from far away, every board has a solid strip of color the board's full height and 120 px wide, between its label and the board: blue for Approved (code owed), green for Shipped, grey for Draft. The strip carries no text. Change it with the label and the board in the same publish.
- **No prose on the App page.** An Approved or Shipped board carries only the screen, its label and the row title. No descriptions, notes, annotations or captions beside or inside it; the rules live in the runbook and the behavior in the spec. Notes belong on Sandbox drafts, and come off when a draft is promoted.
- **Positions.** A row's boards sit left to right as label, strip, then board, with a fixed gap. A board keeps its position through status changes. A new screen takes the next free slot at the right end of its row, or starts a new row for a new route.
- **Same screen, more states.** Boards of the same screen in more states are one board, up to 18 states wide. A longer one splits at a natural break into parts on the same row, each named for what it holds. Different tabs, steps or sheets of a route stay separate boards.

### Screens that scroll

Draw the screen full length. A red dashed Fold line at the device height marks the first screenful, with fixed bars drawn as they are at scroll zero. Add the line only when something sits below the fold. A board is at most 8000 px tall; a screen too long for two rows becomes two boards, `Row.Screen.Light` and `Row.Screen.Dark`, stacked at the same x and sharing one label.

## What counts as a UI change

Anything a user sees differently in any state: layout, color, type, spacing, visible copy, icons, and which states appear. Logic fixes with no visible effect, refactors and tests do not count. When unsure, ask.

## Flows

- **New screen:** check the behavior spec if the config names one, draft every state in the Sandbox using only shared components, show the user and stop, promote on approval, implement, verify, flip to Shipped.
- **Modifying a screen:** find every state the change touches (including ones the request did not mention), copy the existing grid into the Sandbox and change the copy, show the user and stop, promote over the existing board, implement, verify, flip to Shipped.
- **Shared component or token:** change the stylesheet and Foundations first, check every board that uses it, then the same approval, implementation and Shipped steps.

Promotion rules (one publish, retry on conflict, restore on abandon) are in the skill's `references/promoting.md`.

## Done

A UI task is not done until its closing summary names the boards it changed and their final status. A task that ends with Approved boards and no code says so plainly. The comparison method for the verification step is in the parity doc named in the config.
