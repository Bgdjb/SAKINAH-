#!/usr/bin/env bash
# Deploy the built app to GitHub Pages (branch: gh-pages).
# Usage: bash scripts/deploy-pages.sh
set -euo pipefail
cd "$(dirname "$0")/.."

echo "▸ building with Pages base path…"
VITE_BASE=/SAKINAH-/ npm run build

echo "▸ staging dist/ as a commit on top of gh-pages…"
TIP=$(git ls-remote origin refs/heads/gh-pages | cut -f1)
export GIT_INDEX_FILE="$(mktemp)"
trap 'rm -f "$GIT_INDEX_FILE"' EXIT
git read-tree --empty
git --work-tree=dist add -A
TREE=$(git write-tree)
COMMIT=$(git commit-tree "$TREE" -p "$TIP" -m "deploy: sakinah app $(date -u +%Y-%m-%dT%H:%M:%SZ)")

echo "▸ pushing to gh-pages…"
git push origin "$COMMIT:refs/heads/gh-pages"

echo "▸ done — site: https://bgdjb.github.io/SAKINAH-/ (builds in ~1 min)"
