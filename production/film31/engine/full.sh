#!/bin/bash
# renders the film in shot-sized pieces; a finished piece is skipped, so it can be stopped and started again
. /home/user/bs/env.sh; cd /home/user/anomalyco/bloodshot; export F31=/tmp/claude-0/-home-user-Kibeti-videos/81973497-ebac-5500-8a57-256732929e7d/scratchpad/f31 BLOODSHOT_SPP=5
for r in 0:96 96:208 208:240 240:320 320:368 368:432 432:480 480:528 528:576 576:640 640:688 688:720 720:832 832:896 896:992 992:1040 1040:1072 1072:1136 1136:1232 1232:1344; do
  a=${r%:*}; b=${r#*:}; o=/tmp/claude-0/-home-user-Kibeti-videos/81973497-ebac-5500-8a57-256732929e7d/scratchpad/f31/seg/$(printf %04d $a).mp4; [ -s $o ] && continue
  rm -f /tmp/claude-0/-home-user-Kibeti-videos/81973497-ebac-5500-8a57-256732929e7d/scratchpad/f31/seg/tmp.mp4; ./target/film31 --size 1080x1920 --scale 2 --render /tmp/claude-0/-home-user-Kibeti-videos/81973497-ebac-5500-8a57-256732929e7d/scratchpad/f31/seg/tmp.mp4 --no-verify --no-audio --crf 8 --from f$a --to f$b >/tmp/claude-0/-home-user-Kibeti-videos/81973497-ebac-5500-8a57-256732929e7d/scratchpad/f31/seg/log 2>&1 && mv /tmp/claude-0/-home-user-Kibeti-videos/81973497-ebac-5500-8a57-256732929e7d/scratchpad/f31/seg/tmp.mp4 $o && echo "$(date +%T) $r ok" || echo "$(date +%T) $r FAILED"
done; echo ALLDONE
