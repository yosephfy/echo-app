"""Create the files for the `html` backend under ui-boards/boards/. Never overwrites a file.

  init-html.sh [REPO]

Needs "backend": "html" and a statusManifest in ui-boards/config.json (the manifest is how this
backend records status). Prints each file it creates or keeps.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import uib  # noqa: E402

TEMPLATES = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "templates", "html")
FILES = ["index.html", "ui.css", "boards.css", "foundations.html"]


def main(argv):
    root = os.path.abspath(argv[1]) if len(argv) > 1 else uib.project_root()
    cfg = uib.load_config(root)
    if not cfg:
        sys.exit("init-html: no ui-boards/config.json under %s" % root)
    if cfg.get("backend") != "html":
        sys.exit('init-html: set "backend": "html" in ui-boards/config.json first')
    if not cfg.get("statusManifest"):
        sys.exit('init-html: set "statusManifest": "ui-boards/status.json" in the config first (the html backend records status there)')
    base = os.path.join(root, "ui-boards", "boards")
    for folder in ("sandbox", "app"):
        os.makedirs(os.path.join(base, folder), exist_ok=True)
    app = cfg.get("appName") or "App"
    for name in FILES:
        target = os.path.join(base, name)
        rel = os.path.relpath(target, root)
        if os.path.exists(target):
            print("kept     %s" % rel)
            continue
        with open(os.path.join(TEMPLATES, name), encoding="utf-8") as src:
            text = src.read().replace("{{APP_NAME}}", app)
        with open(target, "w", encoding="utf-8") as out:
            out.write(text)
        print("created  %s" % rel)
    manifest = uib.manifest_path(root, cfg)
    if not os.path.exists(manifest):
        os.makedirs(os.path.dirname(manifest), exist_ok=True)
        with open(manifest, "w", encoding="utf-8") as out:
            out.write('{\n  "version": 1,\n  "boards": {}\n}\n')
        print("created  %s" % os.path.relpath(manifest, root))
    print("next     copy %s to ui-boards/boards/sandbox/Row.Screen.html for the first draft"
          % os.path.relpath(os.path.join(TEMPLATES, "board.html"), root))


main(sys.argv)
