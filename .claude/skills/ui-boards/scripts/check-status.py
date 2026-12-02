"""Validate the board status manifest. Read-only; made to run in CI.

  check-status.sh [--strict] [--no-approved] [--routes] [REPO]

  --strict       every board's files globs must match at least one file in the repo
  --no-approved  fail when any board is Approved (code is still owed), for a release gate
  --routes       every route from routeSource needs a board: a board lists its route files in
                 "routes", a route not drawn yet is listed in the top-level "unboarded" list.
                 With a manual routeSource, every row needs a board named Row.Something.

Exit 0 when clean, 1 when there are problems, 2 when the manifest is off or unreadable.
"""
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import uib  # noqa: E402

NAME_RE = re.compile(r"^[A-Za-z0-9]+(\.[A-Za-z0-9]+)+$")


def repo_files(root):
    skip = {".git", ".claude", "node_modules", ".expo", "dist", "build", ".next"}
    for base, dirs, files in os.walk(root):
        dirs[:] = [d for d in dirs if d not in skip]
        for name in files:
            yield os.path.relpath(os.path.join(base, name), root)


def route_problems(root, cfg, data):
    try:
        kind, entries = uib.route_list(root, cfg)
    except ValueError as err:
        return ["routes: %s" % err]
    boards = data["boards"]
    out = []
    if kind == "manual":
        rows = {name.split(".")[0] for name in boards}
        return ["route row %s has no board (no board named %s.Something)" % (r, r) for r in entries if r not in rows]
    unboarded = data.get("unboarded") or []
    claimed = []
    for name, board in sorted(boards.items()):
        patterns = (board.get("routes") or []) if isinstance(board, dict) else []
        if patterns and not any(uib.matches(e, patterns) for e in entries):
            out.append("%s: routes %s match no route file" % (name, ", ".join(patterns)))
        claimed += patterns
    for entry in entries:
        if not uib.matches(entry, claimed) and not uib.matches(entry, unboarded):
            out.append("route %s has no board (add it to a board's routes, or to unboarded)" % entry)
    for entry in entries:
        if uib.matches(entry, unboarded) and uib.matches(entry, claimed):
            out.append("route %s is in unboarded but a board covers it" % entry)
    return out


def main(argv):
    args = [a for a in argv[1:] if not a.startswith("--")]
    strict, no_approved, check_routes = "--strict" in argv, "--no-approved" in argv, "--routes" in argv
    root = os.path.abspath(args[0]) if args else uib.project_root()
    cfg = uib.load_config(root)
    if not cfg:
        sys.exit("check-status: no ui-boards/config.json under %s" % root)
    path = uib.manifest_path(root, cfg)
    if not path:
        print("check-status: statusManifest is not set; nothing to check")
        sys.exit(2)
    data = uib.load_json(path)
    if not isinstance(data, dict) or not isinstance(data.get("boards"), dict):
        print("error: %s is missing or has no boards object" % path)
        sys.exit(2)

    problems = []
    files = list(repo_files(root)) if strict else []
    for name, board in sorted(data["boards"].items()):
        if not NAME_RE.match(name):
            problems.append("%s: not a Row.Screen name" % name)
        board = board if isinstance(board, dict) else {}
        status = board.get("status")
        if status not in uib.STATUSES:
            problems.append("%s: status %r is not one of %s" % (name, status, ", ".join(uib.STATUSES)))
        if no_approved and status == "Approved":
            problems.append("%s: Approved, so code is still owed" % name)
        globs = board.get("files")
        if not isinstance(globs, list) or not all(isinstance(g, str) for g in globs):
            problems.append("%s: files must be a list of globs" % name)
        elif strict:
            for pattern in globs:
                if not any(uib.glob_re(pattern).match(f) for f in files):
                    problems.append("%s: no file matches %s" % (name, pattern))
    if check_routes:
        problems += route_problems(root, cfg, data)
    for line in problems:
        print("error: " + line)
    print("%d boards, %d problems" % (len(data["boards"]), len(problems)))
    sys.exit(1 if problems else 0)


main(sys.argv)
