#!/bin/bash
# Round 9 (doku/pixel-auftrag.md): all pictures of one try, as palette PNGs.
# usage: tools/runde9_bilder.sh <ordner> [all|szene|formen|spaet|start]
# Scene 167 and 168 (weit, mittel, nah; Stufe 0/2/4 at the game zoom), scene 169 (five forms
# and «alle»), the earth at the start and after 3 minutes (weit, mittel, nah, spiel).
D=$1; W=${2:-all}; cd "$(dirname "$0")/.." || exit 1; mkdir -p "$D"/spaet "$D"/szene "$D"/start "$D"/formen
if [[ $W == all || $W == szene ]]; then
  for n in 167 168; do STUFE=4 NAMES=weit,mittel,nah HIDE=1 WAIT=4000 timeout 600 node test/pixshot.js szene $n "$D"/szene "" 4,12,40 2>&1 | tail -1; done
  for st in 0 2 4; do
    STUFE=$st NAMES=stufe${st}_spiel HIDE=1 WAIT=4000 timeout 600 node test/pixshot.js szene 168 "$D"/szene 22,13 40 2>&1 | tail -1
    STUFE=$st NAMES=stufe${st}_spiel HIDE=1 WAIT=4000 timeout 600 node test/pixshot.js szene 167 "$D"/szene 24,20 40 2>&1 | tail -1
  done
fi
if [[ $W == all || $W == formen ]]; then
  i=0; for xy in 10,12 24,12 38,13 52,13 66,12; do i=$((i+1)); NAMES=form$i HIDE=1 WAIT=3500 timeout 600 node test/pixshot.js szene 169 "$D"/formen $xy 40 2>&1 | tail -1; done
  NAMES=alle HIDE=1 WAIT=5000 timeout 600 node test/pixshot.js szene 169 "$D"/formen 37,14 7 2>&1 | tail -1
fi
if [[ $W == all || $W == spaet ]]; then PHASE=spaet NAMES=weit,mittel,nah,spiel WAIT=5000 timeout 1200 node test/pixshot.js erde "$D"/spaet 1.5,3,8,16 2>&1 | tail -1; fi
if [[ $W == all || $W == start ]]; then PHASE=start NAMES=weit,mittel,nah WAIT=5000 timeout 1200 node test/pixshot.js erde "$D"/start 1.5,3,8 2>&1 | tail -1; fi
python3 tools/png_palette.py "$D"
