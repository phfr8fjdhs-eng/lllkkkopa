// «Rework» (27.12.2026, Lenno: «sometimes you don't see whom you attack», «I was attacked and did not even notice, when you
// are zoomed in»): who attacks whom, on the map. Along the front calm pairs of chevrons run the way the attack goes: red
// into the own land, in the own colour into that of the other; one plate per opponent with flag, name and troops, always at a part of
// the front that is in the picture; and for an attack outside the picture a pointer at its edge (a tap flies there:
// hits, src/07_ui.js). Display only; stands in for View.drawRaids and View.drawFronts.
(function () {
  'use strict';
  const G = globalThis.G, K = G.Kampf = { hits: [], low: null }, STEP = 56, LOOK = 250, MAXN = 24000, OUT = 'rgba(9,15,22,0.7)';
  const FONT = '"Barlow Condensed", "Arial Narrow", "Roboto Condensed", sans-serif';
  let game = null, sides = new Map(), at0 = 0, last = 0;
  const within = G.within;
  // one side of the war: all attacks of `from` on `to` as one
  const side = function (key) { let s = sides.get(key); if (!s) { s = { key: key, foe: null, inc: false, troops: 0, want: 0, spots: new Map(), born: 0, bx: 0, by: 0, any: false, lab: null, live: false, list: [] }; sides.set(key, s); } return s; };
  function gather(g, h, z, now) {
    for (const s of sides.values()) { s.live = false; s.troops = s.want = 0; s.list = []; }
    const add = function (at, inc) {
      if (!at.active || at.troops < 1 || !at.front || !at.front.size) return;
      if (inc && g.eco && g.guardOf(at, h) > 0) return;   // (the home guard deals with it: no alarm, doku/welt.md)
      const foe = inc ? at.a : at.tid ? g.players[at.tid] : null, s = side((inc ? 'i' : 'o') + (foe ? foe.id : 0));
      if (!s.live) { s.live = true; if (!s.born) s.born = now; }
      s.inc = inc; s.foe = foe; s.troops += at.troops; s.want += at.want || 0; s.list.push(at);
    };
    for (const at of h.inc) add(at, true);
    for (const at of h.out) add(at, false);
    // the front in stretches of about STEP pixels, bound to the map: where each lies and which way it goes
    const W = g.W, own = g.owner; let B = 4; while (B * z < STEP) B *= 2;
    for (const s of sides.values()) {
      if (!s.live) { for (const q of s.spots.values()) q.on = false; continue; }
      const from = s.inc ? s.foe.id : h.id, to = s.inc ? h.id : s.foe ? s.foe.id : 0, m = new Map(); let n = 0, sx = 0, sy = 0;
      for (const at of s.list) {
        const skip = Math.max(1, Math.ceil(at.front.size / MAXN)); let i = 0;
        for (const t of at.front) {
          if (i++ % skip || own[t] !== to) continue;
          let dx = 0, dy = 0; if (own[t - 1] === from) dx++; if (own[t + 1] === from) dx--; if (own[t - W] === from) dy++; if (own[t + W] === from) dy--;
          if (!dx && !dy) continue;
          const x = t % W, y = (t / W) | 0, k = ((y / B) | 0) * 65536 + ((x / B) | 0); let c = m.get(k); if (!c) m.set(k, c = { n: 0, x: 0, y: 0, dx: 0, dy: 0 });
          c.n++; c.x += x; c.y += y; c.dx += dx; c.dy += dy; n++; sx += x; sy += y;
        }
      }
      if (s.B !== B) { s.spots.clear(); s.B = B; }
      for (const q of s.spots.values()) q.on = false;
      for (const [k, c] of m) {
        const l = Math.hypot(c.dx, c.dy); if (c.n < B * 0.4 || l < c.n * 0.35) continue;   // (a shred, or a ring that points nowhere)
        let q = s.spots.get(k); const x = c.x / c.n, y = c.y / c.n, a = Math.atan2(c.dy, c.dx);
        if (!q) s.spots.set(k, q = { x: x, y: y, a: a, k: 0, tx: x, ty: y, ta: a }); q.tx = x; q.ty = y; q.ta = a; q.on = true;
      }
      s.any = n > 0; if (n) { s.bx = sx / n; s.by = sy / n; }
      s.lab = plate(s);
    }
    for (const s of sides.values()) if (!s.live && !s.spots.size) sides.delete(s.key);
  }
  const plate = function (s) { return { name: s.foe ? s.foe.name : '', num: G.fmtTroops(s.troops), more: !s.inc && s.want >= 1 ? '+' + G.fmtTroops(s.want) + ' unterwegs' : '' }; };
  const OWNC = { k: '', s: '' }, own = function (p) { const k = p.r * 65536 + p.g * 256 + p.b; if (OWNC.k !== k) { OWNC.k = k; OWNC.s = [p.r, p.g, p.b].map(function (c) { return Math.round(c + (255 - c) * 0.2); }).join(','); } return OWNC.s; };   // (the Steam version: full colour)
  function chevron(ctx, x, y, r) { ctx.moveTo(x - r * 0.55, y - r); ctx.lineTo(x + r * 0.45, y); ctx.lineTo(x - r * 0.55, y + r); }
  function arrows(ctx, s, h, z, ox, oy, cw, ch, now, dt, dpr) {
    const seen = [], e = 1 - Math.exp(-dt * 5), r = within(6 + z * 0.3, 6.5, 10), go = (now / 1500) % 1, p = h, col = s.inc ? '#ff4a3a' : 'rgb(' + [p.r, p.g, p.b].map(function (c) { return Math.round(c + (255 - c) * 0.55); }).join(',') + ')';
    for (const [k, q] of s.spots) {
      q.k += ((q.on ? 1 : 0) - q.k) * (1 - Math.exp(-dt * 4)); if (!q.on && q.k < 0.03) { s.spots.delete(k); continue; }
      q.x += (q.tx - q.x) * e; q.y += (q.ty - q.y) * e; q.a += Math.atan2(Math.sin(q.ta - q.a), Math.cos(q.ta - q.a)) * e;
      const x = (q.x + 0.5) * z + ox, y = (q.y + 0.5) * z + oy; if (x < -20 || y < -20 || x > cw + 20 || y > ch + 20) continue;
      if (q.on) seen.push([x, y, k]);
      if (!s.foe) continue;   // (free land: nobody to point at)
      ctx.save(); ctx.translate(x, y); ctx.rotate(q.a); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      if (G.Steam) { if (G.Steam.FX && G.Steam.FX.on && q.k > 0.8 && now - (q.burnt || 0) > 2600) { q.burnt = now; const S = G.Steam.FX, w = within(26 / z, 1.2, 9); for (let i = 0; i < 2; i++) { const o = S.rr(-1, 1) * w, v = S.rr(-0.25, 0.2) * w; S.scar(q.x + Math.cos(q.a) * v - Math.sin(q.a) * o, q.y + Math.sin(q.a) * v + Math.cos(q.a) * o, w * S.rr(0.28, 0.55), 26, 0.5, 1); } } G.Steam.dpr = dpr; G.Steam.arrow(ctx, s.inc ? '240,44,30' : own(p), r * 1.5, q.k, go); ctx.restore(); continue; }
      for (let i = 0; i < 2; i++) {
        const f = (go + i * 0.5) % 1, X = (f - 0.5) * 3.6 * r, al = q.k * Math.min(1, 1.5 * Math.sin(Math.PI * f)); if (al < 0.03) continue;
        ctx.globalAlpha = al; ctx.beginPath(); chevron(ctx, X, 0, r); ctx.lineWidth = r * 0.95; ctx.strokeStyle = OUT; ctx.stroke(); ctx.lineWidth = r * 0.5; ctx.strokeStyle = col; ctx.stroke();
      }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    return seen;
  }
  // a plate: [flag] name number; (x, y) the point it stands over
  function sign(ctx, s, x, y, cw, ch, now, dpr, edge) {
    const L = s.lab, fl = s.foe && G.Flaggen && G.Flaggen.has(s.foe.flag) ? G.Flaggen.pic(s.foe.flag, (G.Steam ? 14 : 11) * dpr) : null, fw = fl ? fl.width / dpr + 5 : 0;
    const big = G.Steam ? 1 : 0; ctx.font = big ? '700 16px ' + FONT : '700 13px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    const t1 = (edge ? L.name + ' greift an' : (s.inc || !L.name ? '' : '→ ') + L.name) + (L.name ? '  ' : ''), w1 = ctx.measureText(t1).width, w2 = ctx.measureText(L.num).width, w3 = L.more ? ctx.measureText(L.more).width + 8 : 0, w = 16 + fw + w1 + w2 + w3, hh = big ? 27 : 22;
    const top = 58, rim = edge ? 28 : 6, px = within(x - w / 2, rim, Math.max(rim, cw - w - rim)), low = K.low, py = edge ? within(y - hh / 2, top + 24, low && px < low[0] + 8 ? Math.max(top + 24, low[1] - hh - 14) : ch - hh - 90) : Math.max(top, y - hh - (big ? 26 : 16)), age = now - s.born, hot = s.inc && age < 6000 ? 0.5 + 0.5 * Math.cos(age / 260) : 0;
    if (hot > 0) { ctx.beginPath(); ctx.roundRect(px - 4 - 3 * hot, py - 4 - 3 * hot, w + 8 + 6 * hot, hh + 8 + 6 * hot, 10); ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(255,74,58,' + (0.75 * hot).toFixed(2) + ')'; ctx.stroke(); }
    ctx.fillStyle = s.inc ? 'rgba(150,26,18,.95)' : 'rgba(13,20,27,.93)';
    if (!edge) { const X = within(x, px + 10, px + w - 10); ctx.beginPath(); ctx.moveTo(X - 5, py + hh - 0.5); ctx.lineTo(X, py + hh + 6); ctx.lineTo(X + 5, py + hh - 0.5); ctx.closePath(); ctx.fill(); }
    if (G.Steam) G.Steam.plate(ctx, px, py, w, hh, s.inc, s.foe); else { ctx.beginPath(); ctx.roundRect(px, py, w, hh, 6); ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = s.inc ? 'rgba(255,170,160,.85)' : 'rgba(255,255,255,.4)'; ctx.stroke(); }
    if (fl) ctx.drawImage(fl, px + 8, py + (hh - fl.height / dpr) / 2, fl.width / dpr, fl.height / dpr);
    ctx.fillStyle = '#fff'; ctx.fillText(t1, px + 8 + fw, py + hh / 2 + 0.5); ctx.fillStyle = s.inc ? '#ffd6cf' : '#cfe0ee'; ctx.fillText(L.num, px + 8 + fw + w1, py + hh / 2 + 0.5);
    if (L.more) { ctx.fillStyle = '#ffd27a'; ctx.fillText(L.more, px + 16 + fw + w1 + w2, py + hh / 2 + 0.5); }
    return [px, py, w, hh];
  }
  // Interceptors (27.12.2026, Lenno: «mine are not shown at all, no idea what they do and where they are»): from every fighter
  // that hunts to the plane it hunts a fine line of running dashes, light blue the own ones, red those after an own plane;
  // a halo under the own ones, corners round the prey, and what came of it in a word where it happened
  const WORDS = [], MINE = '#8fe0ff', THEIRS = '#ff7a68';
  K.air = function (ctx, g, z, ox, oy, cw, ch, now, hid) {
    const h = g.human; if (!h || !g.nukes) return; const at = G.Flug && G.Flug.seen; ctx.lineCap = 'butt';
    for (const u of g.nukes) {
      if (!u.active || u.type !== G.UT.FIGHTER || u.leg !== 0 || u.job) continue; const n = u.target; if (!n || !n.active) continue; const own = u.owner === h; if (!own && n.owner !== h || (hid && (hid(u) || hid(n)))) continue;
      const a = at(u), b = at(n), x = (a.x + 0.5) * z + ox, y = (a.y + 0.5) * z + oy, X = (b.x + 0.5) * z + ox, Y = (b.y + 0.5) * z + oy; if (Math.max(x, X) < 0 || Math.max(y, Y) < 0 || Math.min(x, X) > cw || Math.min(y, Y) > ch) continue;
      const d = Math.hypot(X - x, Y - y) || 1, r = within(z * 1.6, 11, 26), c = own ? MINE : THEIRS, dx = (X - x) / d, dy = (Y - y) / d;
      if (d > 2.4 * r) {
        ctx.setLineDash([7, 6]); ctx.lineDashOffset = -(now / 45) % 13; ctx.beginPath(); ctx.moveTo(x + dx * r, y + dy * r); ctx.lineTo(X - dx * r * 1.15, Y - dy * r * 1.15);
        ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(9,15,22,.4)'; ctx.stroke(); ctx.lineWidth = 1.6; ctx.strokeStyle = c; ctx.globalAlpha = 0.85; ctx.stroke(); ctx.globalAlpha = 1; ctx.setLineDash([]);
      }
      if (own) { ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fillStyle = 'rgba(143,224,255,.16)'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(143,224,255,.6)'; ctx.stroke(); }
      const q = r * 1.05, e = q * 0.45; ctx.beginPath(); for (let i = 0; i < 4; i++) { const sx = i & 1 ? 1 : -1, sy = i & 2 ? 1 : -1; ctx.moveTo(X + sx * q, Y + sy * (q - e)); ctx.lineTo(X + sx * q, Y + sy * q); ctx.lineTo(X + sx * (q - e), Y + sy * q); }
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(9,15,22,.5)'; ctx.stroke(); ctx.lineWidth = 2; ctx.strokeStyle = c; ctx.stroke();
    }
  };
  // an event of the game (View.drawFx): a fighter's missile that hit or missed
  K.note = function (g, f, now) {
    const h = g.human; if (!f.aam || !h || (f.by !== h.id && f.p !== h.id)) return; const own = f.by === h.id;
    if (WORDS.length > 12) WORDS.shift(); WORDS.push({ x: f.tx, y: f.ty, t: now + (f.miss ? 500 : 900), s: f.miss ? 'verfehlt' : 'abgeschossen', c: f.miss ? '#e6edf5' : own ? '#7ee787' : '#ff7a68' });
  };
  function words(ctx, z, ox, oy, now) {
    for (let i = WORDS.length - 1; i >= 0; i--) {
      const w = WORDS[i], k = (now - w.t) / 2200; if (k >= 1 || k < -2) { WORDS.splice(i, 1); continue; } if (k < 0) continue;
      const x = (w.x + 0.5) * z + ox, y = (w.y + 0.5) * z + oy - 20 - 14 * k; ctx.globalAlpha = Math.min(1, 6 * k, 3 * (1 - k)); ctx.font = '700 14px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(9,15,22,.85)'; ctx.strokeText(w.s, x, y); ctx.fillStyle = w.c; ctx.fillText(w.s, x, y);
    }
    ctx.globalAlpha = 1;
  }
  // the supply of an attack (src/04l_angriff.js): a fine line from the track or city that feeds it to its front, and a ring
  // there (red the enemy's: worth a missile); struck: grey and broken, with the seconds until it comes through again.
  // Nothing while the odds make it matter little (at.dep -1)
  function feeds(ctx, g, s, z, ox, oy, cw, ch) {
    for (const at of s.list) {
      if (!at.active || at.cx === undefined) continue;
      if (!(at.dep >= 0)) {   // nothing feeds it any more: said at its front
        const X = (at.cx + 0.5) * z + ox, Y = (at.cy + 0.5) * z + oy; if (!(at.sk > 0.1) || z < 2.5 || X < 0 || Y < 0 || X > cw || Y > ch) continue;
        ctx.font = '700 12px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(9,15,22,.85)'; const t = 'keine Versorgung, −' + Math.round(at.sk * 25) + ' %'; ctx.strokeText(t, X, Y + 22); ctx.fillStyle = '#fff'; ctx.fillText(t, X, Y + 22); continue;
      }
      const x = (at.dep % g.W + 0.5) * z + ox, y = (((at.dep / g.W) | 0) + 0.5) * z + oy, X = (at.cx + 0.5) * z + ox, Y = (at.cy + 0.5) * z + oy;
      if (Math.max(x, X) < -30 || Math.max(y, Y) < -30 || Math.min(x, X) > cw + 30 || Math.min(y, Y) > ch + 30) continue;
      const cut = Math.max(0, (at.cutT || 0) - g.ticks), r = within(5 + z * 0.3, 6, 11), col = cut ? '#aab4bf' : s.inc ? '#ff6a55' : '#7ee787', d = Math.hypot(X - x, Y - y);
      if (d > r * 2.5) { ctx.beginPath(); ctx.moveTo(x + (X - x) / d * r, y + (Y - y) / d * r); ctx.lineTo(X, Y); ctx.setLineDash(cut ? [3, 9] : []); ctx.lineCap = 'round'; ctx.lineWidth = 4.5; ctx.strokeStyle = 'rgba(9,15,22,.45)'; ctx.stroke(); ctx.lineWidth = 2; ctx.strokeStyle = col; ctx.globalAlpha = 0.85; ctx.stroke(); ctx.globalAlpha = 1; ctx.setLineDash([]); }
      ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(9,15,22,.6)'; ctx.stroke(); ctx.lineWidth = 2.5; ctx.strokeStyle = col; ctx.stroke();
      if (cut) { ctx.beginPath(); ctx.moveTo(x - r, y - r); ctx.lineTo(x + r, y + r); ctx.moveTo(x + r, y - r); ctx.lineTo(x - r, y + r); ctx.lineWidth = 2.5; ctx.strokeStyle = s.inc ? '#7ee787' : '#ff6a55'; ctx.stroke(); }
      const weak = Math.round((at.sk || 0) * 25); if (z < 2.5 && !cut && !weak) continue;
      const t = cut ? 'Versorgung getroffen, ' + Math.ceil(cut / 10) + ' s' : weak > 3 ? 'Versorgung schwach, −' + weak + ' %' : 'Versorgung';
      ctx.font = '700 12px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(9,15,22,.85)'; ctx.strokeText(t, x, y + r + 11); ctx.fillStyle = '#fff'; ctx.fillText(t, x, y + r + 11);
    }
  }
  K.draw = function (ctx, g, z, ox, oy, cw, ch, now, dpr) {
    const h = g.human; K.hits.length = 0; if (!h || !h.alive || g.phase !== 'play') return;
    if (game !== g) { game = g; sides = new Map(); at0 = 0; }
    if (now - at0 > LOOK || now < at0) { at0 = now; gather(g, h, z, now); }
    const dt = within((now - last) / 1000, 0, 0.1); last = now; let n = 0, m = 0;
    words(ctx, z, ox, oy, now);
    if (g.eco) for (const s of sides.values()) if (s.live) feeds(ctx, g, s, z, ox, oy, cw, ch);
    for (const s of sides.values()) {
      const seen = arrows(ctx, s, h, z, ox, oy, cw, ch, now, dt, dpr); if (!s.live || !s.any) continue;
      // where the plate stands: the stretch it stood at, as long as that is well in the picture, else the one nearest the middle
      let b = null, bd = 1e18; for (const q of seen) { if (K.low && q[0] < K.low[0] + 40 && q[1] > K.low[1]) continue; if (q[0] < 30 || q[1] < 84 || q[0] > cw - 30 || q[1] > ch - 90) continue; const d = q[2] === s.at ? -1 : Math.hypot(q[0] - cw / 2, q[1] - ch / 2); if (d < bd) { bd = d; b = q; } }
      // a landing: the plate stands over the beach and not on the few tiles that are won (28.12.2026)
      const small = b && s.list.length === 1 && s.list[0].land !== undefined && s.list[0].front.size < 110;
      if (small) {
        let top = b[1]; for (const q of seen) top = Math.min(top, q[1]);
        const X = (s.bx + 0.5) * z + ox, Y = top - 14 - 1.5 * z, e = 1 - Math.exp(-dt * 4), fx = (X - ox) / z, fy = (Y - oy) / z;
        if (s.lx === undefined) { s.lx = fx; s.ly = fy; } else { s.lx += (fx - s.lx) * e; s.ly += (fy - s.ly) * e; }
        s.at = undefined; if (n++ < 8) sign(ctx, s, s.lx * z + ox, s.ly * z + oy, cw, ch, now, dpr, false); continue;
      }
      s.lx = undefined;
      if (b) { s.at = b[2]; if (n++ < 8) sign(ctx, s, b[0], b[1], cw, ch, now, dpr, false); continue; }
      s.at = undefined; if (!s.inc || m >= 4) continue;
      // outside: at the edge, where the line from the middle to it leaves the picture
      const x = (s.bx + 0.5) * z + ox, y = (s.by + 0.5) * z + oy, dx = x - cw / 2, dy = y - ch / 2, f = Math.min((cw / 2 - 26) / Math.max(1, Math.abs(dx)), (ch / 2 - 110) / Math.max(1, Math.abs(dy))); if (f >= 1) continue; m++;
      const X = cw / 2 + dx * f, Y = ch / 2 + dy * f, a = Math.atan2(dy, dx), c = Math.cos(a), q = Math.sin(a), r = sign(ctx, s, X, Y, cw, ch, now, dpr, true);
      // the pointer sits at the plate, on the side of the attack, and nods that way
      const W2 = r[2] / 2, H2 = r[3] / 2, l = Math.min(W2 / Math.max(1e-3, Math.abs(c)), H2 / Math.max(1e-3, Math.abs(q))) + 9 + 2.5 * Math.sin(now / 320), tx = r[0] + W2 + c * l, ty = r[1] + H2 + q * l;
      ctx.beginPath(); ctx.moveTo(tx + c * 13, ty + q * 13); ctx.lineTo(tx - c * 3 - q * 8, ty - q * 3 + c * 8); ctx.lineTo(tx - c * 3 + q * 8, ty - q * 3 - c * 8); ctx.closePath(); ctx.fillStyle = '#ff4a3a'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#fff'; ctx.stroke();
      K.hits.push([r[0] - 18, r[1] - 18, r[0] + r[2] + 18, r[1] + r[3] + 18, s.bx, s.by]);
    }
  };
  // a tap on a pointer at the edge: [x, y] in fields, or null
  K.hit = function (x, y) { for (const q of K.hits) if (x >= q[0] && y >= q[1] && x <= q[2] && y <= q[3]) return [q[4], q[5]]; return null; };
})();
