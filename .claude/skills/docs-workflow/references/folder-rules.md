# The folders

The docs root (default `docs/`) contains only `README.md`, one rules file, and four folders: reference, decisions, runbooks, plans. A repo may add a fifth, `diagrams/`, described below. Each folder holds one kind of information and nothing else.

## reference/: how it works now
- Current behavior only. No history, dates, changelogs, "previously", or line numbers.
- Updated in the same commit as the code it describes.
- Business rules live in exactly one reference file (the normative spec). Every other doc links to it.
- Anything derivable from code (routes, data model, commands, modules, env vars) may be generated. Never hand-edit a generated file; change the code and regenerate. Mark generated files in the README index (", generated").
- Test: could a new engineer read this file and learn what the system does today? If it explains why, it belongs in decisions/. If it is a to-do, it belongs in plans/.

## diagrams/: how it fits together (optional)
- Mermaid models of the current system as text: structure, flows, lifecycles, data, deployment. See `diagrams-guide.md`.
- Current behavior only, like reference/. Business rules are linked, not restated.
- Each diagram has a Purpose / Leaves out / Sources caption. Sources names the code it draws; a change to that code updates the diagram in the same commit.
- Test: does it answer one question a reader has about how the parts connect, and would the code change break it?

## decisions/: why
- Numbered ADRs named `NNNN-slug.md` with Status, Context, Decision, Consequences. See `adr-guide.md`.
- Never rewritten after acceptance. Change by adding a new record with `Supersedes` / `Superseded by` links.

## runbooks/: how to do it
- Steps a person can follow: set up, deploy, verify, release, recover.
- Numbered steps, exact commands, expected output, what to do on failure.
- Do not restate rules; link to reference/.

## plans/: work in flight
- Temporary. One file per piece of work, each with a `Status:` line.
- When a plan ships: facts go to reference/, reasons go to decisions/, the plan is deleted. No archive; git keeps history.
- Proposed changes to rules are drafted here and folded into reference/ in the commit that ships the behavior, because reference/ describes only what exists.

## Rules for the whole tree
- No history in documents. Git has it.
- No fact stated in two places. Link instead.
- Every file in the kind folders (including `diagrams/` when present) is linked from `README.md`.
- Relative links resolve.
- Docs change in the same commit as the code they describe.

## Where does this fact go?
| It says... | Goes in |
|---|---|
| what the system does now | reference/ |
| why we chose X over Y | decisions/ |
| how parts connect, flow, change state, or relate | diagrams/ (when the repo has it) |
| how to perform a task | runbooks/ |
| what we intend to build and how we will check it | plans/ |
| what happened, when, who | git, not docs |
