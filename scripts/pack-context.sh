#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
if [[ -f "$SCRIPT_DIR/package.json" ]]; then
  REPO_ROOT="$SCRIPT_DIR"
else
  REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
fi
cd "$REPO_ROOT"

OUT_DIR="$HOME/Downloads"
mkdir -p "$OUT_DIR"

INCLUDE_QA=false
ZIP_NAME="iplanted-planning-context.zip"

for arg in "$@"; do
  case "$arg" in
    --with-qa)
      INCLUDE_QA=true
      ZIP_NAME="iplanted-planning-with-qa.zip"
      ;;
    -h|--help)
      echo "Usage: $0 [--with-qa]"
      echo "Saves the context zip to $OUT_DIR"
      exit 0
      ;;
    *)
      echo "Unknown option: $arg" >&2
      exit 1
      ;;
  esac
done

OUT_FILE="$OUT_DIR/$ZIP_NAME"
rm -f "$OUT_FILE"

TARGETS=()
for f in \
  AGENTS.md \
  README.md \
  App.tsx \
  index.ts \
  app.json \
  eas.json \
  package.json \
  tsconfig.json \
  tsconfig.test.json; do
  [[ -e "$f" ]] && TARGETS+=("$f")
done

[[ -d "src" ]] && TARGETS+=("src")

if [[ "$INCLUDE_QA" == true ]]; then
  for d in tests docs maestro .github scripts; do
    [[ -d "$d" ]] && TARGETS+=("$d")
  done
fi

zip -r -q "$OUT_FILE" "${TARGETS[@]}" \
  -x "*/.DS_Store" \
  -x "*.DS_Store" \
  -x "*.png" \
  -x "*.jpg" \
  -x "*.jpeg" \
  -x "*.webp" \
  -x "*.gif" \
  -x "*.svg" \
  -x "node_modules/*" \
  -x ".test-build/*" \
  -x ".expo/*" \
  -x ".git/*"

echo "Created $OUT_FILE ($(du -h "$OUT_FILE" | cut -f1))"
