#!/bin/sh
# docs-check.sh: read-only structural checker for a docs tree.
# Usage: docs-check.sh [docs-root]        (default: docs)
# Env (all optional):
#   DOCS_RULES_FILES  allowed rules file names at the root   (default "RULES.md CLAUDE.md AGENTS.md")
#   DOCS_EXTRA_TOP    extra allowed top-level entries         (default none)
#   DOCS_LINK_EXEMPT  path prefixes (relative to root) that need not be linked from README.md
#   DOCS_FOLDERS_OPTIONAL  optional folders allowed when present   (default "diagrams")
#   DOCS_CHECK_CONF   a settings file (default <docs-root>/../.docs-check.conf; same names, lower case)
# Exit 0 when clean, 1 on violations, 2 on usage errors.

ROOT=${1:-docs}

# A repo can keep its settings in .docs-check.conf next to the docs root (key=value lines:
# rules_files, extra_top, link_exempt, folders_optional). Environment variables win.
CONF=${DOCS_CHECK_CONF:-"${ROOT%/}/../.docs-check.conf"}
conf() { [ -f "$CONF" ] && sed -n "s/^$1=//p" "$CONF" | head -n 1; }
RULES=${DOCS_RULES_FILES:-$(conf rules_files)}; RULES=${RULES:-"RULES.md CLAUDE.md AGENTS.md"}
EXTRA=${DOCS_EXTRA_TOP:-$(conf extra_top)}
EXEMPT=${DOCS_LINK_EXEMPT:-$(conf link_exempt)}
FOLDERS="reference decisions runbooks plans"
if [ -n "${DOCS_FOLDERS_OPTIONAL+x}" ]; then OPTIONAL=$DOCS_FOLDERS_OPTIONAL
elif [ -f "$CONF" ] && grep -q '^folders_optional=' "$CONF"; then OPTIONAL=$(conf folders_optional)
else OPTIONAL=diagrams; fi

if [ ! -d "$ROOT" ]; then
  echo "docs-check: docs root '$ROOT' is not a directory" >&2
  exit 2
fi
ROOT=${ROOT%/}
# The optional folders that exist here are checked like the four.
for o in $OPTIONAL; do [ -d "$ROOT/$o" ] && FOLDERS="$FOLDERS $o"; done

FAILS=0
fail() {
  echo "FAIL: $*"
  FAILS=$((FAILS + 1))
}

TMP=$(mktemp -d "${TMPDIR:-/tmp}/docs-check.XXXXXX") || exit 2
trap 'rm -rf "$TMP"' EXIT HUP INT TERM

# Print a markdown file without fenced code blocks or inline code spans.
strip() {
  awk '/^[ \t]*(```|~~~)/ { f = !f; next } !f { gsub(/`[^`]*`/, ""); print }' "$1"
}

# Print link targets of a markdown file, one per line.
link_targets() {
  strip "$1" | grep -o ']([^)]*)' | sed 's/^](//; s/)$//; s/^<//; s/>$//; s/[ 	].*$//'
}

# 1. Top-level entries
[ -f "$ROOT/README.md" ] || fail "$ROOT/README.md is missing"
ls -A "$ROOT" > "$TMP/top"
while IFS= read -r e; do
  ok=0
  case "$e" in README.md) ok=1 ;; esac
  for f in $FOLDERS; do [ "$e" = "$f" ] && [ -d "$ROOT/$e" ] && ok=1; done
  for f in $RULES $EXTRA; do [ "$e" = "$f" ] && ok=1; done
  case "$e" in .DS_Store) ok=1 ;; esac
  [ "$ok" = 1 ] || fail "$ROOT/$e: not allowed at the top level (allowed: README.md, a rules file [$RULES], $FOLDERS)"
done < "$TMP/top"
HAS_RULES=0
for f in $RULES; do [ -f "$ROOT/$f" ] && HAS_RULES=1; done
[ "$HAS_RULES" = 1 ] || echo "WARN: no rules file found at $ROOT (expected one of: $RULES)" >&2
for f in $FOLDERS; do
  [ -d "$ROOT/$f" ] || echo "WARN: folder $ROOT/$f does not exist" >&2
done

# 2. Every file in the four folders is linked from README.md
if [ -f "$ROOT/README.md" ]; then
  link_targets "$ROOT/README.md" | sed 's/#.*$//; s|^\./||' | sort -u > "$TMP/readme-links"
  for f in $FOLDERS; do
    [ -d "$ROOT/$f" ] || continue
    find "$ROOT/$f" -type f ! -name '.*' | sort | while IFS= read -r p; do
      rel=${p#"$ROOT"/}
      skip=0
      for x in $EXEMPT; do case "$rel" in "$x"*) skip=1 ;; esac; done
      [ "$skip" = 1 ] && continue
      grep -Fxq "$rel" "$TMP/readme-links" || echo "$rel"
    done
  done > "$TMP/orphans"
  while IFS= read -r rel; do
    fail "$ROOT/$rel: not linked from $ROOT/README.md"
  done < "$TMP/orphans"
fi

# 3. Relative markdown links resolve
find "$ROOT" -type f -name '*.md' | sort > "$TMP/mdfiles"
while IFS= read -r md; do
  dir=$(dirname "$md")
  link_targets "$md" | while IFS= read -r t; do
    case "$t" in ''|\#*|*://*|mailto:*|/*) continue ;; esac
    t=${t%%#*}
    [ -n "$t" ] || continue
    [ -e "$dir/$t" ] || echo "FAIL: $md: broken link '$t'"
  done
done < "$TMP/mdfiles" > "$TMP/links"
if [ -s "$TMP/links" ]; then
  cat "$TMP/links"
  FAILS=$((FAILS + $(wc -l < "$TMP/links")))
fi

# 4. ADRs
if [ -d "$ROOT/decisions" ]; then
  find "$ROOT/decisions" -type f -name '*.md' | sort > "$TMP/adrs"
  while IFS= read -r adr; do
    b=$(basename "$adr")
    if ! printf '%s\n' "$b" | grep -Eq '^[0-9]{4}-[a-z0-9]+(-[a-z0-9]+)*\.md$'; then
      fail "$adr: ADR filename must match NNNN-slug.md (lowercase, hyphens)"
    fi
    body=$(strip "$adr")
    printf '%s\n' "$body" | grep -Eq '^\**Status\**:' || fail "$adr: missing a 'Status:' line"
    for s in Context Decision Consequences; do
      printf '%s\n' "$body" | grep -Eq "^#{2,} +$s[[:space:]]*\$" || fail "$adr: missing '## $s' section"
    done
  done < "$TMP/adrs"
  sed 's|.*/||' "$TMP/adrs" | grep -E '^[0-9]{4}-' | cut -c1-4 | sort | uniq -d | while IFS= read -r n; do
    echo "FAIL: $ROOT/decisions: duplicate ADR number $n"
  done > "$TMP/dups"
  if [ -s "$TMP/dups" ]; then
    cat "$TMP/dups"
    FAILS=$((FAILS + $(wc -l < "$TMP/dups")))
  fi
fi

# 5. Plans
if [ -d "$ROOT/plans" ]; then
  find "$ROOT/plans" -type f -name '*.md' | sort | while IFS= read -r plan; do
    st=$(strip "$plan" | grep -Ei '^\**Status\**:' | head -n 1)
    if [ -z "$st" ]; then
      echo "FAIL: $plan: plan has no 'Status:' line"
    elif printf '%s\n' "$st" | grep -Eiq '^\**Status\**:[ *]*shipped'; then
      echo "FAIL: $plan: plan is Shipped; move its facts to reference/decisions and delete it"
    fi
  done > "$TMP/plans"
  if [ -s "$TMP/plans" ]; then
    cat "$TMP/plans"
    FAILS=$((FAILS + $(wc -l < "$TMP/plans")))
  fi
fi

# 7. diagrams/: every mermaid diagram has a caption (Purpose, Leaves out, Sources)
if [ -d "$ROOT/diagrams" ]; then
  find "$ROOT/diagrams" -type f -name '*.md' | sort | while IFS= read -r md; do
    n=$(grep -c '^```mermaid' "$md")
    [ "$n" -gt 0 ] || continue
    for label in 'Purpose' 'Leaves out' 'Sources'; do
      c=$(grep -c "^\*\*$label\.\*\*" "$md")
      [ "$c" -ge "$n" ] || echo "FAIL: $md: $n diagram(s) but only $c '**$label.**' caption line(s)"
    done
  done > "$TMP/diagrams"
  if [ -s "$TMP/diagrams" ]; then
    cat "$TMP/diagrams"
    FAILS=$((FAILS + $(wc -l < "$TMP/diagrams")))
  fi
fi

# 6. reference/: no dated or changelog-style headings
if [ -d "$ROOT/reference" ]; then
  MONTH='(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]* +[0-9]{0,2},? *[0-9]{4}'
  find "$ROOT/reference" -type f -name '*.md' | sort | while IFS= read -r ref; do
    strip "$ref" | grep -E '^#{1,6} ' | while IFS= read -r h; do
      if printf '%s\n' "$h" | grep -Eiq "[0-9]{4}-[0-9]{2}-[0-9]{2}|[0-9]{1,2}/[0-9]{1,2}/[0-9]{2,4}|$MONTH"; then
        echo "FAIL: $ref: dated heading '$h'"
      elif printf '%s\n' "$h" | grep -Eiq "^#{1,6} +(change ?log|history|release notes|what.?s new|revision|updated|last updated)"; then
        echo "FAIL: $ref: history/changelog heading '$h'"
      fi
    done
  done > "$TMP/refs"
  if [ -s "$TMP/refs" ]; then
    cat "$TMP/refs"
    FAILS=$((FAILS + $(wc -l < "$TMP/refs")))
  fi
fi

if [ "$FAILS" -gt 0 ]; then
  echo "docs-check: $FAILS violation(s) in $ROOT" >&2
  exit 1
fi
echo "docs-check: OK ($ROOT)"
