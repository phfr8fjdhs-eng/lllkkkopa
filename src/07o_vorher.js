(function (G) {
  'use strict';
  // «Rework», plan 11 package 4 (1.1.2027, Lenno: «on the right a small map with the radius before and after instead of text, one
  // must see at once whether it is worth the money»): what an upgrade brings, as a picture.
  //   G.Vorher.of(g, h, u, n)    a building n levels on, or a ship after its refit: { rings, rows }
  //   G.Vorher.html(g, h, u, n)  the small map (now: white circle, afterwards: gold, buildings it newly covers: gold points) and the
  //                              numbers, each with a bar: grey what there is, gold what comes on top; '' when nothing changes
  // Reads the game only. The map is painted once per place and size and kept.
  const V = G.Vorher = { n: 1 }, UT = G.UT, PX = 132, MAPS = new Map();
  const like = function (u, o) { const c = Object.create(u); for (const k in o) Object.defineProperty(c, k, { value: o[k], writable: true }); return c; };
  const km = function (g, r) { const v = r / g.perKm(); return Math.round(v / 10) * 10 + ' km'; };
  const pct = function (v) { return Math.round(100 * v) + ' %'; }, sec = function (v) { return Math.round(v) + ' s'; };
  V.of = function (g, h, u, n) {
    const rings = [], rows = [], F = G.fmt, lv = u.level, to = lv + n, W_ = G.WELT;
    const ring = function (name, a, b, foe) { if (b > 0) { rings.push([a, b, foe ? 1 : 0]); rows.push([name, a, b, function (v) { return km(g, v); }]); } }, row = function (name, a, b, f, less) { if (b > 0 || a > 0) rows.push([name, a, b, f || F, less]); };
    if (u.type === UT.WARSHIP) {
      const a = g.refitAsk(h, u); if (!a || a.to <= a.from) return { rings: rings, rows: rows };
      const c = like(u, { mk: a.to }), cls = u.cls || 0;
      if (G.SHIP_CLASS[cls].range) ring(cls === 2 ? 'Torpedo' : 'Geschütz', g.gunR(u), g.gunR(c), 1);
      if (g.fitHas(u, 'land')) ring('Raketen', g.landR(u), g.landR(c), 1);
      if (u.fit === 'luft') ring('Abwehr', g.flakOf(u), g.flakOf(c));
      ring('Sicht', g.shipEye(u), g.shipEye(c)); rings[rings.length - 1][3] = 1;
      if (cls === 2) row('Hörbar ab', g.heardR(u), g.heardR(c), function (v) { return km(g, v); }, true);
      if (cls === 3) row('Plätze', g.airSlots(u), g.airSlots(c));
      if (cls < 3) row('Schaden', g.mkMul(u, 'dmg') * 100, g.mkMul(c, 'dmg') * 100, Math.round);
      const l = g.fitHas(u, 'land') && G.landShot(g, h, cls, u.mk || 1), m = l && G.landShot(g, h, cls, a.to);
      if (m) { row('An Land', l[0], m[0], function (v) { return '−' + v + ' St.'; }); row('Pro Schuss', l[1], m[1], F, true); }
      row('Leben', g.shipFull(u), g.shipFull(c)); return { rings: rings, rows: rows };
    }
    const c = like(u, { level: to }), gold = function () { row('Gold/min', 60 * g.ecoGuess(h, u.type, u.cls || 0, u.tile, lv, u), 60 * g.ecoGuess(h, u.type, u.cls || 0, u.tile, to, c)); };
    if (u.type === UT.SAM && u.cls === 2) ring('Radar', g.radarRange(u), g.radarRange(c));
    else if (u.type === UT.SAM) {
      const t = u.cls === 1 ? UT.ATOM : UT.CRUISE; ring('Radius', g.samRange(u), g.samRange(c)); row(u.cls === 1 ? 'Trifft Atom' : 'Trifft', g.hitOdds(u, t, null), g.hitOdds(c, t, null), pct); row('Magazin', g.magMax(u), g.magMax(c)); if (to > G.LUFT.top) row('Leben', lv, to, function (v) { return v + ' Stufen'; });
    } else if (G.isField(u)) { row('Plätze', W_.slots * lv, W_.slots * to); gold(); }
    else if (u.type === UT.SILO) { ring('Weite', g.siloReach(u, UT.CRUISE), g.siloReach(c, UT.CRUISE), 1); row('Rohre', G.siloTubes(lv), G.siloTubes(to)); row('Lädt in', g.siloLoad(u) / 10, g.siloLoad(c) / 10, sec, true); }
    else if (u.type === UT.CITY) { row('Truppen', W_.cityTroops * lv, W_.cityTroops * to, G.ui.fmtT); gold(); }
    else if (u.type === UT.PORT) { row('Liegeplätze', W_.berth * lv, W_.berth * to); gold(); }
    else if (u.type === UT.FACTORY) gold();
    else if (u.type === UT.DEFENSE) { row('Bremst', g.postSpd(lv), g.postSpd(to), function (v) { return '× ' + (Math.round(10 * v) / 10).toLocaleString('de-CH'); }); row('Verluste', g.postMag(lv, h), g.postMag(to, h), function (v) { return '× ' + (Math.round(10 * v) / 10).toLocaleString('de-CH'); }); }
    return { rings: rings, rows: rows };
  };
  // the land round (x, y), R tiles to each side: sea, own land, foreign land
  function ground(g, h, x, y, R) {
    const key = [Math.round(x), Math.round(y), Math.round(R), g.ticks / 150 | 0, g.seed].join(':'); let s = MAPS.get(key); if (s) return s;
    const n = 66, cv = document.createElement('canvas'), c = (cv.width = cv.height = n, cv.getContext('2d')), I = c.createImageData(n, n), D = I.data;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const X = Math.floor(x + ((i + 0.5) / n * 2 - 1) * R), Y = Math.floor(y + ((j + 0.5) / n * 2 - 1) * R), k = 4 * (j * n + i); let q = [22, 30, 44];
      if (X >= 0 && Y >= 0 && X < g.W && Y < g.H) { const t = Y * g.W + X, o = g.owner[t] ? g.players[g.owner[t]] : null; q = !g.map.land[t] ? [44, 74, 102] : o === h ? [126, 116, 96] : o ? [(o.r + 180) / 4, (o.g + 170) / 4, (o.b + 160) / 4] : [96, 100, 92]; }
      D[k] = q[0]; D[k + 1] = q[1]; D[k + 2] = q[2]; D[k + 3] = 255;
    }
    c.putImageData(I, 0, 0); if (MAPS.size > 12) MAPS.clear(); MAPS.set(key, s = cv.toDataURL()); return s;
  }
  function picture(g, h, u, rings) {
    const main = rings[0], see = rings.find(function (r) { return r[3]; }), R = Math.max.apply(null, rings.filter(function (r) { return !r[3] || rings.length === 1; }).map(function (r) { return r[1]; })) * 1.14, k = 100 / R; let s = '', more = 0, had = 0;
    if (!(R > 0)) return '';
    for (const v of g.structAt.values()) {   // what it covers: own buildings for a defence, those of others for a weapon
      const dx = v.x - u.x, dy = v.y - u.y, d = Math.sqrt(dx * dx + dy * dy); if (v === u || d > R * 1.3 || !v.built || (v.owner === h) === !!main[2] || (v.owner !== h && (g.friendly(v.owner, h) || (G.fogHides && G.fogHides(g, v))))) continue;
      const a = d <= main[0], b = d <= main[1]; if (a) had++; else if (b) more++;
      s += '<circle cx="' + (dx * k).toFixed(1) + '" cy="' + (dy * k).toFixed(1) + '" r="' + (b && !a ? 5 : 3.5) + '" fill="' + (b && !a ? '#ffd257' : a ? '#fff' : 'rgba(255,255,255,.35)') + '"/>';
    }
    const ring = function (r, col, w, dash) { return '<circle r="' + (r * k).toFixed(1) + '" fill="none" stroke="' + col + '" stroke-width="' + w + '"' + (dash ? ' stroke-dasharray="' + dash + '"' : '') + '/>'; };
    if (see && see !== main && see[0] * k < 130) s = ring(see[0], 'rgba(150,215,255,.5)', 1.5, '3 4') + ring(see[1], 'rgba(150,215,255,.9)', 1.5, '3 4') + s;
    const A = (main[0] * k).toFixed(1), B = (main[1] * k).toFixed(1);
    s = '<path fill="rgba(255,210,87,.34)" fill-rule="evenodd" d="M-' + B + ' 0a' + B + ' ' + B + ' 0 1 0 ' + 2 * B + ' 0a' + B + ' ' + B + ' 0 1 0 -' + 2 * B + ' 0M-' + A + ' 0a' + A + ' ' + A + ' 0 1 0 ' + 2 * A + ' 0a' + A + ' ' + A + ' 0 1 0 -' + 2 * A + ' 0"/>' + s + ring(main[1], '#ffd257', 3) + ring(main[0], '#fff', 2);
    return '<div class="vvMap"><img alt="" src="' + ground(g, h, u.x, u.y, R) + '"><svg viewBox="-100 -100 200 200">' + s + '<circle r="4" fill="#16273b" stroke="#fff" stroke-width="2"/></svg>' + (had || more ? '<b>' + (main[2] ? 'Ziele ' : 'Schützt ') + had + (more ? '<i> +' + more + '</i>' : '') + '</b>' : '') + '</div>';
  }
  V.picture = picture;   // (for src/07q_werte.js)
  V.css = function () {
    if (document.getElementById('vvCss')) return; const e = document.createElement('style'); e.id = 'vvCss';
    e.textContent = '.vv{display:flex;gap:12px;align-items:center;margin-top:8px}.vvNum{flex:1;min-width:0;display:grid;gap:7px}.vvNum>div{display:grid;grid-template-columns:1fr auto;gap:0 8px;font:600 14px var(--display);color:var(--muted)}.vvNum b{color:var(--ink);font-weight:700;font-variant-numeric:tabular-nums}.vvNum b i{font-style:normal;color:#ffd257}' +
      '.vvNum u{grid-column:1/3;display:flex;height:6px;background:rgba(255,255,255,.08);text-decoration:none;overflow:hidden}.vvNum u i{background:rgba(200,214,232,.62)}.vvNum u em{background:#ffd257}' +
      '.vvMap{position:relative;flex:none;width:' + PX + 'px;height:' + PX + 'px;overflow:hidden;border:1px solid var(--line)}.vvMap img{width:100%;height:100%;display:block;image-rendering:auto}.vvMap svg{position:absolute;inset:0;width:100%;height:100%}.vvMap>b{position:absolute;left:0;bottom:0;padding:1px 6px;background:rgba(16,28,44,.82);font:700 12.5px var(--display);color:#fff}.vvMap>b i{font-style:normal;color:#ffd257}';
    document.head.appendChild(e);
  };
  // cost: in gold, for how soon a yield has paid for it
  V.html = function (g, h, u, n, cost) {
    const o = V.of(g, h, u, n); if (!o.rows.length) return ''; V.css(); let back = '';
    const l = o.rows.map(function (r) {
      const a = r[1], b = r[2], m = Math.max(a, b) || 1, same = r[3](a) === r[3](b), lo = Math.min(a, b) / m;
      if (r[0] === 'Gold/min' && cost > 0 && b > a) back = '<div><span>Bezahlt in</span><b>' + G.ui.clock(60 * cost / (b - a)) + '</b></div>';
      return '<div><span>' + r[0] + '</span><b>' + r[3](a) + (same ? '' : '<i> → ' + r[3](b) + '</i>') + '</b><u><i style="width:' + (100 * lo).toFixed(1) + '%"></i><em style="width:' + (100 * (1 - lo)).toFixed(1) + '%"></em></u></div>';
    }).join('');
    return '<div class="vv"><div class="vvNum">' + l + back + '</div>' + (o.rings.length ? picture(g, h, u, o.rings) : '') + '</div>';
  };
})(globalThis.G = globalThis.G || {});
