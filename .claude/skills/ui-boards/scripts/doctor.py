"""Check a repo's ui-boards setup. Read-only.

  doctor.sh [REPO]

Prints ok / warn / error lines and exits 1 when there is at least one error. It reads the repo's
ui-boards/config.json, the files it points to, the hook registration, and the instruction blocks.
"""
import json
import os
import re
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import uib  # noqa: E402

REQUIRED = ["appName", "backend", "uiPaths", "runbook", "parityDoc", "verification", "approver", "userNoun",
            "themes", "states"]
HOOK_CMD = "skills/ui-boards/hooks/reminder.sh"
SKILL_DIR = os.path.join(".claude", "skills", "ui-boards")

results = {"ok": 0, "warn": 0, "error": 0}


def report(level, text):
    results[level] += 1
    print("%-8s %s" % (level, text))


def tracked_ignored(root, rel):
    try:
        out = subprocess.run(["git", "-C", root, "ls-files", "--others", "--ignored", "--exclude-standard", "--", rel],
                             capture_output=True, text=True)
        return out.returncode == 0 and bool(out.stdout.strip())
    except OSError:
        return False


def main(argv):
    root = os.path.abspath(argv[1]) if len(argv) > 1 else uib.project_root()
    cfg_path = os.path.join(root, uib.CONFIG_PATH)
    if not os.path.exists(cfg_path):
        report("error", "%s is missing (run the installer, or copy templates/config.json)" % uib.CONFIG_PATH)
        sys.exit(1)
    cfg = uib.load_json(cfg_path)
    if not isinstance(cfg, dict):
        report("error", "%s is not valid JSON" % uib.CONFIG_PATH)
        sys.exit(1)

    missing = [k for k in REQUIRED if k not in cfg]
    if missing:
        report("error", "config is missing keys: %s" % ", ".join(missing))
    else:
        report("ok", "config has every required key")
    backend = cfg.get("backend")
    if backend not in uib.BACKENDS:
        report("error", "backend %r is not one of %s" % (backend, ", ".join(uib.BACKENDS)))
    if not isinstance(cfg.get("uiPaths"), list) or not cfg.get("uiPaths"):
        report("error", "uiPaths must be a non-empty list of globs")
    if backend == "claude-artifact" and not cfg.get("artifactUrl"):
        report("warn", "artifactUrl is empty: create the boards artifact first (references/bootstrap.md)")
    if backend == "html":
        if not cfg.get("statusManifest"):
            report("error", "backend html needs statusManifest set (status is recorded there)")
        if os.path.isdir(os.path.join(root, "ui-boards", "boards")):
            report("ok", "ui-boards/boards exists")
        else:
            report("warn", "ui-boards/boards is missing (run scripts/init-html.sh)")
    if backend == "figma" and not cfg.get("figmaFileKey"):
        report("warn", "figmaFileKey is empty (references/backends/figma.md)")

    for key, level in (("runbook", "error"), ("parityDoc", "error"), ("behaviorSpec", "warn")):
        rel = cfg.get(key)
        if not rel:
            if key == "behaviorSpec":
                report("ok", "behaviorSpec is not set (the skill skips the behavior check)")
            continue
        if os.path.exists(os.path.join(root, rel)):
            report("ok", "%s: %s exists" % (key, rel))
        else:
            report(level, "%s: %s does not exist" % (key, rel))

    manifest_rel = cfg.get("statusManifest")
    if manifest_rel:
        if os.path.exists(os.path.join(root, manifest_rel)):
            report("ok", "statusManifest: %s exists" % manifest_rel)
        else:
            report("error", "statusManifest: %s does not exist" % manifest_rel)

    hook = os.path.join(root, SKILL_DIR, "hooks", "reminder.sh")
    if not os.path.exists(hook):
        report("error", "the skill is not installed at %s" % SKILL_DIR)
    elif not os.access(hook, os.X_OK):
        report("error", "%s is not executable (chmod +x)" % os.path.relpath(hook, root))
    else:
        report("ok", "hook script is executable")

    settings = uib.load_json(os.path.join(root, ".claude", "settings.json")) or {}
    commands = [h.get("command", "") for groups in (settings.get("hooks") or {}).values()
                for g in groups or [] for h in g.get("hooks") or []]
    if any(HOOK_CMD in c for c in commands):
        report("ok", "the hook is registered in .claude/settings.json")
    else:
        report("warn", "the hook is not registered in .claude/settings.json (re-run the installer)")
    if any("ui-boards-reminder.sh" in c for c in commands):
        report("warn", "the old hook .claude/hooks/ui-boards-reminder.sh is still registered")

    for name in ("CLAUDE.md",):
        path = os.path.join(root, name)
        text = open(path, encoding="utf-8").read() if os.path.exists(path) else ""
        if re.search(r"<!-- skills:ui-boards:start -->", text):
            report("ok", "%s has the ui-boards block" % name)
        else:
            report("warn", "%s has no ui-boards block (re-run the installer)" % name)
    agents = os.path.join(root, "AGENTS.md")
    if os.path.exists(agents) and "skills:ui-boards:start" in open(agents, encoding="utf-8").read():
        if backend == "claude-artifact":
            report("warn", "AGENTS.md has the block but backend is claude-artifact, which needs the Claude Artifact tool "
                           "(use html or figma for Codex; references/codex.md)")
        else:
            report("ok", "AGENTS.md has the ui-boards block")

    for rel in (".claude/settings.json", ".claude/skills/ui-boards", "ui-boards"):
        if tracked_ignored(root, rel):
            report("warn", "%s has files git ignores and does not track; a commit leaves them out unless force-added (git add -f %s)" % (rel, rel))

    print("%d ok, %d warnings, %d errors" % (results["ok"], results["warn"], results["error"]))
    sys.exit(1 if results["error"] else 0)


main(sys.argv)
