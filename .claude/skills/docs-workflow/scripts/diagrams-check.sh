#!/bin/sh
# diagrams-check.sh: advisory. Lists diagrams whose cited code changed while their page did not.
# Usage: diagrams-check.sh [docs-root] [--since REF] [--strict]
#   docs-root defaults to "docs". REF defaults to HEAD (staged, unstaged and untracked changes).
#   --strict exits 1 when any diagram is listed. Otherwise the exit status is 0.
# A diagram's code is every backticked token on its caption's "**Sources.**" or "**Verified.**" line that
# is a path in the repository outside the docs root. A folder covers everything under it.
# A changed file does not always change the picture: the person changing the code decides.

ROOT=docs
SINCE=HEAD
STRICT=0
while [ $# -gt 0 ]; do
  case "$1" in
    --since) shift; [ $# -gt 0 ] || { echo "diagrams-check: --since needs a ref" >&2; exit 2; }; SINCE=$1 ;;
    --strict) STRICT=1 ;;
    -h|--help) sed -n '2,8p' "$0"; exit 0 ;;
    -*) echo "diagrams-check: unknown option $1" >&2; exit 2 ;;
    *) ROOT=$1 ;;
  esac
  shift
done
ROOT=${ROOT%/}
[ -d "$ROOT/diagrams" ] || { echo "diagrams-check: no $ROOT/diagrams folder"; exit 0; }

TOP=$(git -C "$ROOT" rev-parse --show-toplevel 2>/dev/null) || { echo "diagrams-check: $ROOT is not in a git repository" >&2; exit 2; }
ROOT_ABS=$(CDPATH= cd -- "$ROOT" && pwd -P)
DOCS_REL=${ROOT_ABS#"$TOP"/}

TMP=$(mktemp -d "${TMPDIR:-/tmp}/diagrams-check.XXXXXX") || exit 2
trap 'rm -rf "$TMP"' EXIT HUP INT TERM

{
  git -C "$TOP" diff --name-only "$SINCE" 2>/dev/null
  git -C "$TOP" ls-files --others --exclude-standard 2>/dev/null
} | sort -u > "$TMP/changed"

# page <TAB> diagram number <TAB> heading <TAB> token, one line per backticked token on a Sources/Verified line
find "$ROOT/diagrams" -type f -name '*.md' | sort | while IFS= read -r md; do
  page=$DOCS_REL/${md#"$ROOT"/}   # repo-relative, whatever the working directory or symlinks
  awk -v page="$page" '
    /^#+ / { h = $0; sub(/^#+ +/, "", h); next }
    /^```mermaid/ { n++; next }
    /^\*\*(Sources|Verified)\.\*\*/ {
      line = $0
      while (match(line, /`[^` ]+`/)) {
        tok = substr(line, RSTART + 1, RLENGTH - 2)
        printf "%s\t%d\t%s\t%s\n", page, n, h, tok
        line = substr(line, RSTART + RLENGTH)
      }
    }' "$md"
done > "$TMP/tokens"

COUNT=0
cut -f1,2,3 "$TMP/tokens" | sort -u | while IFS='	' read -r page n heading; do
  # Skip a page that changed with the code.
  grep -Fxq "$page" "$TMP/changed" && continue
  hits=""
  while IFS='	' read -r p2 n2 h2 tok; do
    [ "$p2" = "$page" ] && [ "$n2" = "$n" ] || continue
    src=${tok%/}
    case "$src" in "$DOCS_REL"/*) continue ;; esac
    [ -e "$TOP/$src" ] || continue
    while IFS= read -r f; do
      case "$f" in "$src"|"$src"/*) hits="$hits $f" ;; esac
    done < "$TMP/changed"
  done < "$TMP/tokens"
  [ -n "$hits" ] && echo "$page, diagram $n \"$heading\": $(printf '%s\n' $hits | sort -u | head -4 | tr '\n' ' ')"
done > "$TMP/stale"

if [ -s "$TMP/stale" ]; then
  COUNT=$(wc -l < "$TMP/stale" | tr -d ' ')
  echo "diagrams-check: $COUNT diagram(s) draw a changed file and their page is unchanged. Update each, or leave it if the change does not alter what it shows."
  sed 's/^/- /' "$TMP/stale"
  [ "$STRICT" = 1 ] && exit 1
else
  echo "diagrams-check: no diagram draws a file that changed without its page."
fi
exit 0
