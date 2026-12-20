#!/usr/bin/env bash
# STANDING RULE (from the client): before any video work, fetch the latest
# Kibeti build from the live site and record against it.
#   bash production/tools/fetch_latest_app.sh
# Saves it as src/kibeti.html (the recorder's source) and prints whether it changed.
set -euo pipefail
cd "$(dirname "$0")/../.."
URL="https://mwalimubiashara.com/kibeti/"
tmp="$(mktemp)"
curl -fsSL --max-time 120 "$URL" -o "$tmp"
size=$(wc -c < "$tmp")
if [ "$size" -lt 100000 ]; then echo "Fetched only $size bytes: not replacing src/kibeti.html" >&2; exit 1; fi
if cmp -s "$tmp" src/kibeti.html; then echo "src/kibeti.html is already the latest ($size bytes)"; rm -f "$tmp"
else mv "$tmp" src/kibeti.html; echo "Updated src/kibeti.html from $URL ($size bytes). Re-check shots before recording."; fi
