// «Rework», plan 12, steps 1 and 2 (2.1.2027, Lenno: «man muss über das Rechtsklick-Menü Krieg erklären, damit das schneller geht
// mit dem Kapern; ich muss einfach sehen, welche Schiffe, und dann dort Krieg erklären können»): the straits on the map and their
// card (src/04x_enge.js), and the lines «Krieg erklären» in the card at the pointer (src/07k_menu.js).
//   draw    a sign at each strait, its frame in the colour of who holds it; near: the circle in which nobody hostile gets through
//   at      the strait under a point on the map, or null
//   card    who holds it, who sails there, war with any of them
//   war     the line for a realm, the lines for one of its merchants
// Reads the game and never changes it; orders go through G.ui.order.
(function (G) {
  'use strict';
  const E = G.Enge = {}, UT = G.UT, PT = G.PT, fmt = G.fmt;
  let anchor = null;
  const FREE = '#aeb8bd';
  E.draw = function (ctx, g, z, ox, oy, v) {
    const L = g.map.straits; if (!g.eco || !L || !L.length || g.phase !== 'play') return;
    if (!anchor) anchor = new Path2D(G.ICON.port);
    const hot = v.hovTile >= 0 ? E.at(g, v.hovTile) : null, lin = G.Linien && G.Linien.on();
    ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const s of L) {
      const x = (s.x + 0.5) * z + ox, y0 = (s.y + 0.5) * z + oy, R = s.r * z; if (x < -R - 90 || y0 < -R - 20 || x > v.cw + R + 90 || y0 > v.ch + R + 20) continue;
      const e = g.eng && g.eng[s.id], q = e && e.o ? g.players[e.o] : null, foe = q && g.human && g.atWar(q, g.human), c = q ? q.css : e && e.x ? '#ff8a5c' : FREE, near = R > 26;
      if (near) { if (lin) G.Linien.ring(ctx, x, y0, R, G.Linien.rgb(c), { a: q ? 0.8 : 0.45 }); else { ctx.beginPath(); ctx.arc(x, y0, R, 0, 6.2832); ctx.globalAlpha = q ? 0.9 : 0.5; ctx.lineWidth = 2; ctx.strokeStyle = c; ctx.setLineDash([8, 6]); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1; } }
      const r = near || hot === s ? 12 : 9, y = near ? y0 - R : y0;   // (near: on the edge of the ring, so that it covers no ship)
      ctx.globalAlpha = 0.95; ctx.fillStyle = 'rgba(16,24,32,.88)'; ctx.fillRect(x - r, y - r, 2 * r, 2 * r); ctx.lineWidth = q ? 2.4 : 1.2; ctx.strokeStyle = c; ctx.strokeRect(x - r, y - r, 2 * r, 2 * r);
      ctx.save(); ctx.translate(x - r * 0.72, y - r * 0.72); ctx.scale(r * 1.44 / 24, r * 1.44 / 24); ctx.fillStyle = foe ? '#ff9a80' : '#eef1ef'; ctx.fill(anchor); ctx.restore();
      if (z > 0.55 || hot === s) { ctx.font = '600 12.5px "Barlow Condensed","Arial Narrow",sans-serif'; ctx.lineJoin = 'round'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(12,18,24,.8)'; ctx.fillStyle = '#eef1ef'; const t = s.n + (q ? ' · ' + q.name : e && e.x ? ' · umkämpft' : ''); ctx.strokeText(t, x, y + r + 9); ctx.fillText(t, x, y + r + 9); }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  };
  E.at = function (g, tile) {
    const L = g.map.straits; if (!L || tile < 0) return null; const z = G.ui.view.cam.z, x = tile % g.W, y = (tile / g.W) | 0; let b = null, bd = 1;
    for (const s of L) { const R = Math.max(14 / z, s.r), d = ((s.x - x) * (s.x - x) + (s.y - y) * (s.y - y)) / (R * R); if (d < bd) { bd = d; b = s; } }
    return b;
  };
  // right on the sign (a plain click)
  E.hit = function (g, tile) { const z = G.ui.view.cam.z, x = tile % g.W, y = (tile / g.W) | 0; if (g.eco) for (const s of g.map.straits || []) if (Math.hypot(s.x - x, s.y - (s.r * z > 26 ? s.r : 0) - y) < 15 / z) return s; return null; };
  const flag = function (q) { return q.flag ? G.flagOf(q.flag) + ' ' : ''; };
  // the line to go to war with q; ship: the merchant to take with it
  E.warLine = function (g, h, q, line, ship) {
    if (!q || q === h || q.type === PT.BOT || !q.alive || h.allies.has(q.id)) return '';
    const war = g.atWar(h, q), no = war ? '' : g.mayWar(h, q) ? '' : g.lockWhy(h);
    if (!ship) return war ? '' : line('krieg:0', 'warship', 'Krieg erklären', no ? G.ui.esc(no) : 'deine Schiffe kapern dann seine Frachter', '', { off: !!no });
    const w = ship.captured ? null : g.taker(h, q, ship.id);
    return line('krieg:' + ship.id, 'warship', war ? 'Kapern' : 'Krieg erklären und kapern', no ? G.ui.esc(no) : w ? 'dein nächstes Schiff fährt hin' : 'dir fehlt ein Zerstörer oder U-Boot mit Hafen an diesem Meer', '', { cls: war ? 'go' : '', off: !!no || (war && !w) });
  };
  // a merchant: what it is, where it goes
  E.ship = function (g, h, q, u, line) {
    const d = u.dstPort && u.dstPort.owner, o = d && d !== q ? G.ui.esc(d.name) : '';
    return '<p class="rmNo">' + (u.load ? G.goodT(u.good, u.load) + ' ' + G.goodName(u.good) : fmt(u.gold || 0) + ' Gold') + ' an Bord' + (u.captured ? ', gekapert' : o ? ', nach ' + o : '') + '</p>' + (d === h ? '<p class="rmNo">Bringt auch dir Geld</p>' : '') + E.warLine(g, h, q, line, u);
  };
  E.card = function (g, h, s, line, asked) {   // asked: the realm a second click declares war on
    const e = g.eng && g.eng[s.id] || { o: 0, by: {} }, q = e.o ? g.players[e.o] : null, rest = [];
    let t = '<p class="rmNo">' + (q ? '<b class="' + (q === h ? 'ok' : g.atWar(q, h) ? 'no' : '') + '">' + (q === h ? 'Du hältst sie' : flag(q) + G.ui.esc(q.name) + ' hält sie') + '</b>: wer im Krieg mit ' + (q === h ? 'dir' : 'ihm') + ' ist, verliert hier jeden Frachter' : e.x ? 'Umkämpft: Kriegsschiffe beider Seiten sind da' : 'Frei. Stell ein Kriegsschiff hierher, dann kommt kein Feind mehr durch') + '</p>';
    t += line('enge:' + s.id, 'warship', q === h ? 'Noch ein Schiff hierher' : 'Kriegsschiff hierher', h.cnt[UT.WARSHIP] ? 'das nächste freie' : 'Noch kein Kriegsschiff', '', { off: !h.cnt[UT.WARSHIP], cls: q === h ? '' : 'go' });
    for (const k in e.by) { const o = g.players[k]; if (o && o.alive && e.by[k] >= 0.05) rest.push([o, e.by[k]]); }
    rest.sort(function (a, b) { return b[1] - a[1]; });
    if (rest.length) t += '<div class="rmGoal"><span>Hier fahren Frachter von</span><span>pro Minute</span></div>';
    for (const r of rest.slice(0, 7).sort(function (a, b) { return a[0].id - b[0].id; })) {   // (always in the same order: nobody hits the wrong one)
      const o = r[0], n = r[1] < 0.95 ? r[1].toFixed(1).replace('.', ',') : Math.round(r[1]), war = g.atWar(h, o), no = o !== h && !war && !g.friendly(o, h) && (o.type === PT.BOT || !g.mayWar(h, o));
      t += line('kriegm:' + o.id, war ? 'sword' : o === h || h.allies.has(o.id) ? 'ally' : 'port', flag(o) + G.ui.esc(o.name), o === h ? 'das bist du' : war ? 'im Krieg mit dir: wird gekapert, wenn du die Enge hältst' : h.allies.has(o.id) ? 'verbündet' : asked === 'kriegm:' + o.id ? 'nochmals antippen: Krieg!' : 'antippen: Krieg erklären', n, { off: o === h || war || h.allies.has(o.id) || no });
    }
    return t;
  };
})(globalThis.G = globalThis.G || {});
