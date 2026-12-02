#!/bin/sh
# Wrapper: runs routes.py (python3, isolated mode). See that file for usage.
exec python3 -B -I "$(dirname "$0")/routes.py" "$@"
