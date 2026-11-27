#!/usr/bin/env bash
# Deploy this repo to CT 670 "web" on vega and (re)build the containers.
#   ./deploy.sh            copy tracked files, docker compose up -d --build
#   ./deploy.sh --dry-run  list files
set -euo pipefail
cd "$(dirname "$0")"
VEGA=${VEGA:-root@10.59.0.60}; KEY=${KEY:-$HOME/.ssh/id_ed25519_orion}; CT=${CT:-670}; DEST=/opt/web
FILES=$(git ls-files | grep -vE '^(deploy\.sh|README\.md|\.gitignore|\.env\.example)$')
if [[ "${1:-}" == "--dry-run" ]]; then echo "$FILES"; exit 0; fi
[[ -z "$(git status --porcelain)" ]] || echo "warning: uncommitted changes are deployed too" >&2
TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
tar czf "$TMP/web.tgz" $FILES
scp -q -i "$KEY" "$TMP/web.tgz" "$VEGA:/tmp/web-deploy.tgz"
ssh -i "$KEY" "$VEGA" "pct push $CT /tmp/web-deploy.tgz /tmp/web-deploy.tgz && rm /tmp/web-deploy.tgz && pct exec $CT -- sh -c '
  mkdir -p $DEST && cd $DEST && rm -rf site cms content && tar xzf /tmp/web-deploy.tgz && rm /tmp/web-deploy.tgz &&
  mkdir -p data/media data/export data/preview && chown -R 1001:1001 data/media data/export &&
  docker-compose config -q && docker-compose up -d --build 2>&1 | grep -vE \"^ *(=>|#)\" | tail -15'"
echo "deployed $(git rev-parse --short HEAD 2>/dev/null || echo '(no commit)') to CT $CT"
