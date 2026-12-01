#!/bin/bash
# Record shots in dependency order; continue past failures.
cd "$(dirname "$0")"
for s in "$@"; do
  echo "=== $s $(date +%T)"
  timeout 240 ./rec_shot.sh "$s" 2>&1 | tail -2
done
echo ALLDONE
