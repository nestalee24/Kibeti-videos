. /home/user/bs/env.sh; cd /home/user/anomalyco/bloodshot; rm -f src/examples/flagship/film31.blood; cp /home/user/Kibeti-videos/production/film31/film31.blood src/examples/flagship/film31.blood
timeout 560 ./scripts/bloodshot build film31 2>&1 | tail -${1:-50}
