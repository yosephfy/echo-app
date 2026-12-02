# Adapting to a repo

## 1. Detect
Run read-only discovery from the repo root:
```
ls -d docs doc documentation adr docs/adr docs/decisions 2>/dev/null
ls docs/CLAUDE.md docs/AGENTS.md docs/RULES.md CONTRIBUTING.md AGENTS.md CLAUDE.md 2>/dev/null
ls Makefile justfile package.json pyproject.toml tox.ini noxfile.py Taskfile.yml 2>/dev/null
ls .github/workflows .gitlab-ci.yml .circleci 2>/dev/null
```
Then look inside: docs-related npm scripts / make targets / just recipes (`docs`, `docs:check`, `docs-check`, `lint:docs`), CI jobs mentioning docs, existing check scripts (`scripts/docs*`, `tools/docs*`), and any pre-commit config.

## 2. Decide
| Found | Action |
|---|---|
| Docs already match the four-folder layout (with or without `diagrams/`) | Use as is. Read the rules file. |
| A different working convention (flat docs/, MkDocs, ADR-only, wiki) | Follow it. Apply only the process (triviality gate, plan, approval, close-out). Ask before suggesting a restructure. |
| A rules file | Its rules override the skill's defaults. If it conflicts with a hard rule here, say so and follow the repo. |
| No docs | Create `docs/` with `scripts/scaffold.sh` (it never overwrites) and say so. |

## 3. Docs root
Default `docs`. Other roots (`doc`, `documentation`, `website/docs`) are passed to the scripts as the first argument. Record the root in the rules file's "Commands" note so later runs find it.

Monorepo: either one root-level docs tree for cross-cutting facts and per-package trees for package facts, or only one of those. Ask which. Each tree is checked separately (`docs-check.sh packages/api/docs`). A fact lives in exactly one tree; link across trees.

Custom layout knobs for `docs-check.sh` (environment variables, all optional):
- `DOCS_RULES_FILES`: space-separated allowed rules file names at the docs root (default `RULES.md CLAUDE.md AGENTS.md`).
- `DOCS_EXTRA_TOP`: extra allowed top-level entries (for example `assets`, `CHANGELOG.md`).
- `DOCS_FOLDERS_OPTIONAL`: optional folders that are allowed when present (default `diagrams`). They get the same README-link check, and `diagrams/` also gets the caption check.
- `DOCS_LINK_EXEMPT`: space-separated path prefixes (relative to the docs root) not required to be in the README (for example `reference/generated/`).
- `DOCS_CHECK_CONF`: a settings file. By default the checker reads `.docs-check.conf` next to the docs root (for a `docs/` root, at the repo root) with the same settings as `key=value` lines: `rules_files=`, `extra_top=`, `link_exempt=`, `folders_optional=`. Use it to keep a repo's custom layout in version control so CI and every machine check the same way. Environment variables win over the file.

## 4. Discover commands (no hardcoded tools)
Find the repo's own generate/check commands in package.json scripts, Makefile targets, pyproject tasks, justfile recipes, Taskfile, or CI config. Record them in the rules file:

```
## Commands
- Check: <command>
- Generate: <command, or "none">
- Fallback check: sh <skill-dir>/scripts/docs-check.sh <docs-root>
```
Ask before editing the rules file. If no commands exist, the fallback is the only check. If the skill is not installed on other machines or CI, suggest copying `docs-check.sh` into the repo (ask first).

## 5. Optional wiring snippets (offer; never install without asking)
Replace `scripts/docs-check.sh` with wherever the repo keeps its copy.

**package.json script**
```
"docs:check": "sh scripts/docs-check.sh docs"
```

**Makefile target**
```
docs-check:
	sh scripts/docs-check.sh docs
```

**pre-commit hook** (`.git/hooks/pre-commit`, or add to the repo's hook manager)
```
#!/bin/sh
sh scripts/docs-check.sh docs || exit 1
```

**GitHub Actions job**
```
name: docs
on: [push, pull_request]
jobs:
  docs-check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: sh scripts/docs-check.sh docs
```

## 6. Tell the user
End the detection step with one short summary: docs root, rules file, commands found, what will be followed, anything ambiguous.
