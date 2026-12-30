#!/bin/bash
# Heavy work (rendering, browser) on this machine: at most PLAETZE (2) at once, the others wait in turn (first come, first served).
#   tools/steam/schwer.sh python3 tools/steam/bauen.py ...
n=${PLAETZE:-2}; q=/tmp/grenzland-reihe; mkdir -p $q
me=$q/$(date +%s%N)-$$; : > "$me"; trap 'rm -f "$me"' EXIT
while :; do
  first=; for t in "$q"/*; do p=${t##*-}; if kill -0 "$p" 2>/dev/null; then first=$t; break; else rm -f "$t"; fi; done
  if [ "$first" = "$me" ]; then
    for i in $(seq 1 "$n"); do exec 9>"/tmp/grenzland-schwer-$i"; if flock -n 9; then rm -f "$me"; THREADS=${THREADS:-2} "$@"; exit $?; fi; exec 9>&-; done
  fi
  sleep 0.5
done
