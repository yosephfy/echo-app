# Which change touches which docs

Use when filling a plan's "Docs to update" section and at close-out. Adapt names to the repo's docs.

| Code change | reference/ | decisions/ | runbooks/ | diagrams/ (if the repo has it) |
|---|---|---|---|---|
| New or changed user-visible behavior | the behavior's reference file (business rules only in the one normative file) | ADR if a real choice was made | | the lifecycle or flow it changes |
| New, removed, or changed API endpoint, route, CLI command | API/routes reference (regenerate if generated) | ADR if contract design was a choice | | flows and structure that show it |
| Schema or data model change, migration | data model reference (regenerate if generated) | ADR for shape choices with alternatives | migration/rollback steps | the ER diagram, snapshot/ledger notes |
| Permission, auth, or access rule change | the rules/permissions reference | usually an ADR | | auth boundaries, access flow |
| Config, env var, or feature flag added/removed | environment/config reference | | setup/deploy runbook if steps change | configuration and operations |
| New dependency, vendor, or framework | architecture reference | ADR (why this one) | setup runbook | context and container diagrams |
| Architecture or module boundary change | architecture reference | ADR | | structure, layers, dependency diagrams |
| Build, test, release, or deploy process | | ADR if the process choice is non-obvious | the relevant runbook | build and deployment diagrams |
| Operational procedure (backup, rotate, recover) | | | the runbook | operations diagram if it adds a component |
| Bug fix restoring documented behavior | none (docs were right) | | | none |
| Bug fix where docs were wrong | fix the reference | | | fix any diagram that repeated the error |
| Refactor with no behavior change | none, unless file/module names are cited | | | run diagrams-check; a moved or renamed cited file needs its Sources updated |
| Feature removed | delete its reference content | ADR if the removal was a decision | remove steps that no longer apply | remove it from every diagram |
| Reverses an earlier decision | update to the new behavior | new ADR superseding the old one | | redraw what the decision changed |

For diagrams, run the diagrams check after the code change (`scripts/diagrams-check.sh`, or the repo's own) and update or consciously leave each diagram it lists.

Always: update the README index when files are added or removed; run the checker; keep the docs change in the same commit as the code.
