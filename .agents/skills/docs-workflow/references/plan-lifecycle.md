# Plan lifecycle

A plan is a file `<docs>/plans/<slug>.md` made from `templates/plan.md`. Slug: short, lowercase, hyphenated, names the outcome.

## Statuses
Put the status on one line, `Status: <State>`, optionally followed by a short note after a period or dash.

| Status | Meaning | Allowed next |
|---|---|---|
| Draft | Being written or revised; not yet approved | Approved |
| Approved | User explicitly approved this version | In progress |
| In progress | Being executed | Blocked, Shipped |
| Blocked | Cannot continue; reason stated in the plan | In progress |
| Shipped | Code is merged/released; only close-out remains | (plan deleted) |

A Shipped plan must not remain in the tree after close-out; `docs-check.sh` flags it.

## Gates
1. **Approval gate.** After writing the plan, stop. Only the user's explicit approval moves Draft to Approved. Editing an Approved plan's Goal, Scope, or Steps materially returns it to Draft and needs re-approval. A waiver ("skip the plan") is recorded in the final message or plan and then work continues.
2. **Scope-change gate.** If work reveals a change in scope, update the plan first, then continue. If the change is material, re-ask for approval.
3. **Deletion gate.** Ask before deleting a plan.

## Executing
- Set `In progress`, tick `- [x]` as each step finishes, one step at a time.
- Run the Verification checks listed in the plan before declaring the work done. Report real output; if a check fails, say so.

## Close-out checklist
- [ ] Shipped facts are in reference/ (current behavior only)
- [ ] Reasons recorded as a new ADR if a real decision was made
- [ ] Superseded ADRs marked both ways
- [ ] Runbooks updated if procedures changed
- [ ] Diagrams checked (`diagrams-check.sh`): each listed diagram updated or consciously left, and rendered (only if the repo has `diagrams/`)
- [ ] Asked, then deleted the plan file
- [ ] README index updated (added entries, removed the plan entry)
- [ ] Repo docs generator/checker run, if any
- [ ] `scripts/docs-check.sh <docs-root>` passes
- [ ] Docs and code are in the same commit

## Plans that never ship
If the work is abandoned, ask the user, then delete the plan. If the reasoning for abandoning matters, record an ADR.
