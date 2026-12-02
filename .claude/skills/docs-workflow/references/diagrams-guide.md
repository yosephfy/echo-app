# Diagrams (optional fifth folder)

`diagrams/` holds visual models of the current system: how it fits together, as pictures that can be reviewed in a diff. Use it when the system has enough moving parts that prose in `reference/` is hard to hold in the head (several services, a data model, lifecycles, multi-step flows). Skip it for a small repo. It is opt-in: create it with the owner's yes, or `scaffold.sh --with-diagrams`.

A diagram is part of the code it draws. It is updated in the same commit as that code, like `reference/`.

## What belongs here, and what does not
| It shows... | Goes in |
|---|---|
| how parts connect, in what order things happen, what states exist, how entities relate | diagrams/ |
| the rule itself, with numbers and wording | reference/ (the diagram links to it) |
| why the shape is what it is | decisions/ |
| steps a person runs | runbooks/ |
| a design not built yet | plans/ (never drawn here) |

Current behavior only: no history, no planned features, no old decisions. A fact that cannot be checked from the repository (a hosting-console setting, a vendor dashboard) is marked unconfirmed in the page, never drawn as fact.

## Format
- Text sources, so they diff: Mermaid in fenced ```` ```mermaid ```` blocks inside markdown pages. Use another format only if Mermaid cannot express the picture, and keep its source in the folder too.
- A handful of pages, each a question a reader asks: an `overview` (the whole system in a few minutes), `structure` (containers, boundaries, code layout), `rules` (business rules, lifecycles), `flows` (sequences of key requests and events), `data` (entities, which records are snapshots or ledgers), `operations` (build, deploy, environments, config). Drop pages the system does not need.
- One idea per diagram. When text gets small, split the diagram. Do not shrink it.
- Pick the diagram type for the question: flowchart for structure and decisions, sequenceDiagram for who-calls-whom over time, stateDiagram-v2 for lifecycles, erDiagram for data. Show direction of calls and dependencies, not a folder tree.
- Use the names in the code: route paths, folder paths, model names, enum values.

## Caption: the contract
Directly after each diagram, before the next heading, three lines:
```
**Purpose.** What question this answers.
**Leaves out.** What it intentionally omits, and where that is drawn instead.
**Sources.** `path/to/file.ts`, `path/to/folder`, and links to the docs it relies on.
```
`Sources.` is the update trigger. List the files and folders the diagram depicts, as backticked repo paths. When one of them changes, the diagram may be stale. Be precise: a folder covers everything under it, so name the folder only when the diagram really depicts the whole folder. A diagram built from a verification pass may also carry a `**Verified.**` line naming the files it checked; those count as sources too.

## Keeping diagrams current
- Plan: the plan's "Docs to update" lists the diagram pages it will touch.
- Execute: after the code change, run `scripts/diagrams-check.sh <docs-root>` (or the repo's own equivalent). It lists pages whose `Sources.` files changed while the page did not. It advises; a changed file does not always change the picture. For each listed diagram, either update it or decide it is still true.
- Close-out: say which diagrams were updated and which were checked and left alone.
- Typical changes that alter a diagram: a new or removed component, route family, table or relationship, lifecycle state, flow step, outside service, environment, or boundary between modules.

## Render before committing
A diagram that does not parse shows as an error box. Render every diagram and look at it.
- `npx -y @mermaid-js/mermaid-cli -i diagram.mmd -o diagram.png -p puppeteer.json -w 1400 -b white`, with `{"args":["--no-sandbox"]}` in `puppeteer.json`. Extract blocks to temporary files outside the repo.
- Known syntax traps: a semicolon in a sequence-diagram message ends the statement (use a comma); parentheses and quotes inside unquoted node labels need the label in double quotes; `<br/>` is the line break in labels; `direction` inside a subgraph is ignored when its nodes link outside it.
- Look at the picture, not just the exit code. Crossing lines through nodes, text under about 10 px, and edges that fan to six targets mean the diagram should be split or simplified. Do not commit the rendered images; the text source is the artifact.
