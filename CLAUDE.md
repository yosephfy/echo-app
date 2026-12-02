<!-- skills:ui-boards:start -->
**UI changes go to the design boards first, then to code.** Before editing anything a user sees in Echo, read [`ui-boards/runbook.md`](ui-boards/runbook.md) (the `ui-boards` skill walks through it): draft on the boards, wait for the user's approval in chat, build only from Approved boards, and mark the boards Shipped when the change is verified. The closing summary names the boards changed and their status.
<!-- skills:ui-boards:end -->

<!-- skills:docs-workflow:start -->
**Documentation follows the `docs-workflow` skill.** Docs live in [`docs/`](docs/README.md), one folder per kind of information, with the rules in its rules file. Non-trivial work starts with a plan in `docs/plans/` that is approved before any code, and docs change in the same commit as the code they describe. Check them with `sh .claude/skills/docs-workflow/scripts/docs-check.sh docs`.
<!-- skills:docs-workflow:end -->
