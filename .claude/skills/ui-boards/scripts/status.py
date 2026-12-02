"""Read and update the board status manifest (the file named by statusManifest in the config).

  status.sh list                          every board, its status and the files it covers
  status.sh get NAME                      print one board's status (exit 1 when unknown)
  status.sh set NAME STATUS [GLOB...] [--routes ROUTE...]
                                          add or update a board; GLOBs replace the files it covers,
                                          ROUTEs replace the route files it draws (check-status --routes)
  status.sh remove NAME                   delete a board

NAME is Row.Screen. STATUS is Draft, Approved or Shipped. Run it from the repo root, or set
CLAUDE_PROJECT_DIR. Update the manifest in the same change as the board's status.
"""
import datetime
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import uib  # noqa: E402

NAME_RE = re.compile(r"^[A-Za-z0-9]+(\.[A-Za-z0-9]+)+$")


def main(argv):
    if len(argv) < 2:
        sys.exit(__doc__)
    root = uib.project_root()
    cfg = uib.load_config(root)
    if not cfg:
        sys.exit("status: no ui-boards/config.json under %s" % root)
    path = uib.manifest_path(root, cfg)
    if not path:
        sys.exit("status: statusManifest is not set in ui-boards/config.json (the manifest is off)")
    data = uib.load_json(path) if os.path.exists(path) else {"version": 1, "boards": {}}
    if not isinstance(data, dict):
        sys.exit("status: %s is not valid JSON" % path)
    boards = data.setdefault("boards", {})
    op = argv[1]

    if op == "list":
        for name, board in sorted(boards.items()):
            print("%-40s %-9s %s" % (name, board.get("status", "?"), " ".join(board.get("files") or [])))
        return
    if op in ("get", "set", "remove") and len(argv) < 3:
        sys.exit(__doc__)
    if op == "get":
        board = boards.get(argv[2])
        if not board:
            sys.exit(1)
        print(board.get("status", ""))
        return
    if op == "remove":
        if boards.pop(argv[2], None) is None:
            sys.exit("status: no board named %s" % argv[2])
    elif op == "set":
        if len(argv) < 4:
            sys.exit(__doc__)
        name, status = argv[2], argv[3]
        if not NAME_RE.match(name):
            sys.exit("status: %r is not a Row.Screen name" % name)
        if status not in uib.STATUSES:
            sys.exit("status: status must be one of %s" % ", ".join(uib.STATUSES))
        board = boards.setdefault(name, {})
        board["status"] = status
        rest = argv[4:]
        routes = []
        if "--routes" in rest:
            at = rest.index("--routes")
            rest, routes = rest[:at], rest[at + 1:]
        if rest:
            board["files"] = rest
        if routes:
            board["routes"] = routes
        board.setdefault("files", [])
        board["updated"] = datetime.date.today().isoformat()
    else:
        sys.exit(__doc__)
    data["boards"] = dict(sorted(boards.items()))
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as handle:
        json.dump(data, handle, indent=2, ensure_ascii=False)
        handle.write("\n")
    print("ok: %s updated" % os.path.relpath(path, root))


main(sys.argv)
