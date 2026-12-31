#!/bin/bash
# The rendered pictures of the Steam version take hours, so they are kept in Git, packed, one file per part and kind of building (steam-paket/*.tar): GitHub takes at most 100 MB per file, and only what changed is stored again.
#   tools/steam/paket.sh einpacken     app/spiel/paket -> steam-paket/
#   tools/steam/paket.sh auspacken     steam-paket/ -> app/spiel/paket (files that are there are overwritten)
set -e; cd "$(dirname "$0")/../.."; P=app/spiel/paket; Z=steam-paket
O="--sort=name --mtime=2026-01-01 --owner=0 --group=0 --numeric-owner"
case "$1" in
  einpacken) mkdir -p $Z
    rm -f $Z/gebaeude*.tar
    # towns are the largest part: one file per level
    for k in $(cd $P && ls *.webp | sed -E 's/^(city-[0-9]+|[a-zA-Z0-9]+).*/\1/' | sort -u); do
      tar $O -cf $Z/gebaeude-$k.tar -C $P $(cd $P && ls $k-*.webp); done
    tar $O -cf $Z/liste.tar -C $P stand.json paket.js
    tar $O -cf $Z/einheiten.tar -C $P einheiten; tar $O -cf $Z/bahn.tar -C $P bahn; tar $O -cf $Z/boden.tar -C $P boden.js; ls -la $Z;;
  auspacken) mkdir -p $P; for f in $Z/*.tar; do tar -xf "$f" -C $P; done; ls $P | wc -l;;
  *) echo "paket.sh einpacken | auspacken"; exit 1;;
esac
