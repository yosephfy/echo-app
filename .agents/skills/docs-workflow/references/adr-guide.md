# ADR guide

## When an ADR is warranted
Write one when a choice:
- has real alternatives and someone could reasonably ask "why did we do it this way?",
- constrains future work (data shape, API contract, permission model, dependency, vendor, naming),
- reverses or narrows an earlier decision.

Do not write one for routine implementation, bug fixes, or choices obvious from the code. If the reason fits in a code comment, use a comment.

## Format
File: `<docs>/decisions/NNNN-slug.md`. `NNNN` is the next unused four-digit number (zero padded); `slug` is lowercase and hyphenated. Never reuse or renumber.

```
# NNNN. Title stating the decision

Status: Accepted

## Context
## Decision
## Consequences
```
Keep it short (roughly one screen). Template: `templates/adr.md`.

## Status values
`Proposed`, `Accepted`, `Superseded by [NNNN](./NNNN-slug.md)`, `Deprecated`.

## Never rewritten
After acceptance, do not edit Context, Decision, or Consequences. Allowed edits: the Status line, a Supersedes/Superseded link, typo and broken-link fixes.

## Supersession
To change a decision:
1. Add a new ADR. Add a line `Supersedes: [NNNN](./NNNN-old-slug.md)` below its Status.
2. In the old ADR change its Status to `Superseded by [MMMM](./MMMM-new-slug.md)`.
3. Update reference/ to the new behavior. Add the new ADR to the README index.

Both links must exist; an audit flags one-way links.

## Numbering
Look at existing files and take max + 1. In concurrent branches, collisions happen: renumber the later branch's file and fix its links before merging. `docs-check.sh` flags duplicate numbers.

## Existing ADR folders
If the repo already keeps ADRs elsewhere (`docs/adr`, `adr/`) or in another format (MADR, Nygard), keep its format and location. The rules above about immutability and supersession still apply.
