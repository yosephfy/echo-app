"""Shared helpers for the ui-boards scripts and hook (config, globs, status manifest).

Imported by the other scripts in this skill; it depends on nothing outside this folder.
"""
import json
import os
import re

STATUSES = ("Draft", "Approved", "Shipped")
BACKENDS = ("claude-artifact", "figma", "html")
CONFIG_PATH = os.path.join("ui-boards", "config.json")


def load_json(path):
    try:
        with open(path, encoding="utf-8") as handle:
            return json.load(handle)
    except (OSError, ValueError):
        return None


def project_root():
    return os.environ.get("CLAUDE_PROJECT_DIR") or os.getcwd()


def load_config(root):
    data = load_json(os.path.join(root, CONFIG_PATH))
    return data if isinstance(data, dict) else None


def glob_re(pattern):
    """Glob to regex: ** crosses folders, * and ? stay inside one path segment."""
    out, i = "", 0
    while i < len(pattern):
        if pattern.startswith("**/", i):
            out += "(?:.*/)?"
            i += 3
        elif pattern.startswith("**", i):
            out += ".*"
            i += 2
        elif pattern[i] == "*":
            out += "[^/]*"
            i += 1
        elif pattern[i] == "?":
            out += "[^/]"
            i += 1
        else:
            out += re.escape(pattern[i])
            i += 1
    return re.compile("^" + out + "$")


def matches(rel, patterns):
    return any(glob_re(p).match(rel) for p in patterns or [])


def manifest_path(root, cfg):
    rel = (cfg or {}).get("statusManifest") or ""
    return os.path.join(root, rel) if rel else ""


def load_manifest(root, cfg):
    path = manifest_path(root, cfg)
    data = load_json(path) if path else None
    return data if isinstance(data, dict) else None


def boards_for(manifest, rel):
    """Boards in the status manifest whose files globs match the repo-relative path."""
    found = []
    for name, board in sorted(((manifest or {}).get("boards") or {}).items()):
        if matches(rel, (board or {}).get("files") or []):
            found.append((name, (board or {}).get("status", "")))
    return found


DEFAULT_ROUTE_IGNORE = ["**/_layout.*", "**/+*", "**/*.test.*", "**/*.spec.*", "**/__tests__/**"]


def route_list(root, cfg):
    """Return (kind, entries) from routeSource: file paths (kind "files") or row names (kind "manual").

    Raises ValueError with a message when routeSource is unset or points at a missing folder.
    """
    source = (cfg or {}).get("routeSource") or {}
    kind = source.get("type")
    if kind == "manual":
        return kind, [str(r) for r in source.get("rows") or []]
    if kind == "files":
        base = os.path.join(root, source.get("dir") or "")
        if not os.path.isdir(base):
            raise ValueError("%s is not a folder" % base)
        ignore = source.get("ignore") or DEFAULT_ROUTE_IGNORE
        found = []
        for folder, dirs, files in os.walk(base):
            dirs.sort()
            for name in sorted(files):
                if not matches(os.path.relpath(os.path.join(folder, name), base), ignore):
                    found.append(os.path.relpath(os.path.join(folder, name), root))
        return kind, found
    raise ValueError('set routeSource in the config ({"type": "files"|"manual", ...})')
