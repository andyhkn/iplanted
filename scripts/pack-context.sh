#!/usr/bin/env bash
# Pack the source tree into one text file, so a whole codebase review fits in
# one context window. Output goes to build/context-pack.txt and is never
# committed (build/ is ignored).
#
# Usage:
#   ./scripts/pack-context.sh            # source, tests, docs and config
#   ./scripts/pack-context.sh --no-docs  # skip docs/
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
out="$root/build/context-pack.txt"
include_docs=1

for arg in "$@"; do
  case "$arg" in
    --no-docs) include_docs=0 ;;
    -h|--help)
      sed -n '2,9p' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//'
      exit 0
      ;;
    *)
      echo "Unknown option: $arg" >&2
      exit 2
      ;;
  esac
done

paths=(
  src
  tests
  scripts
  assets/pins/src
  index.ts
  app.json
  package.json
  tsconfig.json
  tsconfig.test.json
  AGENTS.md
  README.md
)

if [ "$include_docs" -eq 1 ]; then
  paths+=(docs)
fi

mkdir -p "$root/build"
: > "$out"

{
  echo "# iPlanted context pack"
  echo "# Generated $(date -u '+%Y-%m-%dT%H:%M:%SZ') from $(git -C "$root" rev-parse --short HEAD 2>/dev/null || echo 'no git')"
  echo
} >> "$out"

for path in "${paths[@]}"; do
  full="$root/$path"
  if [ ! -e "$full" ]; then
    continue
  fi

  # Source files only: no binaries, no node_modules, no build output.
  while IFS= read -r -d '' file; do
    case "$file" in
      *.png|*.jpg|*.jpeg|*.gif|*.webp|*.ico|*.pdf|*.zip) continue ;;
    esac
    relative="${file#"$root"/}"
    echo "===== $relative =====" >> "$out"
    cat "$file" >> "$out"
    echo >> "$out"
  done < <(find "$full" -type f -print0 2>/dev/null || true)
done

lines=$(wc -l < "$out")
bytes=$(wc -c < "$out")
echo "Wrote $out ($lines lines, $bytes bytes)"
