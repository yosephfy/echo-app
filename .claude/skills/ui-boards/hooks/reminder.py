"""PreToolUse hook for Edit|Write|MultiEdit: remind the session that UI changes start on the boards.

Reads the tool call as JSON on stdin and answers with JSON on stdout. It only adds context, never
blocks, and says nothing when the repo has no ui-boards/config.json, the file is not a UI file, or it
already reminded this session about the same thing. Settings come from ui-boards/config.json.
"""
import hashlib
import json
import os
import re
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "scripts"))
import uib  # noqa: E402


def already_told(root, session, key):
    """True when this session was already reminded about key; records it otherwise."""
    if not session:
        return False
    tag = hashlib.sha1(root.encode()).hexdigest()[:8] + "-" + re.sub(r"[^A-Za-z0-9_-]", "", session)[:40]
    marker = os.path.join(os.environ.get("TMPDIR") or "/tmp", "ui-boards-%s-%s" % (tag, hashlib.sha1(key.encode()).hexdigest()[:6]))
    if os.path.exists(marker):
        return True
    try:
        open(marker, "w").close()
    except OSError:
        pass
    return False


def main():
    try:
        data = json.load(sys.stdin)
    except ValueError:
        return
    path = (data.get("tool_input") or {}).get("file_path") or ""
    root = os.path.realpath(os.environ.get("CLAUDE_PROJECT_DIR") or data.get("cwd") or os.getcwd())
    cfg = uib.load_config(root)
    if not cfg or not path:
        return
    rel = os.path.relpath(os.path.realpath(path), root)
    if rel.startswith(".."):
        return
    if not uib.matches(rel, cfg.get("uiPaths")) or uib.matches(rel, cfg.get("uiIgnore")):
        return

    noun = cfg.get("userNoun") or "user"
    app = cfg.get("appName") or "this app"
    approver = cfg.get("approver") or "the user"
    runbook = cfg.get("runbook") or "ui-boards/runbook.md"
    manifest = uib.load_manifest(root, cfg)
    key = "general"
    if manifest is not None:
        boards = uib.boards_for(manifest, rel)
        names = ", ".join(name for name, _ in boards)
        approved = [n for n, s in boards if s == "Approved"]
        if approved:
            key = "approved:" + ",".join(approved)
            note = ("UI boards: %s covers this file and is Approved (code owed). Build to the board, verify it, "
                    "then flip the board to Shipped (see %s)." % (", ".join(approved), runbook))
        elif boards:
            key = "shipped:" + names
            note = ("UI boards: %s covers this file and is Shipped. A visible change needs a modified draft and %s's "
                    "approval first (see %s). Logic with no visible effect can go ahead." % (names, approver, runbook))
        else:
            key = "uncovered"
            note = ("UI boards: no board in %s covers this file. If the change is visible to a %s, draft a board and get "
                    "%s's approval before editing (see %s)." % (cfg.get("statusManifest"), noun, approver, runbook))
    else:
        note = ("UI boards: this file draws something a %s sees in %s. Before editing it, the change must be on the "
                "boards as an Approved board (see %s and the ui-boards skill). If you are only changing logic with no "
                "visible effect, carry on. Otherwise stop and draft the boards first." % (noun, app, runbook))
    if already_told(root, data.get("session_id") or "", key):
        return
    print(json.dumps({"hookSpecificOutput": {"hookEventName": "PreToolUse", "additionalContext": note}}))


try:
    main()
except Exception:  # a reminder must never break an edit
    pass
