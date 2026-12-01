#!/bin/bash
# usage: rec_shot.sh <shotName>  — restores the shot's source snapshot, records, and saves the result snapshot.
set -e
S=/tmp/claude-0/-home-user-Kibeti-videos/81973497-ebac-5500-8a57-256732929e7d/scratchpad
cd "$(dirname "$0")"
read FROM SAVE < <(node -e "const s=require('./shots.js')['$1'];console.log((s.from||'fresh')+' '+(s.save||''))")
W=$S/prof/work_$1; rm -rf $W
if [ "$FROM" != "fresh" ]; then cp -a $S/snaps/$FROM $W; rm -f $W/Singleton*; fi
node recorder.js $W shots.js $1 $S/shots_rec/$1
if [ -n "$SAVE" ]; then rm -rf $S/snaps/$SAVE; cp -a $W $S/snaps/$SAVE; rm -f $S/snaps/$SAVE/Singleton*; fi
rm -rf $W
