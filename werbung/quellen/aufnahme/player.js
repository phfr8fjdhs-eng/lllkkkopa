// A competent scripted player for the Earth game: only orders a person can give (G.Game.exec).
module.exports = function (G, g, order, seed) {
  const UT = G.UT, PT = G.PT, W = g.W, map = g.map, h = g.human, FIELD = 3.5;
  let q = seed * 7919 + 1, last = {};
  const rnd = (n) => { q = (q * 1103515245 + 12345) % 2147483648; return Math.floor(q / 2147483648 * n); };
  const cool = (k, n) => { if (g.ticks < (last[k] || 0)) return false; last[k] = g.ticks + n; return true; };
  const inner = (tries, ok) => { for (let k = 0; k < tries; k++) { const t = (h.y0 + rnd(h.y1 - h.y0 + 1)) * W + h.x0 + rnd(h.x1 - h.x0 + 1); if (g.owner[t] === h.id && !h.border.has(t) && (!ok || ok(t))) return t; } return -1; };
  const placeOk = (u, t, cls) => { const c = g.buildCheck(h, u, t, cls || 0, false, 0); return c.ok; };
  const LINES = ['Lstadt1', 'Lindu1', 'Lhandel1', 'Langriff1', 'Lstadt2', 'Lindu2', 'Lhandel2', 'Langriff2', 'Lflak1', 'Lwehr1', 'Lbahn1', 'Lstadt3', 'Lcruise1', 'Lbomber1', 'Lindu3', 'Lhandel3', 'Latom1', 'Langriff3', 'Ljaeger2', 'Lflak2', 'Lerdk1', 'Lartil1', 'Lartil2', 'Lbomber2', 'Latom2', 'Latom3', 'Lstadt4', 'Lindu4', 'Lhandel4', 'Lzerst2', 'Ltraeger1', 'Langriff4'];
  const f = function () {
    const T = g.ticks, max = g.maxTroops(h), full = h.troops / max, nb = g.neighbors(h);
    const near = new Map();
    let i = 0; for (const b of h.border) for (const n of [b - 1, b + 1, b - W, b + W]) if (n >= 0 && n < g.N && map.land[n] && g.owner[n] !== h.id) { const o = g.owner[n], e = near.get(o); if (!e) near.set(o, [n, 1]); else { e[1]++; if ((i = (i * 31 + 7) % 997) % Math.min(e[1], 50) === 0) e[0] = n; } }
    const on = (id) => h.out.some((a) => a.active && a.tid === id);
    const hit = (id, r, w) => order(Object.assign({ k: 'strike', t: near.get(id)[0], r: Math.max(0.03, Math.min(0.85, r)) }, w ? { w } : { w: 0 }));
    if (h.autoB !== 1) h.autoB = h.autoB;
    // the overreach: everything against the largest neighbours, nothing at home
    if (process.env.OVER && T >= +process.env.OVER) {
      const big = [...nb.ids].map((id) => g.players[id]).filter((p) => p.alive && near.has(p.id) && p.type !== PT.BOT && !g.friendly(h, p)).sort((a, b) => b.troops - a.troops);
      if (big.length && full > 0.12 && cool('over', 40)) { const p = big[rnd(Math.min(3, big.length))]; f.notes.push([T, 'alles', p.name]); order({ k: 'strike', t: near.get(p.id)[0], r: 0.95, w: 0 }); }
      return;
    }
    // the beginner's mistake: war with a neighbour from the first second, no free land taken
    if (process.env.STRAT === 'fight') {
      const n = [...nb.ids].map((id) => g.players[id]).filter((p) => p.alive && near.has(p.id) && p.type !== PT.BOT && !g.friendly(h, p)).sort((a, b) => b.tiles - a.tiles)[0];
      if (n) { if (full > 0.25 && !on(n.id) && cool('fight', 40)) hit(n.id, 0.6); } else if (near.has(0) && !on(0) && full > 0.1) hit(0, 0.15);
      return;
    }
    // free land all the time, bots by their weakness
    if (near.has(0) && !on(0) && full > (T < g.playStart + 900 ? +(process.env.P2||0.08) : 0.15)) hit(0, T < g.playStart + 600 ? +(process.env.P1||0.4) : 0.25);
    const foes = [...nb.ids].map((id) => g.players[id]).filter((p) => p.alive && near.has(p.id) && !on(p.id) && !g.friendly(h, p));
    const attackers = h.inc.filter((a) => a.active && a.a.type !== PT.BOT);
    const danger = attackers.reduce((s, a) => s + a.troops, 0);
    const bots = foes.filter((p) => p.type === PT.BOT).sort((a, b) => a.troops / a.tiles - b.troops / b.tiles);
    const wars = h.out.filter((a) => a.active && a.tid).length;
    const cost = (p, tr) => { try { return G.warCost(tr, p, g, h) || 0; } catch (e) { return 0; } };
    for (const b of bots) { if (h.out.filter((a) => a.active && a.tid).length >= (T < g.playStart + 3000 ? 4 : 3)) break; if (h.troops - danger < b.troops * 2 || h.troops / max < 0.22) continue; hit(b.id, b.troops * 1.7 / h.troops + 0.01); }
    // hit back at once: an attack costs the attacker when met
    for (const a of attackers) if (near.has(a.a.id) && !on(a.a.id) && !g.friendly(h, a.a) && h.troops > a.troops * 1.1 && h.troops > a.a.troops * 0.7 && cool('back' + a.a.id, 100)) hit(a.a.id, a.troops * 1.2 / h.troops);
    // a nation: the one we outweigh most; land worth taking
    const nats = foes.filter((p) => p.type !== PT.BOT && !(g.truce && g.truce(h, p)));
    if (nats.length && full > +(process.env.P3||0.55) && wars < +(process.env.P4||2) && g.ticks >= (g.immuneUntil || 0)) {
      const val = (p) => (h.troops / Math.max(1, p.troops)) * (p.white ? 5 : 1) * (g.atWar && g.atWar(h, p) ? +(process.env.PF||1.4) : 1) * Math.sqrt(p.tiles) / 100;
      nats.sort((a, b) => val(b) - val(a));
      for (const p of nats) { if (h.troops * 0.7 < p.troops * (p.white ? 0.3 : +(process.env.P5||1.25)) + danger) continue; const tr = Math.min(h.troops * 0.65, p.troops * 1.7); if (cost(p, tr) * 1 > h.gold * 3 && !p.white) continue; if (!cool('nat', 60)) break; f.notes.push([T, 'angriff', p.name, Math.round(p.troops), Math.round(tr)]); hit(p.id, tr / h.troops); break; }
    } else if (!nats.length && !bots.length && !near.has(0) && full > 0.7 && cool('sea', 300)) {
      // nobody next door: over the sea, to the weakest that a boat reaches
      const c = g.players.filter((p) => p && p.alive && p !== h && !g.friendly(h, p) && p.troops < h.troops * 0.35).sort((a, b) => Math.hypot(a.x0 - h.x0, a.y0 - h.y0) - Math.hypot(b.x0 - h.x0, b.y0 - h.y0)).slice(0, 6);
      for (const p of c) { const sh = [...p.border].filter((b) => map.shore[b]); if (!sh.length) continue; if (!order({ k: 'strike', t: sh[rnd(sh.length)], r: 0.4 })) break; }
    }
    if (full > 0.75 && nats.length && cool('peace', 600)) { /* strong: no peace needed */ }
    // asks for friendship with the strongest neighbours while small
    if (cool('ally', 400)) for (const p of nats.slice().sort((a, b) => b.troops - a.troops).slice(0, 2)) if (p.troops > h.troops * 1.3) order({ k: 'ally', p: p.id });
    // money: the cheapest good yield first; towns for troops, factories in areas, ports at the sea
    const cities = h.units.filter((u) => u.type === UT.CITY && u.built), fabs = h.units.filter((u) => u.type === UT.FACTORY && u.built), ports = h.units.filter((u) => u.type === UT.PORT && u.built);
    const lv = (l) => l.reduce((s, u) => s + u.level, 0), LC = lv(cities), LF = lv(fabs), LP = lv(ports), need = g.uniNeed(h), unis = h.units.filter((u) => u.uni).length;
    const hold = attackers.length ? h.gold * 0.3 : 0, spare = h.gold - hold - 1e6;
    const best = cities.slice().sort((a, b) => b.level - a.level)[0];
    if (LC + LF + LP > 9 && unis < 1 && best) { if (best.level >= need.lv) { if (spare > need.cost) order({ k: 'uni', t: best.tile }); } else if (spare > g.cost(h, UT.CITY)) order({ k: 'up', t: best.tile, n: 1 }); }
    else for (let n = 0; n < 3; n++) {
      const c = g.cost(h, UT.CITY); if (h.gold - hold < c * 1.02) break;
      const kind = LC < 2 ? UT.CITY : LP < 1 || (LP < (LC + LF) * 0.6 && ports.length) ? UT.PORT : LF < LC * 0.8 ? UT.FACTORY : UT.CITY;
      let done = false;
      const mine = kind === UT.CITY ? cities : kind === UT.PORT ? ports : fabs, limit = kind === UT.CITY ? 4 + h.tiles / 6000 : kind === UT.PORT ? 2 + h.tiles / 15000 : 2 + h.tiles / 9000;
      if (h.units.some((u) => u.type === kind && !u.built) && mine.length < 1) { done = true; }
      else if (mine.length < limit) {
        let t = -1;
        if (kind === UT.PORT) { const sh = [...h.border].filter((b) => map.shore[b]); for (let k = 0; k < 12 && sh.length; k++) { const b = sh[rnd(sh.length)]; if (placeOk(UT.PORT, b)) { t = b; break; } } }
        else {
          if (kind === UT.FACTORY && map.sites) for (const s of map.sites) { const x = s.x + rnd(9) - 4, y = s.y + rnd(9) - 4, u = y * W + x; if (g.owner[u] === h.id && !fabs.some((v) => Math.hypot(v.x - s.x, v.y - s.y) < 14 * g.S) && placeOk(kind, u)) { t = u; break; } }
          if (t < 0) t = inner(40, (u) => placeOk(kind, u));
        }
        if (t >= 0) done = !order({ k: 'build', u: kind, t: t });
      }
      if (!done && mine.length) { const u = mine.slice().sort((a, b) => a.level - b.level)[0]; done = !order({ k: 'up', t: u.tile, n: 1 }); }
      if (!done && cities.length) { const u = cities[rnd(cities.length)]; done = !order({ k: 'up', t: u.tile, n: 1 }); }
      if (!done) break;
    }
    if (unis && (h.lab || []).length < unis) for (const id of LINES) { if (g.has(h, id) || (h.lab || []).some((r) => r.id === id) || g.techWhy(h, id)) continue; if (g.techGold(h, id) < h.gold * 0.5) { order({ k: 'research', id }); break; } }
    // late: defences, airfield, silo; the great weapons against the largest rival
    if (h.income * 60 > 150e6 && cool('arms', 100)) {
      const cnt = h.cnt, big = cities.slice().sort((a, b) => b.level - a.level), at = (u, r) => { for (let k = 0; k < 30; k++) { const t = (u.y + rnd(r * 2 + 1) - r) * W + u.x + rnd(r * 2 + 1) - r; if (g.owner[t] === h.id) return t; } return u.tile; };
      const field = h.units.filter((u) => u.type === UT.SILO && u.cls === 1), silo = h.units.filter((u) => u.type === UT.SILO && !u.cls);
      if (big[0] && cnt[UT.SAM] < Math.min(5, cities.length)) order({ k: 'build', u: UT.SAM, t: at(big[cnt[UT.SAM] % big.length], 9) });
      if (big[0] && field.length < 1 && h.gold > 100e6) order({ k: 'build', u: UT.SILO, cls: 1, t: at(big[0], 22) });
      if (big[1] && silo.length < 1 && h.gold > 100e6) order({ k: 'build', u: UT.SILO, cls: 0, t: at(big[1], 22) });
    }
  };
  f.notes = [];
  return f;
};
