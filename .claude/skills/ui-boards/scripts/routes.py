"""List the routes that need a row on the boards, from routeSource in ui-boards/config.json.

  routes.sh [REPO]

routeSource is one of:
  {"type": "files", "dir": "app", "ignore": ["**/_layout.*", "**/+*"]}   one route per file under dir
  {"type": "manual", "rows": ["TabToday", "Settings"]}                    a hand-kept list

Prints one path or row name per line. With the status manifest on, `check-status.sh --routes` compares
this list with the boards and fails on a route that has none.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import uib  # noqa: E402


def main(argv):
    root = os.path.abspath(argv[1]) if len(argv) > 1 else uib.project_root()
    cfg = uib.load_config(root)
    if not cfg:
        sys.exit("routes: no ui-boards/config.json under %s" % root)
    try:
        _, entries = uib.route_list(root, cfg)
    except ValueError as err:
        sys.exit("routes: %s" % err)
    for entry in entries:
        print(entry)


main(sys.argv)
