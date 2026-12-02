# Using ui-boards from Codex

`ui-boards` is a Claude Code skill: the Claude Artifact tool and the edit hook only exist there. For a repo that Codex also works in:

1. Set `backend` to `html` or `figma` in `ui-boards/config.json` (see `backends/`). The Artifact backend cannot work from Codex.
2. Install with `--codex`. That adds a marked block to `AGENTS.md` which tells the agent to read `.claude/skills/ui-boards/SKILL.md` as its workflow. The block does not depend on Codex loading skills by itself.
3. The reminder hook does not run in Codex. The `AGENTS.md` block and the closing-summary rule are the guard; with `statusManifest` on, `scripts/check-status.sh` in CI is the backstop.

Status: the `AGENTS.md` block and the checks are tested here; nothing has been run inside Codex itself.
