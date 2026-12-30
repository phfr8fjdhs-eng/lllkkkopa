#!/bin/bash
# Heavy work (rendering, browser) one after the other on this machine: at most PLAETZE (2) at once, all others wait.
#   tools/steam/schwer.sh python3 tools/steam/bauen.py ...
n=${PLAETZE:-2}
while :; do for i in $(seq 1 "$n"); do exec 9>"/tmp/grenzland-schwer-$i"; if flock -n 9; then THREADS=${THREADS:-2} "$@"; exit $?; fi; exec 9>&-; done; sleep 1; done
