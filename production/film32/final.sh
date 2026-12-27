#!/bin/bash
# the full render, resumable: bash final.sh <workdir>.  Close-ups of the phone and coin at full size, the rest at 75 % and finished to 1080 x 1920.  render.py skips frames that exist.
T=$1; export TEX=$T/tex; cd "$(dirname "$0")"; mkdir -p $T/full
for k in 1 2 3 4 5; do
 $T/venv/bin/python render.py $T/full 100 6 540:570; $T/venv/bin/python render.py $T/full 75 6 0:680
 [ $(ls $T/full/0*.exr | wc -l) -ge 680 ] && { echo ALLDONE; exit; }
done
