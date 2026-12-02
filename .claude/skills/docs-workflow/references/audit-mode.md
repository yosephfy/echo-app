# Audit mode

Run only on request. Report findings; change nothing without approval. Start by identifying the docs root and rules file (see `adapting-to-a-repo.md`), and the repo's own docs check commands.

## Procedure
1. **Mechanical pass.** Run the repo's docs checker if any, then `sh scripts/docs-check.sh <docs-root>` (path relative to the skill directory). Record every FAIL line. This covers: stray top-level entries, orphans not linked from the README, broken relative links, ADR filename/section/status problems, duplicate ADR numbers, plans without Status, Shipped plans left behind, dated or changelog headings in reference/.
2. **Stale and shipped plans.** For each plan: read its Status and Steps. Compare against code and `git log -- <plan>`. Flag plans with all boxes ticked, a Shipped status, no commits for a long time, or describing behavior already in the code.
3. **Duplicated facts.** Look for the same rule, number, limit, or procedure stated in two files (grep distinctive phrases and numbers). The fix is to keep one and link.
4. **ADRs edited after acceptance.** `git log --follow -p -- <adr>`: flag edits beyond the Status line, links, or typos. Check supersession links exist in both directions and that Superseded ADRs point to an existing successor.
5. **History in reference/.** Beyond headings, grep for dates, "previously", "used to", "as of", "v1 → v2", "TODO", line-number citations.
6. **Drift.** Spot check reference claims against code: cited paths exist, commands and env vars named exist, routes/endpoints listed exist. Report disagreement as drift; do not decide which side is right.
7. **Generated files.** Run the repo's generator in a way that shows a diff (or generate to a temp path) and report if committed output differs.
8. **Diagrams (if the repo has `diagrams/`).** Run `scripts/diagrams-check.sh <docs-root> --since <ref>` against a ref from before the recent code changes, then spot check: cited Sources paths exist, a diagram's names (routes, models, folders, states) still exist, and nothing depicts a planned feature. Report a diagram that disagrees with the code as drift.
9. **Commands note.** Does the rules file's Commands note still match the repo's real scripts?

## Report format
Group by severity:
- **Broken** (checker failures, broken links, duplicate ADR numbers, shipped plans)
- **Drift** (docs and code disagree)
- **Cleanup** (duplicates, stale plans, history in reference)

For each: file, what is wrong, suggested fix. End with a short list of proposed actions and wait for approval before editing.
