#!/bin/bash
# The rendered pictures of the Steam version take hours, so they are kept in Git, packed, one file per part (steam-paket/*.tar).
#   tools/steam/paket.sh einpacken     app/spiel/paket -> steam-paket/
#   tools/steam/paket.sh auspacken     steam-paket/ -> app/spiel/paket (files that are there are overwritten)
set -e; cd "$(dirname "$0")/../.."; P=app/spiel/paket; Z=steam-paket
O="--sort=name --mtime=2026-01-01 --owner=0 --group=0 --numeric-owner"
case "$1" in
  einpacken) mkdir -p $Z
    tar $O -cf $Z/gebaeude.tar -C $P $(cd $P && ls *.webp) stand.json paket.js
    tar $O -cf $Z/einheiten.tar -C $P einheiten; tar $O -cf $Z/bahn.tar -C $P bahn; tar $O -cf $Z/boden.tar -C $P boden.js; ls -la $Z;;
  auspacken) mkdir -p $P; for f in $Z/*.tar; do tar -xf "$f" -C $P; done; ls $P | wc -l;;
  *) echo "paket.sh einpacken | auspacken"; exit 1;;
esac
