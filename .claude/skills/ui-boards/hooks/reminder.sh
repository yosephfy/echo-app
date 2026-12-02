#!/bin/sh
# PreToolUse hook (Edit|Write|MultiEdit) registered in .claude/settings.json by the installer.
# Adds a reminder when a session edits a UI file; never blocks. Config: ui-boards/config.json.
python3 -B -I "$(dirname "$0")/reminder.py" 2>/dev/null
exit 0
