---
name: docs-workflow
description: Plan-first workflow and docs structure for any repo. Use when planning a feature or change, before implementing anything non-trivial, when writing or updating documentation, writing ADRs or decision records, shipping or closing out a plan, running a docs audit (orphans, drift, stale plans), or starting documentation for a new repo.
---

# docs-workflow

Process: detect conventions, plan, get approval, execute, close out the docs. The repo supplies the rules; this skill supplies the process. Scripts live in `scripts/` next to this file (`detect.sh`, `scaffold.sh`, `docs-check.sh`, `diagrams-check.sh`): run them as `sh <dir-of-this-SKILL.md>/scripts/docs-check.sh <docs-root>`. If a repo uses a rules file name or extra top-level entries the checker rejects, set `DOCS_RULES_FILES`, `DOCS_EXTRA_TOP`, `DOCS_LINK_EXEMPT` (see `references/adapting-to-a-repo.md`) rather than changing the repo. Details load on demand from `references/`.

Docs layout (default): `docs/` holds `README.md`, a rules file, and four folders: `reference/` (current behavior only), `decisions/` (numbered ADRs), `runbooks/` (steps a person can follow), `plans/` (temporary work in flight). A fifth folder, `diagrams/` (Mermaid models of the current system, each naming the code it draws), is optional and opt-in; when a repo has it, it is updated in the same commit as that code. See `references/folder-rules.md` and `references/diagrams-guide.md`.

## 0. Detect, don't assume
Before anything else, find the repo's docs setup: `docs/`, `doc/`, `documentation/`, ADR folders (`docs/adr`, `docs/decisions`), a docs rules file (`docs/CLAUDE.md`, `AGENTS.md`, `CONTRIBUTING.md`), docs check scripts, CI docs jobs. Follow `references/adapting-to-a-repo.md`.
- Existing different convention that works: use it. Never impose this structure without asking.
- The repo's own rules file wins over this skill's defaults.
- No docs at all (`sh <dir-of-this-SKILL.md>/scripts/detect.sh` prints nothing): create them with `scripts/scaffold.sh [--dry-run] [--rules-file NAME] [docs-root]` (default root `docs/`), say so in one line, and carry on. It never overwrites. This is the only structure the skill creates unasked; a repo that has any docs folder keeps it.
- Monorepo: ask or infer whether docs are at root or per package. Use one docs root per run.
- Record the docs root and the repo's check/generate commands in the rules file under "Commands". If none exist, use `scripts/docs-check.sh <docs-root>`.

## 1. Triviality gate
A change is trivial only if ALL hold: touches no documented behavior; adds no decision worth recording; roughly under 30 changed lines; no schema, API, permission, or config change. Unsure means non-trivial.
State the path in one line, e.g. "Non-trivial: changes a permission rule, so a plan is needed."
Trivial changes skip the plan but must keep docs honest (fix anything now wrong; run the checker).

## 2. Pre-implementation brief
Read the reference docs and ADRs relevant to the change. Output a short list of the constraints that apply.
- Request contradicts an Accepted ADR or the rules: say so and stop for a decision.
- Code and docs disagree: report the drift. Do not invent behavior.

## 3. Write the plan
Create `<docs>/plans/<slug>.md` from `templates/plan.md`: Status, Goal, Scope, Out of scope, Steps (checkboxes), Verification (commands or checks), Docs to update, Open questions. Statuses: Draft, Approved, In progress, Blocked, Shipped. States and gates: `references/plan-lifecycle.md`. Which docs a change touches, diagrams included: `references/change-to-docs-map.md`. If the repo has `diagrams/`, list the diagram pages the change may alter under "Docs to update".

## 4. Approval gate (STOP)
After writing the plan, stop and wait for the user's explicit approval. Set `Status: Approved` only on that approval, and only an Approved plan may be executed. If the user waived planning for this task, note the waiver in the plan (or the final message) and continue.

## 5. Execute from the plan
Set Status to `In progress`. Work step by step, tick checkboxes as steps finish. If scope changes, update the plan first, then continue. Blocked: set `Blocked` and say why.

## 6. Close-out
1. Move shipped facts into `reference/` (current behavior only, no history).
2. If a real decision was made, add an ADR (`references/adr-guide.md`). Never rewrite an accepted ADR; supersede it and link both ways.
3. Update runbooks if steps changed.
   If the repo has `diagrams/`: run `scripts/diagrams-check.sh <docs-root>` (or the repo's own command), then for each diagram it lists, update it or decide it is still true. Render every diagram you touched. Say in the final message which diagrams were updated and which were checked and left alone.
4. STOP and ask before deleting the plan. On a yes, delete it (no archive; git keeps history).
5. Update the README index so every file is linked.
6. Run the repo's docs generator and checker if any, then `scripts/docs-check.sh <docs-root>`.
7. Docs and code land in the same commit. Do not commit unless the user asked.

## 7. Audit mode (on request)
Report-only procedure in `references/audit-mode.md`: orphans, stale or shipped plans, duplicated facts, broken links, edited ADRs, dated reference files, out-of-date generated files, diagrams that disagree with the code they cite. Fix nothing without approval.

## Hard rules
- Approval gates are stops: after the plan is written, and before deleting a plan or making any irreversible docs change.
- Diagrams (when the repo has them) describe the current system only, carry a Purpose / Leaves out / Sources caption, and change in the same commit as the code in their Sources.
- No history in docs. No fact stated in two places (link instead). Every file linked from the README. Business rules live in exactly one reference file.
- Never install hooks, CI jobs, or scripts into the repo without asking. Snippets are in `references/adapting-to-a-repo.md`.
- The scripts are POSIX sh and read-only except `scaffold.sh`, which never overwrites.
- The skill never deletes docs because the skill was uninstalled; the docs belong to the repo.

## References
- `references/folder-rules.md`: the four folders and what belongs where
- `references/plan-lifecycle.md`: states, gates, close-out checklist
- `references/adr-guide.md`: numbering, supersession, when an ADR is warranted
- `references/adapting-to-a-repo.md`: detection, adaptation, check wiring snippets
- `references/diagrams-guide.md`: the optional diagrams folder, caption contract, update triggers, rendering
- `references/change-to-docs-map.md`: change type to docs touched, diagrams included
- `references/audit-mode.md`: audit procedure
- `templates/`: plan, adr, runbook, diagram page, docs README, docs rules
