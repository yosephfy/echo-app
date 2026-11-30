#!/bin/sh
# scaffold.sh: create the docs structure. Never overwrites existing files.
# Usage: scaffold.sh [--dry-run] [--with-diagrams] [--rules-file NAME] [docs-root]
#   docs-root defaults to "docs"; rules file name defaults to RULES.md.

DRY=0
DIAGRAMS=0
RULES_NAME=RULES.md
ROOT=

while [ $# -gt 0 ]; do
  case "$1" in
    --dry-run) DRY=1 ;;
    --with-diagrams) DIAGRAMS=1 ;;
    --rules-file)
      shift
      [ $# -gt 0 ] || { echo "scaffold: --rules-file needs a name" >&2; exit 2; }
      RULES_NAME=$1
      ;;
    -h|--help) sed -n '2,4p' "$0"; exit 0 ;;
    -*) echo "scaffold: unknown option $1" >&2; exit 2 ;;
    *) ROOT=$1 ;;
  esac
  shift
done
ROOT=${ROOT:-docs}
ROOT=${ROOT%/}

SELF_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
TPL="$SELF_DIR/../templates"
for t in docs-README.md docs-RULES.md diagram-page.md; do
  [ -f "$TPL/$t" ] || { echo "scaffold: template $t not found in $TPL" >&2; exit 2; }
done

if [ "$DRY" = 1 ]; then V="would create"; else V="created"; fi
CREATED=0
SKIPPED=0

make_dir() {
  if [ -d "$1" ]; then
    SKIPPED=$((SKIPPED + 1))
    echo "exists   $1/"
  else
    [ "$DRY" = 1 ] || mkdir -p "$1"
    CREATED=$((CREATED + 1))
    echo "$V $1/"
  fi
}

# make_file DEST TEMPLATE  (placeholder __RULES_FILE__ is substituted)
make_file() {
  if [ -e "$1" ]; then
    SKIPPED=$((SKIPPED + 1))
    echo "exists   $1 (left unchanged)"
  else
    if [ "$DRY" != 1 ]; then
      if [ -n "$2" ]; then
        sed "s|__RULES_FILE__|$RULES_NAME|g" "$TPL/$2" > "$1"
      else
        : > "$1"
      fi
    fi
    CREATED=$((CREATED + 1))
    echo "$V $1"
  fi
}

make_dir "$ROOT"
make_file "$ROOT/README.md" docs-README.md
make_file "$ROOT/$RULES_NAME" docs-RULES.md
for f in reference decisions runbooks plans; do
  make_dir "$ROOT/$f"
  # Git does not track empty folders; a placeholder keeps the structure.
  # Dry run on a not-yet-existing folder: the placeholder is reported too.
  make_file "$ROOT/$f/.gitkeep" ""
done

if [ "$DIAGRAMS" = 1 ]; then
  make_dir "$ROOT/diagrams"
  make_file "$ROOT/diagrams/overview.md" diagram-page.md
  echo "scaffold: link diagrams/overview.md from $ROOT/README.md and add the diagrams rules (references/diagrams-guide.md) to the rules file"
fi

echo "scaffold: $CREATED to create/created, $SKIPPED already present (docs root: $ROOT)"
[ "$DRY" = 1 ] && echo "scaffold: dry run, nothing was written"
exit 0
