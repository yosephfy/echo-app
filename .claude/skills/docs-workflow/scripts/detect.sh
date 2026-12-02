#!/bin/sh
# detect.sh: print the repo's docs root, if it has one.
# Usage: detect.sh [repo-root]        (default: current directory)
# Looks for docs, doc, documentation, in that order, and prints the first folder that exists
# (relative to the repo root). Prints nothing and exits 1 when there is none. Read-only.
REPO=${1:-.}
for d in docs doc documentation; do
  if [ -d "$REPO/$d" ]; then printf '%s\n' "$d"; exit 0; fi
done
exit 1
