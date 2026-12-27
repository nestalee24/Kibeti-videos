#!/bin/bash
# quick look: bash look.sh <frames,comma> [scale] [samples]   -> $T/a.jpg ; splits the frames over two processes
T=/tmp/claude-0/-home-user-Kibeti-videos/81973497-ebac-5500-8a57-256732929e7d/scratchpad/f32; export TEX=$T/tex; cd "$(dirname "$0")"; rm -rf $T/q; mkdir -p $T/q; IFS=, read -ra F <<< "$1"; A=(); B=(); for i in "${!F[@]}"; do ((i % 2)) && B+=(${F[i]}) || A+=(${F[i]}); done
j(){ local IFS=,; echo "$*"; }; timeout 170 $T/venv/bin/python render.py $T/q ${2:-34} ${3:-4} $(j "${A[@]}") > $T/qa.log 2>&1 & [ ${#B[@]} -gt 0 ] && timeout 170 $T/venv/bin/python render.py $T/q ${2:-34} ${3:-4} $(j "${B[@]}") > $T/qb.log 2>&1 & wait
grep -hE "Error|error|line " $T/qa.log $T/qb.log | grep -v CUEW | head -8; $T/venv/bin/python grade.py $T/a.jpg $(ls $T/q/0*.exr)
