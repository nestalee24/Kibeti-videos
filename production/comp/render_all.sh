#!/bin/bash
# Render the full video in N parallel segments, then join and add the soundtrack.
# usage: render_all.sh <edit.json> <mix.wav> <out.mp4> [from] [to] [workers]
set -e
EDIT=$1; MIX=$2; OUT=$3; FROM=${4:-0}; TO=${5:-600}; N=${6:-3}
D=$(dirname "$OUT")/segs; mkdir -p "$D"; rm -f "$D"/seg_*.mp4 "$D"/list.txt
cd "$(dirname "$0")"
LEN=$(python3 -c "print(($TO-$FROM)/$N)")
for i in $(seq 0 $((N-1))); do
  A=$(python3 -c "print(round($FROM+$i*$LEN,4))"); B=$(python3 -c "print(round($FROM+($i+1)*$LEN,4))")
  # align to whole frames
  A=$(python3 -c "print(round(round($A*30)/30,4))"); B=$(python3 -c "print(round(round($B*30)/30,4))")
  node render.js "$EDIT" video "$D/seg_$i.mp4" $A $B > "$D/log_$i.txt" 2>&1 &
done
wait
for i in $(seq 0 $((N-1))); do echo "file '$D/seg_$i.mp4'" >> "$D/list.txt"; done
ffmpeg -v error -y -f concat -safe 0 -i "$D/list.txt" -c copy "$D/video.mp4"
ffmpeg -v error -y -i "$D/video.mp4" -ss $FROM -to $TO -i "$MIX" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart "$OUT"
echo "done $OUT"
