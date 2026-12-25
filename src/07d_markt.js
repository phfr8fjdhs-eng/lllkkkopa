// Mode «Markt» of the version «Rohstoffe» on the screen (doku/markt.md): the market bar at the top
// (a price and an arrow per good), the curve of one good with a line on why it moves, the card of
// a country (its plants and what they do), the plants on the map once zoomed in, and the lines for
// the «?» panel. Reads the game (the mirror of the worker) and never changes it; the rules are in
// src/03f_markt.js. Only in the version «Rohstoffe» (tools/build.py, RES_PAGE).
(function (G) {
  'use strict';
  const $ = function (id) { return document.getElementById(id); };
  const ui = function () { return G.ui; };
  const GOODS = G.MK_GOODS, NG = GOODS.length;
  const FONT = '"Barlow Condensed", "Arial Narrow", "Roboto Condensed", sans-serif';
  let sel = 0;            // the country whose card is open
  let open = -1;          // the good whose curve is open
  let shownAt = -1;       // the count of the market last shown (mk.hi, mk.hn)
  let cardAt = -1;
  const fmt = function (v) { return G.fmt(v); };
  // a price in the bar, short: 850, 6.0K, 12K
  const short = function (v) { return v < 1000 ? String(v) : v < 1e4 ? (v / 1000).toFixed(1) + 'K' : Math.round(v / 1000) + 'K'; };
  const perSec = function (v) { return (v >= 0 ? '+' : '−') + fmt(Math.abs(v)) + '/s'; };

  // ---------- the signs, as SVG (bar, card) and on the canvas (map) ----------
  function icon(id, size) {
    return '<svg viewBox="0 0 24 24" width="' + size + '" height="' + size + '" aria-hidden="true">' + G.MK_ICON[id].map(function (l) {
      return '<path d="' + l[1] + '" fill="' + l[0] + '" stroke="rgba(10,16,24,.55)" stroke-width="1" stroke-linejoin="round" paint-order="stroke"/>';
    }).join('') + '</svg>';
  }
  const paths = new Map();
  function drawIcon(ctx, id, x, y, s, grey) {
    let ps = paths.get(id);
    if (!ps) { ps = G.MK_ICON[id].map(function (l) { return [l[0], new Path2D(l[1])]; }); paths.set(id, ps); }
    ctx.save(); ctx.translate(x - s / 2, y - s / 2); ctx.scale(s / 24, s / 24);
    ctx.lineWidth = 1.1; ctx.strokeStyle = 'rgba(10,16,24,0.55)'; ctx.lineJoin = 'round';
    for (const l of ps) { ctx.stroke(l[1]); ctx.fillStyle = grey ? '#8d959d' : l[0]; ctx.fill(l[1]); }
    ctx.restore();
  }
  const ARROW = { 1: '<i class="up">▲</i>', '-1': '<i class="dn">▼</i>', 0: '<i class="eq">–</i>' };

  // ---------- the market bar ----------
  function bar(g) {
    const el = $('mkBar');
    let s = '';
    for (let i = 0; i < NG; i++) {
      const d = GOODS[i], p = g.mk.price[i], dir = G.marktDir(g, i);
      s += '<button type="button" data-mk="' + i + '" aria-pressed="' + (open === i) + '" title="' + d.name + '">' + icon(d.id, 18) +
        '<b>' + short(p) + '</b>' + ARROW[dir] + '</button>';
    }
    s += '<button type="button" class="mkQ" data-mkq="1" aria-label="So geht der Markt"><b>?</b></button>';
    if (el.dataset.html !== s) { el.innerHTML = s; el.dataset.html = s; }
  }
  // The curve of one good: the last two minutes, the base price dashed, and why it moves.
  function curve(g) {
    const el = $('mkPop');
    if (open < 0) { el.hidden = true; return; }
    const d = GOODS[open], hs = G.marktHist(g, open), mk = g.mk, W = 280, H = 70;
    let lo = d.base, hi = d.base;
    for (const v of hs) { if (v < lo) lo = v; if (v > hi) hi = v; }
    const pad = Math.max(1, (hi - lo) * 0.12);
    lo -= pad; hi += pad;
    const y = function (v) { return (H - 4 - (v - lo) / (hi - lo) * (H - 8)).toFixed(1); };
    const n = G.MK.HIST, pts = hs.map(function (v, k) { return ((n - hs.length + k) / (n - 1) * W).toFixed(1) + ',' + y(v); }).join(' ');
    const dir = G.marktDir(g, open), col = dir > 0 ? '#63d391' : dir < 0 ? '#ff6b5e' : '#eaf1f7';
    const why = G.marktWhy(g, open), x = (mk.price[open] / d.base);
    let s = '<div class="mkTop">' + icon(d.id, 24) + '<b>' + d.name + '<small>' + fmt(mk.price[open]) + ' pro Einheit · ' + x.toFixed(1).replace('.', ',') + '× Grundpreis</small></b>' +
      '<button type="button" class="ldX" data-mkx="1" aria-label="Schliessen">×</button></div>' +
      '<svg class="mkCurve" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">' +
      '<line x1="0" x2="' + W + '" y1="' + y(d.base) + '" y2="' + y(d.base) + '" stroke="rgba(190,215,240,.35)" stroke-dasharray="4 4" vector-effect="non-scaling-stroke"/>' +
      (hs.length > 1 ? '<polyline points="' + pts + '" fill="none" stroke="' + col + '" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>' : '') + '</svg>' +
      '<div class="mkAxis"><span>vor 2 Min.</span><span>gestrichelt: Grundpreis ' + fmt(d.base) + '</span><span>jetzt</span></div>' +
      '<p class="mkWhy">' + ARROW[dir] + ui().esc(why) + '</p>' +
      '<p class="mkNum">Angebot ' + mk.sup[open] + '/s · Nachfrage ' + mk.dem[open] + '/s' +
      (d.make ? ' · hergestellt aus ' + d.make.map(function (e) { return e[1] + ' ' + GOODS[e[0]].name; }).join(' + ') : '') + '</p>';
    if (el.dataset.html !== s) { el.innerHTML = s; el.dataset.html = s; }
    el.hidden = false;
  }

  // ---------- the card of a country ----------
  function status(g, i) {
    const mk = g.mk, h = g.human, hd = mk.hold[i], cp = mk.cap[i], P = g.players;
    if (cp) {
      const pr = Math.floor(g.marktProg(i) * 100);
      return { cls: cp === h.id ? 'good' : 'warn', txt: pr + ' % · ' + (cp === h.id ? 'deine Übernahme' : 'Übernahme: ' + ui().esc(P[cp].name)), prog: pr, col: cp === h.id ? '#63d391' : P[cp].css || '#f4b740' };
    }
    if (mk.stall[i]) return { cls: 'bad', txt: (hd === h.id ? 'dein · ' : '') + 'steht still: zu wenig Gold', prog: -1 };
    if (!hd) return { cls: '', txt: 'frei · liefert an den Weltmarkt', prog: -1 };
    return { cls: hd === h.id ? 'good' : '', txt: (hd === h.id ? 'dein' : ui().esc(P[hd].name)) + ' · aktiv', prog: -1 };
  }
  function card(g) {
    const el = $('land');
    if (!sel) return;
    const k = g.map.countries[sel], h = g.human, ps = g.players, mk = g.mk, plants = g.map.plants;
    let s = '<div class="ldTop"><b>' + ui().esc(k.name) + '</b><button id="landX" class="ldX" type="button" aria-label="Schliessen">×</button></div>';
    const owners = [];
    let taken = 0;
    for (let i = 1; i < ps.length; i++) { const p = ps[i], n = p.alive && p.own ? p.own[sel] : 0; if (n > 0) { owners.push([n, p]); taken += n; } }
    owners.sort(function (a, b) { return b[0] - a[0] || a[1].id - b[1].id; });
    const pct = function (n) { const v = n / Math.max(1, k.tiles) * 100; return (v > 0 && v < 1 ? '<1' : Math.round(v)) + ' %'; };
    if (!owners.length) s += '<p class="ldFree">Noch frei</p>';
    else s += '<div class="ldOwn">' + owners.slice(0, 2).map(function (o) { return '<span><i style="background:' + o[1].css + '"></i>' + (o[1] === h ? 'Du' : ui().esc(o[1].name)) + ' ' + pct(o[0]) + '</span>'; }).join('') +
      (owners.length > 2 ? '<span class="free">+' + (owners.length - 2) + ' weitere</span>' : taken < k.tiles * 0.995 ? '<span class="free">frei ' + pct(k.tiles - taken) + '</span>' : '') + '</div>';
    s += '<div class="ldSec">Anlagen <small>gehören dir erst nach der Übernahme</small></div>';
    for (const i of k.mkPlants) {
      const p = plants[i], d = GOODS[p.g], st = status(g, i), v = g.marktValue(i);
      s += '<button class="ldRow" type="button" data-mkp="' + i + '">' + icon(d.id, 22) + '<b>' + (d.make ? 'Fabrik: ' + d.name : d.plant) + ' · ' + G.MK.SIZE[p.size] +
        '<small class="' + st.cls + '">' + st.txt + '</small>' +
        (st.prog >= 0 ? '<span class="mkProg"><i style="width:' + st.prog + '%;background:' + st.col + '"></i></span>' : '') + '</b>' +
        '<em' + (v > 0 && mk.hold[i] ? '' : ' class="pot"') + '>' + (v > 0 ? perSec(v) : '–') + '</em></button>';
    }
    // what a factory built here makes
    const w = GOODS[k.mkWare];
    let mine = 0, still = 0;
    for (const u of h.units) if (u.type === G.UT.FACTORY && u.built && g.map.ctile[u.tile] === sel) { mine++; if (u.mkStall) still++; }
    s += '<div class="ldSec">Fabriken hier <small>stellen ' + w.name + ' her</small></div><div class="ldRow">' + icon(w.id, 22) + '<b>' + w.name +
      '<small' + (still ? ' class="bad"' : mine ? ' class="good"' : '') + '>braucht ' + w.make.map(function (e) { return e[1] + ' ' + GOODS[e[0]].name; }).join(' + ') +
      (mine ? ' · deine: ' + mine + (still ? ', ' + still + ' stehen still' : '') : '') + '</small></b><em>' + fmt(g.mk.price[k.mkWare]) + '</em></div>';
    if (el.dataset.html !== s) { el.innerHTML = s; el.dataset.html = s; }
    el.hidden = false;
  }

  // ---------- the plants on the map ----------
  // Only once zoomed in (G.MK.ZOOM), or the plants of the country whose card is open; only what is
  // on the screen. A round badge for a raw material, a square one for a factory; the ring in the
  // colour of the holder; a bar above while it is taken over; grey while a factory stands still.
  function draw(ctx, g, z, ox, oy, v) {
    if (!g.mk || !g.map.plants) return;
    const plants = g.map.plants, mk = g.mk, near = z >= G.MK.ZOOM, cw = v.cw, ch = v.ch, h = g.human, P = g.players;
    if (!near && !sel) { v.resBox = null; return; }
    const list = near ? null : g.map.countries[sel].mkPlants;
    const n = near ? plants.length : list.length;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    const box = v.resBox = [], names = [];   // (25.12.2026) a name only where it lies on no other sign or name
    for (let k = 0; k < n; k++) {
      const i = near ? k : list[k], p = plants[i], pic = G.Anlagen ? G.Anlagen.markt(g, p, z) : 0, f = pic > 14 ? G.Anlagen.off(g, p, z) : null, x = (p.x + 0.5) * z + ox + (f ? f[0] : 0), y0 = (p.y + 0.5) * z + oy + (f ? f[1] : 0), y = pic > 14 ? y0 - pic - 8 : y0;   // above the picture of the plant (src/06w_anlagen.js)
      if (x < -40 || y < -40 || x > cw + 40 || y > ch + 40) continue;
      const d = GOODS[p.g], r = 8 + 2 * p.size + (p.c === sel ? 2 : 0), ly = pic > 14 ? y0 + pic + 8 : y + r + 9, hd = mk.hold[i], still = !!mk.stall[i], cp = mk.cap[i];
      ctx.beginPath();
      if (d.make) { if (ctx.roundRect) ctx.roundRect(x - r, y - r, 2 * r, 2 * r, 4); else ctx.rect(x - r, y - r, 2 * r, 2 * r); } else ctx.arc(x, y, r, 0, 6.2832);
      ctx.fillStyle = still || cp ? '#c9cdd1' : '#f6f1e4'; ctx.fill();
      ctx.lineWidth = hd ? 3 : 1.6;
      ctx.strokeStyle = hd && P[hd] ? (hd === h.id ? '#35c46a' : P[hd].css || '#888') : 'rgba(12,21,32,0.85)';
      ctx.stroke();
      drawIcon(ctx, d.id, x, y, r * 1.3, still || cp);
      if (cp) {                                              // the takeover: a bar above, in the colour of who takes it
        const w = Math.max(28, 2 * r + 8), bx = x - w / 2, by = y - r - 10, pr = g.marktProg(i);
        ctx.fillStyle = 'rgba(12,21,32,0.9)'; ctx.fillRect(bx - 1, by - 1, w + 2, 7);
        ctx.fillStyle = cp === h.id ? '#63d391' : (P[cp] && P[cp].css) || '#f4b740'; ctx.fillRect(bx, by, w * pr, 5);
      }
      if (still) {
        ctx.font = '700 11px ' + FONT; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(12,21,32,0.9)';
        ctx.strokeText('steht still', x, ly); ctx.fillStyle = '#ff9d94'; ctx.fillText('steht still', x, ly);
      } else if (z >= 4 || p.c === sel) {
        const label = d.make ? d.name : d.plant;
        ctx.font = '600 11.5px ' + FONT;
        names.push([hd === h.id ? 0 : 1, label, x, ly, ctx.measureText(label).width / 2 + 2]);
      }
      box.push([x - r, y - r - (cp ? 11 : 0), x + r, y + r]);
      if (pic > 14) box.push([x - pic * 0.8, y0 - pic * 0.8, x + pic * 0.8, y0 + pic * 0.8]);
    }
    const nb = v.nmBox || [], all = box.slice();
    for (let k = 0; k < nb.length; k += 4) all.push([nb[k], nb[k + 1], nb[k + 2], nb[k + 3]]);
    names.sort(function (a, b) { return a[0] - b[0]; });
    ctx.font = '600 11.5px ' + FONT; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(12,21,32,0.85)'; ctx.fillStyle = '#fff';
    for (const l of names) {
      const x0 = l[2] - l[4], x1 = l[2] + l[4], y0 = l[3] - 6, y1 = l[3] + 6;
      if (all.some(function (b) { return x0 < b[2] && x1 > b[0] && y0 < b[3] && y1 > b[1]; })) continue;
      all.push([x0, y0, x1, y1]); ctx.strokeText(l[1], l[2], l[3]); ctx.fillText(l[1], l[2], l[3]);
    }
    if (!near) return;
    // the factories built by the realms: what they make, grey while they stand still
    for (const u of g.structAt.values()) {
      if (u.type !== G.UT.FACTORY || !u.built) continue;
      const x = (u.x + 0.5) * z + ox + 13, y = (u.y + 0.5) * z + oy - 13;
      if (x < -20 || y < -20 || x > cw + 20 || y > ch + 20) continue;
      ctx.beginPath(); ctx.arc(x, y, 8, 0, 6.2832);
      ctx.fillStyle = u.mkStall ? '#c9cdd1' : '#f6f1e4'; ctx.fill();
      ctx.lineWidth = 1.4; ctx.strokeStyle = u.mkStall ? '#ff6b5e' : 'rgba(12,21,32,0.85)'; ctx.stroke();
      drawIcon(ctx, GOODS[g.marktFab(u)].id, x, y, 11, !!u.mkStall);
    }
  }

  // ---------- the lines for the «?» panel ----------
  function helpHtml() {
    return '<h4>Modus Markt</h4><p class="mkHelp">Jedes Land hat Anlagen: Ölfeld, Mine, Farm oder Fabrik. Erobere den Punkt, dann beginnt die Übernahme (klein 20 s, mittel 40 s, gross 60 s). Erst danach liefert die Anlage.</p>' +
      '<p class="mkHelp">Jedes Gut hat einen Weltpreis: wenig Angebot oder viel Nachfrage macht es teurer. Fabriken (auch deine) kaufen fehlende Zutaten selbst ein, alles Übrige wird verkauft. Ohne Gold steht eine Fabrik still.</p>' +
      '<p class="mkHelp">Oben: Preise mit Pfeil. Ein Tipp darauf zeigt die Kurve und den Grund. Klick auf ein Land: seine Anlagen. Ab Zoom 3 stehen sie auf der Karte.</p>';
  }

  // ---------- from the controls (src/07_ui.js) ----------
  G.Markt = {
    // a new game is shown: the bar is there in mode «Markt», gone otherwise
    shown: function (g) {
      sel = 0; open = -1; shownAt = -1; cardAt = -1;
      const on = !!(g && g.markt);
      document.body.classList.toggle('mk', on);
      $('mkBar').hidden = !on; $('mkPop').hidden = true;
      $('mkBar').dataset.html = ''; $('mkPop').dataset.html = '';
      if (on) bar(g);
    },
    // a click on the map: the card of that country
    pick: function (g, tile) {
      const k = tile >= 0 && g.map.land[tile] ? G.countryAt(g.map, tile) : null;
      sel = k && k.mkPlants && k.mkPlants.length ? k.id : 0;
      if (!sel) { $('land').hidden = true; $('land').dataset.html = ''; return; }
      cardAt = -1; card(g);
    },
    // a few times a second: what changes once a second (market) or with the takeovers (card)
    hud: function (g) {
      if (!g || !g.markt || !g.mk) return;
      const at = g.mk.hn * 1000 + g.mk.hi;
      if (at !== shownAt) { shownAt = at; bar(g); curve(g); }
      if (sel && g.ticks !== cardAt) { cardAt = g.ticks; card(g); }
    },
    draw: draw,
    helpHtml: helpHtml,
    get sel() { return sel; },
    wire: function () {
      $('mkBar').addEventListener('click', function (e) {
        const g = ui().game;
        if (!g || !g.markt) return;
        if (e.target.closest('[data-mkq]')) { ui().showKeys(true); return; }
        const b = e.target.closest('[data-mk]');
        if (!b) return;
        const i = +b.dataset.mk;
        open = open === i ? -1 : i;
        $('mkBar').dataset.html = ''; bar(g); curve(g);
      });
      $('mkPop').addEventListener('click', function (e) {
        if (!e.target.closest('[data-mkx]')) return;
        const g = ui().game;
        open = -1; $('mkPop').hidden = true;
        if (g && g.markt) { $('mkBar').dataset.html = ''; bar(g); }
      });
      $('land').addEventListener('click', function (e) {
        const g = ui().game;
        if (!g || !g.markt) return;
        if (e.target.id === 'landX') { sel = 0; $('land').hidden = true; $('land').dataset.html = ''; return; }
        const b = e.target.closest('[data-mkp]');            // a plant in the list: fly to its spot
        if (b) { const p = g.map.plants[+b.dataset.mkp]; ui().view.flyTo(p.x, p.y, Math.max(ui().view.cam.z, 4)); }
      });
    }
  };
})(globalThis.G = globalThis.G || {});
