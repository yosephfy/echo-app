# Documentation rules

These rules apply to everything under this folder.

## Folders

This folder contains only `README.md`, this file, and four folders. Each folder holds one kind of information and nothing else.

- `reference/`: current behavior only. No history, dates, changelogs, or line numbers. Update it in the same commit as the code it describes. Anything derivable from code may be generated; never edit generated files by hand.
- `decisions/`: short numbered records of why, named `NNNN-slug.md` with Status, Context, Decision, and Consequences. Never rewrite one. To change a decision, add a new record and mark the old one `Superseded by [NNNN](./NNNN-slug.md)`; the new record links back with `Supersedes`.
- `runbooks/`: how to set up, deploy, verify, and release. Steps a person can follow.
- `diagrams/` (optional): Mermaid diagrams of the current system. Each is followed by a caption with `**Purpose.**`, `**Leaves out.**`, and `**Sources.**` (the files it draws, in backticks). A change to a file named in Sources updates that diagram in the same commit; run `scripts/diagrams-check.sh` to find the likely ones. Delete this bullet if the repo has no diagrams folder.
- `plans/`: temporary work in flight, each with a `Status:` line (Draft, Approved, In progress, Blocked, Shipped). When a plan ships, move its facts into `reference/` and its reasons into `decisions/`, then delete the plan. There is no archive; git keeps history.

## Rules

- Do not record history in a document. Git has it.
- Do not repeat a fact in two places; link instead.
- Every file in the four folders is linked from `README.md`.
- Relative links resolve.
- Business rules live in exactly one reference file. If the running system disagrees with it, resolve the drift; do not invent behavior.
- A change that alters documented behavior updates the docs in the same commit.
- Non-trivial work starts with a plan in `plans/` that the owner approves before implementation.

## Commands

- Check: `sh <path-to>/docs-check.sh <docs-root>` (replace with the repo's own command if one exists)
- Generate: none
