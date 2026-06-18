#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/../.." && pwd)"
ASSET_DIR="$ROOT_DIR/tv-android/app/src/main/assets/web"

cd "$ROOT_DIR"
npm run build

mkdir -p "$ASSET_DIR"
find "$ASSET_DIR" -mindepth 1 -maxdepth 1 -exec rm -rf {} +
cp -R "$ROOT_DIR/dist/." "$ASSET_DIR/"

echo "Synced web bundle to $ASSET_DIR"

