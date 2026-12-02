# The status manifest (optional)

The boards live outside the repo, so by default a session in the repo cannot see which screens are Approved or Shipped. The manifest closes that gap: a small JSON file the repo owns, kept in step with the boards.

Turn it on by setting `"statusManifest": "ui-boards/status.json"` in the config, then run the installer with `--update` (it creates the file). Format:

```json
{
  "version": 1,
  "boards": {
    "Settings.Home": {
      "status": "Shipped",
      "files": ["src/screens/settings/**"],
      "updated": "2026-12-01"
    }
  }
}
```

- `files` are globs of the repo files that draw the board. `**` crosses folders; `*` stays in one.
- Update it in the same change as the board: `sh scripts/status.sh set Settings.Home Approved "src/screens/settings/**"`. `list`, `get` and `remove` also exist.
- With the manifest on, the hook says whether the file being edited is covered by an Approved board (build to it), a Shipped board (a visible change needs a new draft and approval) or no board (draft one).
- `sh scripts/check-status.sh [--strict] [--no-approved]` validates the file and is safe to run in CI. `--strict` fails when a glob matches no file. `--no-approved` fails while any board still owes code, which makes a release gate.

- **Route coverage.** `sh scripts/check-status.sh --routes` fails when a route from `routeSource` has no board. With a `files` source, a board names the route files it draws (`status.sh set Settings.Home Shipped "src/screens/settings/**" --routes apps/app/settings.tsx`), and a route with no board yet goes in the manifest's top-level `"unboarded": ["path/to/route.tsx"]` list. With a `manual` source, every row must have a board named `Row.Something`. A route in `unboarded` that a board already covers, or a board route that matches nothing, is also an error. This checks that each route has a board; whether a route's tabs, steps and sheets each have one stays a rule for people.

The manifest records status only. The boards remain the source of truth for what a screen looks like.

To run the check on every pull request, copy `templates/ci-check-status.yml` from this skill to `.github/workflows/ui-boards-status.yml`. The installer does not add it: wiring CI is the repo's choice. (The template is a plain GitHub Actions file; it has not been run on GitHub from here.)
