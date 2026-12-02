#!/bin/sh
# Wrapper: runs init-html.py (python3, isolated mode). See that file for usage.
exec python3 -B -I "$(dirname "$0")/init-html.py" "$@"
