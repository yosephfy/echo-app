#!/bin/sh
# Wrapper: runs check-status.py (python3, isolated mode). See that file for usage.
exec python3 -B -I "$(dirname "$0")/check-status.py" "$@"
