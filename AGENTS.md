<!-- skills:ui-boards:start -->
**UI changes go to the design boards first, then to code.** Before editing anything a user sees in Echo, read `.claude/skills/ui-boards/SKILL.md` and follow it (it is plain Markdown; read it as your workflow even when your tool has no skill loader), together with [`ui-boards/runbook.md`](ui-boards/runbook.md) and `ui-boards/config.json`. Draft on the boards, wait for the user's approval, build only from Approved boards, and mark the boards Shipped when verified. Use the `html` or `figma` backend from the config; the Claude Artifact tool is not available to you.
<!-- skills:ui-boards:end -->

<!-- skills:docs-workflow:start -->
**Documentation follows the `docs-workflow` skill.** Docs live in [`docs/`](docs/README.md), one folder per kind of information, with the rules in its rules file. Non-trivial work starts with a plan in `docs/plans/` that is approved before any code, and docs change in the same commit as the code they describe. Check them with `sh .claude/skills/docs-workflow/scripts/docs-check.sh docs`.
<!-- skills:docs-workflow:end -->
