(function (G) {
  'use strict';
  // «Rework», plan 12, step 2 (2.1.2027, Lenno: «Orte, die alle wollen: Meerengen, Öl wichtiger», «ich will nicht Knöpfe für
  // Sperren, wie in OpenFront einfach sein, dass man Schiffe dort platziert»; doku/welt.md, «Meerengen»).
  //   straits   a few places on the Earth where the sea is narrow (map.straits). Whoever has a warship there, and no enemy has
  //             one, holds it (game.eng): no merchant of a realm he is at war with gets through, it is captured. Nobody presses
  //             a button for that; to open the strait one sinks those ships or sends one's own
  //   passers   who sails there, ships a minute (e.by): one sees whom it would hurt, and can declare war right there
  //             (src/07t_enge.js)
  //   oil       ten large fields of the real world instead of one in every second country (G.OILFIELDS, src/04d_welt.js)
  const Math = G.M, Game = G.Game, UT = G.UT, within = G.within;
  const E_ = G.ENGE = { r: 34, every: 5, soft: 0.02, home: 220, seen: 0.15, send: 900 };
  // name, where (longitude, latitude)
  G.STRAITS = [['Gibraltar', -5.6, 35.95], ['Suezkanal', 32.4, 30.4], ['Bosporus', 29.05, 41.1], ['Strasse von Hormus', 56.45, 26.58], ['Strasse von Malakka', 101.6, 2.2], ['Panamakanal', -79.75, 9.1]];
  // the tile of the Earth at a place, or -1 (map.lat: its southern and northern edge)
  G.earthTile = function (map, lon, lat) {
    if (!map.lat) return -1;
    const L = map.latRows || (map.latRows = G.rowLats(map.H, { proj: 'pat', lat: map.lat })); let y = 0; while (y < map.H - 1 && L[y] > lat) y++;
    return y * map.W + within(Math.floor(((lon < G.EARTH_LON0 ? lon + 360 : lon) - G.EARTH_LON0) / 360 * map.W), 0, map.W - 1);
  };
  // the nearest tile to t that is land (or open sea)
  G.nearTile = function (map, t, land, R) {
    const W = map.W, x = t % W, y = (t / W) | 0; let b = -1, bd = Infinity;
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= map.H) continue; const d = dx * dx + dy * dy; if (d >= bd || !!map.land[Y * W + X] !== land) continue;
      bd = d; b = Y * W + X;
    }
    return b;
  };
  const strait = function (map, name, t) { map.straits.push({ id: map.straits.length, n: name, t: t, x: t % map.W, y: (t / map.W) | 0, r: Math.max(10, Math.round(E_.r * map.S)) }); };
  G.attachStraits = function (map) {
    map.straits = []; if (!map.lat) return;
    for (const e of G.STRAITS) { const t = G.nearTile(map, G.earthTile(map, e[1], e[2]), false, 8); if (t >= 0) strait(map, e[0], t); }
    delete map.latRows;
  };
  // the straits of a scene: [x, y, name] each (def.straits)
  G.fakeStraits = function (map, list) { map.straits = []; for (const e of list || []) strait(map, e[2], e[1] * map.W + e[0]); };

  // who can hold a strait: what shoots and floats there in the open; it counts where it is posted, not where it just sails by
  const guard = function (g, u, s) {
    if (!u.active || u.type !== UT.WARSHIP || u.cls === 2 || u.docked || u.storing || !G.SHIP_CLASS[u.cls || 0].range) return false;
    const dx = u.patrol % g.W - s.x, dy = ((u.patrol / g.W) | 0) - s.y, r = s.r * 1.3; return dx * dx + dy * dy <= r * r && (u.x - s.x) * (u.x - s.x) + (u.y - s.y) * (u.y - s.y) <= r * r * 2.2;
  };
  Game.prototype.straitTick = function () {
    const L = this.map.straits; if (!L || !L.length) return;
    const l = this.eng || (this.eng = L.map(function (s) { return { id: s.id, o: 0, x: 0, by: {} }; })), h = this.human, slow = this.ticks % 10 === 3;
    for (const e of l) {
      const s = L[e.id], own = [], trade = [];
      for (const u of this.seaNear(s.x, s.y, s.r * 2)) {
        if (u.type === UT.TRADE) { if (u.active && (u.x - s.x) * (u.x - s.x) + (u.y - s.y) * (u.y - s.y) <= s.r * s.r) trade.push(u); } else if (guard(this, u, s)) own.push(u);
      }
      // the one who holds it stays as long as it has a ship there and nobody against it has one
      const ids = []; for (const u of own) if (ids.indexOf(u.owner.id) < 0) ids.push(u.owner.id);
      const g = this, free = ids.filter(function (i) { return !ids.some(function (j) { return j !== i && g.atWar(g.players[i], g.players[j]); }); });
      const o = free.indexOf(e.o) >= 0 ? e.o : free.length ? free[0] : 0, was = e.o; e.x = !o && ids.length > 1 ? 1 : 0;
      if (o !== was) {
        e.o = o;
        if (h && h.alive) {
          const q = this.players[o || was];
          if (o === h.id) this.say('Du hältst jetzt: ' + s.n + '. Wer mit dir im Krieg ist, kommt nicht mehr durch.', 'good');
          else if (was === h.id) this.say(s.n + ' gehört nicht mehr dir' + (o ? ', sondern ' + q.name : ''), 'warn');
          else if (o && this.atWar(q, h)) this.say(q.name + ' sperrt dir den Weg: ' + s.n, 'bad');
        }
      }
      // who passes, and who does not get through
      for (const u of trade) {
        if (u.eng !== s.id + 1) { u.eng = s.id + 1; if (!u.captured) { const c = e.n || (e.n = {}); c[u.owner.id] = (c[u.owner.id] || 0) + 1; } }
        if (!o || u.captured || u.owner.id === o || !this.atWar(this.players[o], u.owner)) continue;
        let w = null, bd = Infinity; for (const v of own) if (v.owner.id === o) { const d = (v.x - u.x) * (v.x - u.x) + (v.y - u.y) * (v.y - u.y); if (d < bd) { bd = d; w = v; } }
        if (w) { const q = u.owner; this.captureTrade(w, u); e.took = this.ticks; if (q.id === (h && h.id)) e.me = this.ticks; }
      }
      if (slow) { const n = e.n || {}; for (const k in n) if (!e.by[k]) e.by[k] = 0; for (const k in e.by) { e.by[k] += ((n[k] || 0) * 60 - e.by[k]) * E_.soft; e.by[k] = Math.round(e.by[k] * 1000) / 1000; if (!n[k] && e.by[k] < 0.02) delete e.by[k]; } e.n = null; }
    }
  };
  const tick0 = Game.prototype.ecoTick;
  Game.prototype.ecoTick = function () { tick0.call(this); if (this.ticks % E_.every === 3) this.straitTick(); };
})(globalThis.G = globalThis.G || {});
