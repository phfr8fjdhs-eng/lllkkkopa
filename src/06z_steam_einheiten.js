// Steam version only: everything that moves (ships, planes, missiles, vehicles, turrets, launchers) from the pictures
// rendered in 3D (tools/steam/einheiten.py). A unit has one sheet with its directions, each with the light from the upper
// left, and the same sheet with the parts in the owner's colour. src/06p_rework.js asks here first (`sprite`, `skin`,
// `W.pic`) and paints as before when a unit is not in the pack or not loaded yet. Display only.
(function () {
  'use strict';
  const G = globalThis.G, Z = G.Steam, O = G.Oben; if (!Z || !O) return;
  const E = Z.paket.einheiten || {}, DIR = 'paket/einheiten/', TAU = Math.PI * 2, SHEET = new Map(), KEPT = new Map(), LIMIT = 260e6, FULL = 240e6;
  let T = 0, BYTES = 0, open = 0; const S = Z.unitStats = { made: 0, sheets: 0, mb: 0 };
  const has = function (n) { return Object.prototype.hasOwnProperty.call(E, n); };
  // its length in picture units (missiles have none in O.UNITS)
  Z.unitLen = function (name) { return has(name) ? E[name].l : 0; };

  // ---------------------------------------------------------------- the sheets: half as large they stay, whole only while needed
  function image(file) { return new Promise(function (ok, no) { const im = new Image(); im.onload = function () { im.decode ? im.decode().then(function () { ok(im); }, function () { ok(im); }) : ok(im); }; im.onerror = no; im.src = DIR + file; }); }
  function sheet(name) {
    let s = SHEET.get(name); if (s) return s;
    const e = E[name]; s = { ok: false, half: null, own: null, full: null, fown: null, asked: false, used: 0 }; SHEET.set(name, s); open++;
    const half = function (im) { return createImageBitmap(im, { resizeWidth: Math.max(1, e.w >> 1), resizeHeight: Math.max(1, e.h >> 1), resizeQuality: 'high' }); };
    Promise.all([image(e.f + '.webp'), e.own ? image(e.f + '.own.webp') : null]).then(function (q) { return Promise.all([half(q[0]), q[1] ? half(q[1]) : null]); }).then(function (q) { s.half = q[0]; s.own = q[1]; s.ok = true; open--; S.sheets++; }).catch(function (x) { open--; s.bad = true; console.warn('Steam: Einheit fehlt', name, x && x.message); });
    return s;
  }
  function whole(name, s) {            // the sheet at its full size, for the nearest zooms; the longest unused one goes
    if (s.asked) return; s.asked = true; const e = E[name];
    Promise.all([image(e.f + '.webp'), e.own ? image(e.f + '.own.webp') : null]).then(function (q) { return Promise.all([createImageBitmap(q[0]), q[1] ? createImageBitmap(q[1]) : null]); }).then(function (q) {
      s.full = q[0]; s.fown = q[1]; s.used = T; s.mem = e.w * e.h * (e.own ? 8 : 4); const l = Array.from(SHEET.values()).filter(function (v) { return v.full; }).sort(function (a, b) { return a.used - b.used; }); let m = 0; for (const v of l) m += v.mem; while (m > FULL && l.length > 2) { const v = l.shift(); m -= v.mem; v.full.close(); if (v.fown) v.fown.close(); v.full = v.fown = null; v.asked = false; }
    }).catch(function () { s.asked = false; });
  }
  // fetched one after the other in quiet moments, what is seen most first, so that nothing changes its look when it appears
  const FIRST = /^(war|trade|tank\d|boat|fighter|bomber|turret|ciws|bar)/, QUEUE = Object.keys(E).sort(function (a, b) { return FIRST.test(b) - FIRST.test(a); });
  function fetchOn() { while (QUEUE.length && SHEET.has(QUEUE[0])) QUEUE.shift(); if (!QUEUE.length) return; if (open < 2) sheet(QUEUE.shift()); setTimeout(fetchOn, 60); }
  setTimeout(fetchOn, 1500);

  // ---------------------------------------------------------------- one direction, in the colours of its owner
  const canvas = function (w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  function cut(im, f, k, w, h, light) { const c = canvas(w, h), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; if (light) x.filter = 'brightness(1.2) saturate(1.15)'; x.drawImage(im, f[0] * k, f[1] * k, f[2] * k, f[3] * k, 0, 0, w, h); return c; }
  function tint(cv, own, p) {
    const c = own.getContext('2d'), w = cv.width, h = cv.height, m = canvas(w, h), q = m.getContext('2d'), v = function (x) { return Math.min(255, Math.round(x * 1.35)); }; q.drawImage(own, 0, 0);
    c.globalCompositeOperation = 'multiply'; c.fillStyle = p ? 'rgb(' + v(p.r) + ',' + v(p.g) + ',' + v(p.b) + ')' : '#c8ccd2'; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'destination-in'; c.drawImage(m, 0, 0);
    const d = cv.getContext('2d'); d.drawImage(own, 0, 0);
  }
  const AFLOAT = /^(war|trade|tank\d|boat|turret)/;   // (a little lighter: grey ships on deep blue water sank into it)
  // name towards a (0: to the right, clockwise on the screen), d device pixels per picture unit; arg 'full': standing by
  // itself, a ship with its turrets, a plane with its shadow on the ground. An entry as `sprite` gives it, with ox, oy: where
  // its upper left corner lies from the middle of the unit. null: the pack has none (or not yet)
  Z.unit = function (name, a, p, d, arg) {
    const unit = name, alone = arg === 'full'; if (arg !== undefined && !alone) name += '/' + arg;
    if (!has(name)) return null; const e = E[name], s = sheet(name); if (!s.ok) return null;
    const i = ((Math.round(a / TAU * e.n) % e.n) + e.n) % e.n; let m = 0; while (m < 5 && e.k / (2 << m) >= d * 0.94) m++;
    T++; if (m === 0) { s.used = T; if (!s.full) whole(name, s); }
    const key = name + ':' + i + ':' + m + (alone ? 'F' : '') + (p ? ':' + p.r + ',' + p.g + ',' + p.b : ''), old = KEPT.get(key); if (old) { old.used = T; return old; }
    const big = m === 0 && !!s.full, k = big ? 1 : 0.5, f = e.fr[i], r = e.k / (1 << m), w = Math.max(1, Math.ceil(f[2] / (1 << m))), h = Math.max(1, Math.ceil(f[3] / (1 << m))), at = i / e.n * TAU;
    let cv = cut(big ? s.full : s.half, f, k, w, h, AFLOAT.test(name)); if (e.own) tint(cv, cut(big ? s.fown : s.own, f, k, w, h, AFLOAT.test(name)), p);
    if (alone) { const q = stand(name, e, cv, f, r, at, p, d); if (!q) return null; cv = q; }
    const n = { cv: cv, f: 1 << m, w: cv.width / r, h: cv.height / r, ox: f[4] / e.k, oy: f[5] / e.k, a: at, meta: null, used: T, seen: 0, bytes: cv.width * cv.height * 4, sh: null, steam: true, i: i, next: function (v) { return Z.unit(unit, (i + v) / e.n * TAU, p, d, arg); }, step: TAU / e.n };
    if (m === 0 && !s.full) return n;   // (still coarse: not kept, the fine one is on its way)
    KEPT.set(key, n); BYTES += n.bytes; S.made++; S.mb = Math.round(BYTES / 1e6);
    if (BYTES > LIMIT) { const l = Array.from(KEPT).sort(function (x, y) { return x[1].used - y[1].used; }); for (const q of l) { if (BYTES < LIMIT * 0.75) break; KEPT.delete(q[0]); BYTES -= q[1].bytes; } }
    return n;
  };
  function stand(name, e, cv, f, r, at, p, d) {
    const c = cv.getContext('2d');
    if (e.luft) {                      // a parked plane: its shadow close beside it
      const o = Math.max(1, Math.round(2.6 * r)), q = canvas(cv.width + o, cv.height + o), x = q.getContext('2d'); x.drawImage(cv, o, o); x.globalCompositeOperation = 'source-in'; x.fillStyle = 'rgba(14,20,34,.55)'; x.fillRect(0, 0, q.width, q.height); x.globalCompositeOperation = 'source-over'; x.drawImage(cv, 0, 0); return q;
    }
    for (const t of O.TURRETS[name] || []) {
      const u = Z.unit(t[3] === 3 ? 'turret3' : 'turret1', at + t[1], p, d); if (!u) return null; const X = (Math.cos(at) * t[0] - f[4] / e.k) * r, Y = (Math.sin(at) * t[0] - f[5] / e.k) * r;
      c.save(); c.translate(X, Y); c.rotate(at + t[1] - u.a); c.imageSmoothingQuality = 'high'; c.drawImage(u.cv, u.ox * r, u.oy * r, u.w * r, u.h * r); c.restore();
    }
    return cv;
  }
  // For everybody: unit `name` at (x, y) (CSS pixels), towards a, U CSS pixels per picture unit, in the colours of p (or
  // null). o: { sq: shortened along its axis, shadow: only its outline, dark }. false: not there (yet), paint something else
  Z.draw = function (ctx, name, x, y, a, U, p, dpr, o) {
    const e = Z.unit(name, a, p, U * dpr); if (!e) return false; let cv = e.cv; const sq = o && o.sq !== undefined ? o.sq : 1;
    if (o && o.shadow) { if (!e.dark) { const c = e.dark = canvas(cv.width, cv.height), q = c.getContext('2d'); q.drawImage(cv, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#0c1424'; q.fillRect(0, 0, c.width, c.height); } cv = e.dark; }
    ctx.save(); ctx.imageSmoothingEnabled = true; ctx.translate(x, y); ctx.rotate(a); if (sq < 1) ctx.scale(sq, 1); ctx.rotate(-e.a); ctx.drawImage(cv, e.ox * U, e.oy * U, e.w * U, e.h * U); ctx.restore(); return true;
  };
  // the hatch of a missile silo, r its radius: the shaft (gone: burnt out) and the lid on its way, open 0 to 1
  Z.silo = function (ctx, x, y, r, open, gone, U, p, dpr) {
    const u = U * r / 13.5, n = gone ? 'siloleer' : 'siloloch', v = open * open * (3 - 2 * open); if (!has(n) || !has('silodeckel')) return false; const a = Z.unit(n, 0, null, u * dpr), b = Z.unit('silodeckel', 0, p, u * dpr); if (!a || !b) return true;   // (on their way)
   
    return Z.draw(ctx, n, x, y, 0, u, null, dpr) && Z.draw(ctx, 'silodeckel', x + v * 12.8 * u, y, 0, u, p, dpr);
  };
  // an atom or hydrogen bomb let go by a bomber, l the length of a common one
  Z.big = function (ctx, x, y, c, s, l, dark, type) { const n = type === G.UT.HYDRO ? 'bombeh' : 'bombea'; return has(n) && Z.draw(ctx, n, x, y, Math.atan2(s, c), l * (n === 'bombeh' ? 1.5 : 1.2) / E[n].l, null, (Z.Fahrt && Z.Fahrt.dpr) || 1, { shadow: dark }); };
  // a lamp, a man on the deck: a small round body with its shadow, q its width on the screen
  Z.dot = function (ctx, x, y, q, col, dpr) {
    const r = q * 0.56; ctx.beginPath(); if (r * dpr > 0.9) { ctx.fillStyle = 'rgba(12,18,30,.38)'; ctx.arc(x + r * 0.7, y + r * 0.8, r, 0, TAU); ctx.fill(); ctx.beginPath(); }
    ctx.fillStyle = col; ctx.arc(x, y, r, 0, TAU); ctx.fill(); if (r * dpr > 1.5) { ctx.beginPath(); ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.arc(x - r * 0.28, y - r * 0.3, r * 0.42, 0, TAU); ctx.fill(); }
  };
  // a windsock on its mast at (x, y), w where the wind blows to, t seconds
  Z.sock = function (ctx, x, y, w, t, U) {
    const at = function (i) { const a = w + Math.sin(t * 5 - i) * 0.07 * i; return [x + Math.cos(a) * (1 + i * 1.75) * U, y + Math.sin(a) * (1 + i * 1.75) * U, a]; };
    for (const sh of [1, 0]) for (let i = 0; i < 5; i++) {
      const p = at(i), q = at(i + 1), o = sh ? 2.4 * U : 0, r0 = (1.65 - i * 0.19) * U, r1 = (1.65 - (i + 1) * 0.19) * U, c = -Math.sin(p[2]), s = Math.cos(p[2]), d = -Math.sin(q[2]), e = Math.cos(q[2]);
      ctx.beginPath(); ctx.moveTo(p[0] + c * r0 + o, p[1] + s * r0 + o); ctx.lineTo(q[0] + d * r1 + o, q[1] + e * r1 + o); ctx.lineTo(q[0] - d * r1 + o, q[1] - e * r1 + o); ctx.lineTo(p[0] - c * r0 + o, p[1] - s * r0 + o); ctx.closePath();
      if (sh) ctx.fillStyle = 'rgba(12,18,30,.32)'; else { const g = ctx.createLinearGradient(p[0] - r0 * 0.7, p[1] - r0 * 0.7, p[0] + r0 * 0.7, p[1] + r0 * 0.7), k = i % 2; g.addColorStop(0, k ? '#ffffff' : '#ff8a4c'); g.addColorStop(1, k ? '#a9aeb4' : '#a8380f'); ctx.fillStyle = g; } ctx.fill();
    }
  };
  // One that moves, standing at a between two of its pictures: both, each turned by what is left and weighed by how near it
  // is, added up on a canvas of their own. Without this light and shadow jumped by 11 degrees each time a ship on a bend
  // came to its next picture. false: small or straight on, the nearest one is enough
  let MIX = null, MX = null;
  Z.soft = function (ctx, e, x, y, U, dpr, a) {
    if (!e.next || Math.max(e.w, e.h) * U * dpr < 44) return false; let r = Math.atan2(Math.sin(a - e.a), Math.cos(a - e.a)); const w = Math.min(0.5, Math.abs(r) / e.step); if (w < 0.03) return false;
    const o = e.next(r > 0 ? 1 : -1); if (!o || !o.step) return false; const R = Math.ceil(1.05 * U * dpr * Math.max(Math.hypot(Math.max(-e.ox, e.ox + e.w), Math.max(-e.oy, e.oy + e.h)), Math.hypot(Math.max(-o.ox, o.ox + o.w), Math.max(-o.oy, o.oy + o.h)))) + 2; if (R > 1100) return false;
    if (!MIX || MIX.width < 2 * R) { MIX = canvas(2 * R + 64, 2 * R + 64); MX = MIX.getContext('2d'); } const c = MX, k = U * dpr; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, 2 * R, 2 * R); c.imageSmoothingEnabled = true;
    const put = function (q, al) { const s = a - q.a, co = Math.cos(s), si = Math.sin(s); c.globalAlpha = al; c.setTransform(co, si, -si, co, R, R); c.drawImage(q.cv, q.ox * k, q.oy * k, q.w * k, q.h * k); };
    put(e, 1 - w); c.globalCompositeOperation = 'lighter'; put(o, w); ctx.imageSmoothingEnabled = true; ctx.drawImage(MIX, 0, 0, 2 * R, 2 * R, x - R / dpr, y - R / dpr, 2 * R / dpr, 2 * R / dpr); return true;
  };
  // the soft line of foam around a hull lying in the water: its outline (not its shadow) grown by a few units, white, blurred
  Z.rim = function (e) {
    if (e.rim) return e.rim; const r = e.cv.width / e.w, q = Math.max(2, Math.round(7 * r)), k = Math.min(1, 220 / e.cv.width), w = Math.ceil((e.cv.width + 2 * q) * k), h = Math.ceil((e.cv.height + 2 * q) * k), a = canvas(w, h), x = a.getContext('2d'), c = canvas(w, h), y = c.getContext('2d');
    x.imageSmoothingQuality = 'high'; x.drawImage(e.cv, q * k, q * k, e.cv.width * k, e.cv.height * k); x.globalCompositeOperation = 'destination-in'; for (let i = 0; i < 3; i++) x.drawImage(a, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#e4f4f6'; x.fillRect(0, 0, w, h);
    y.filter = 'blur(' + Math.max(0.6, 1.5 * r * k).toFixed(2) + 'px)'; const d = 1.5 * r * k; for (let i = 0; i < 8; i++) y.drawImage(a, Math.cos(i * 0.785) * d, Math.sin(i * 0.785) * d); y.filter = 'blur(' + Math.max(1, 3.4 * r * k).toFixed(2) + 'px)'; y.globalAlpha = 0.5; y.drawImage(a, 0, 0);
    return (e.rim = { cv: c, w: w / k / r, h: h / k / r, ox: e.ox - q / r, oy: e.oy - q / r, a: e.a });
  };
  // where the name of p stands so that it covers no building: p.nmOx, p.nmOy (fields) glide to the nearest free place in its
  // own land, p.nmDim (0 to 1) fades it where there is none. Looked for twice a second, half its width hw and its size fs in
  // CSS pixels, its place without it (x, y), u CSS pixels per art pixel
  const WIDE = new Map();
  function sizeOf(kind, s) { const k = kind + '/' + s + '/'; let v = WIDE.get(k); if (v === undefined) { v = null; const B = Z.paket.bilder; for (const n in B) if (n.startsWith(k)) { v = [B[n].w, B[n].h]; break; } WIDE.set(k, v); } return v; }
  Z.nameFree = function (g, p, hw, fs, x, y, z, ox, oy, u, dt) {
    const now = performance.now(), U = u / O.SP; if (p.nmOx === undefined) { p.nmOx = p.nmOy = p.nmTx = p.nmTy = p.nmDim = p.nmTd = 0; p.nmTn = 0; }
    if (now > p.nmTn) {
      p.nmTn = now + 450 + p.id % 7 * 20; const L = [], hh = fs * 1.05;
      for (const b of p.units) { if (!G.isStruct(b.type) || !b.active) continue; const X = (b.x + 0.5) * z + ox, Y = (b.y + 0.5) * z + oy; if (Math.abs(X - x) > 900 || Math.abs(Y - y) > 700) continue; const kind = G.PixDraw.kindOf(b); if (!kind) continue; const q = sizeOf(kind, kind === 'city' ? G.pixStage(b) : O.stage(b.level)) || [90, 90]; L.push(X, Y, q[0] / 2 * U * 0.9, q[1] / 2 * U * 0.9); }
      const free = function (dx, dy) { const X = x + dx, Y = y + dy; for (let i = 0; i < L.length; i += 4) if (Math.abs(X - L[i]) < hw + L[i + 2] + 4 && Math.abs(Y - L[i + 1]) < hh + L[i + 3] + 3) return false; if (!dx && !dy) return true; const tx = Math.floor((X - ox) / z), ty = Math.floor((Y - oy) / z); return tx >= 0 && ty >= 0 && tx < g.W && ty < g.H && g.owner[ty * g.W + tx] === p.id; };
      if (free(0, 0)) { p.nmTx = p.nmTy = p.nmTd = 0; } else if (!((p.nmTx || p.nmTy) && free(p.nmTx * z, p.nmTy * z))) {
        let bd = Infinity, bx = 0, by = 0; for (let j = -16; j <= 16; j++) for (let i = -6; i <= 6; i++) { const dx = i * hw * 0.45, dy = j * fs * 0.8, d = Math.hypot(dx, dy * 1.2); if (d < bd && d < 340 && free(dx, dy)) { bd = d; bx = dx; by = dy; } }
        p.nmTd = bd < Infinity ? 0 : 1; p.nmTx = bx / z; p.nmTy = by / z;
      }
    }
    const k = 1 - Math.exp(-dt / 200); p.nmOx += (p.nmTx - p.nmOx) * k; p.nmOy += (p.nmTy - p.nmOy) * k; p.nmDim += (p.nmTd - p.nmDim) * k;
  };
  // a soft light, added to what is there: hot white in its middle, then its colour
  const GLOW = new Map();
  function glow(ctx, x, y, r, al, col) { let v = GLOW.get(col); if (!v) { GLOW.set(col, v = canvas(64, 64)); const c = v.getContext('2d'), g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,250,232,1)'); g.addColorStop(0.16, 'rgba(' + col + ',.85)'); g.addColorStop(0.45, 'rgba(' + col + ',.26)'); g.addColorStop(1, 'rgba(' + col + ',0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); } const g0 = ctx.globalAlpha, m = ctx.globalCompositeOperation; ctx.globalAlpha = g0 * Math.min(1, al); ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(v, x - r, y - r, 2 * r, 2 * r); ctx.globalAlpha = g0; ctx.globalCompositeOperation = m; }
  const nz = function (a, b) { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
  // the stream of a close-in gun at (x, y) towards b, L long (CSS pixels), al its strength: glowing rounds with a tail, each a
  // little off, the flash at the barrels with its light on the deck, sparks where they strike
  Z.stream = function (ctx, x, y, b, L, al, U, now) {
    const g0 = ctx.globalAlpha, m0 = ctx.globalCompositeOperation, c = Math.cos(b), s = Math.sin(b), q = Math.max(1, U * 0.62), m = Math.max(5, Math.min(16, Math.round(L / (15 * U)))), a0 = 7 * U, tail = Math.min(L * 0.3, 15 * U); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; ctx.globalAlpha = g0 * al;
    for (let k = 0; k < m; k++) {
      const t = now / 520 + k / m, n = Math.floor(t), f = t - n, r1 = a0 + f * (L - a0), r0 = Math.max(a0, r1 - tail), w = (nz(k, n) - 0.5) * 0.028 + Math.sin(now / 90) * 0.006, dx = c - s * w, dy = s + c * w, X0 = x + dx * r0, Y0 = y + dy * r0, X1 = x + dx * r1, Y1 = y + dy * r1; if (r1 - r0 < 0.5) continue;
      for (const v of [[5.2, '255,110,30', 0.16], [2.5, '255,170,70', 0.42], [1, '255,246,214', 1]]) { const g = ctx.createLinearGradient(X0, Y0, X1, Y1); g.addColorStop(0, 'rgba(' + v[1] + ',0)'); g.addColorStop(1, 'rgba(' + v[1] + ',' + v[2] + ')'); ctx.strokeStyle = g; ctx.lineWidth = v[0] * q; ctx.beginPath(); ctx.moveTo(X0, Y0); ctx.lineTo(X1, Y1); ctx.stroke(); }
      glow(ctx, X1, Y1, 4.5 * q, 0.7, '255,176,80');
    }
    const fl = nz(Math.floor(now / 34), 5), mx = x + c * a0, my = y + s * a0; glow(ctx, mx, my, (9 + 7 * fl) * U, 0.55 + 0.45 * fl, '255,150,50'); for (let k = -1; k < 2; k++) { const w = b + k * 0.42, l = (k ? 4 : 8) * (0.6 + 0.7 * fl) * U, ex = mx + Math.cos(w) * l, ey = my + Math.sin(w) * l, g = ctx.createLinearGradient(mx, my, ex, ey); g.addColorStop(0, 'rgba(255,240,200,.95)'); g.addColorStop(1, 'rgba(255,140,40,0)'); ctx.strokeStyle = g; ctx.lineWidth = (k ? 1 : 1.7) * U; ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(ex, ey); ctx.stroke(); }
    for (let k = 0; k < 4; k++) { const t = now / 210 + k / 4, n = Math.floor(t), f = t - n, hx = x + c * L + (nz(n, k) - 0.5) * 9 * U, hy = y + s * L + (nz(n, k + 9) - 0.5) * 9 * U; glow(ctx, hx, hy, (2 + 4 * f) * U, (1 - f) * 0.9, '255,160,60'); }
    ctx.globalCompositeOperation = m0; ctx.globalAlpha = g0; ctx.lineCap = 'butt';
  };
  // the rotor of a helicopter at (x, y), v 0 to 1 how fast it turns, e its height 0 to 1, D the width of the rotor (CSS
  // pixels), blades(a): draws its picture turned to a. At speed the blades melt into a disc with the light running round on it
  const DISC = [];
  Z.rotor = function (ctx, x, y, v, D, now, blades) {
    const g0 = ctx.globalAlpha, a = now / 46; if (v <= 0) { blades(0.4); return; } if (v < 1) { ctx.globalAlpha = g0 * (1 - v * 0.8); blades(0.4 + v * v * now / 60); }
    for (let i = 0; i < 4; i++) { ctx.globalAlpha = g0 * v * (0.26 - i * 0.055); blades(a - i * 0.13); }
    if (!DISC[0]) { const c = DISC[0] = canvas(128, 128), q = c.getContext('2d'), g = q.createRadialGradient(64, 64, 6, 64, 64, 63); g.addColorStop(0, 'rgba(28,32,38,.10)'); g.addColorStop(0.7, 'rgba(28,32,38,.24)'); g.addColorStop(0.93, 'rgba(30,34,40,.34)'); g.addColorStop(1, 'rgba(30,34,40,0)'); q.fillStyle = g; q.fillRect(0, 0, 128, 128); const h = q.createConicGradient(0, 64, 64); for (let k = 0; k <= 8; k++) h.addColorStop(k / 8, 'rgba(226,234,242,' + (k % 4 === 2 ? 0.55 : 0) + ')'); q.globalCompositeOperation = 'source-atop'; q.fillStyle = h; q.fillRect(0, 0, 128, 128); }
    ctx.globalAlpha = g0 * v * 0.9; ctx.save(); ctx.translate(x, y); ctx.rotate(-0.8 + Math.sin(now / 300) * 0.12); ctx.drawImage(DISC[0], -D / 2, -D / 2, D, D); ctx.restore(); ctx.globalAlpha = g0;
  };
  // the dust its wind drives outwards over the ground, al its strength, in front of which it then is drawn
  let DUST = null;
  Z.dust = function (ctx, x, y, D, al, now) {
    if (al <= 0.02) return; if (!DUST) { DUST = canvas(64, 64); const c = DUST.getContext('2d'); for (let i = 0; i < 12; i++) { const a = i * 2.4, r = i ? 6 + i % 4 * 3 : 0, X = 32 + Math.cos(a) * r, Y = 32 + Math.sin(a) * r, q = i ? 15 : 24, g = c.createRadialGradient(X, Y, 0, X, Y, q); g.addColorStop(0, 'rgba(' + (Math.cos(a) + Math.sin(a) < 0 ? '226,214,188' : '178,164,138') + ',.42)'); g.addColorStop(1, 'rgba(200,186,158,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); } } const g0 = ctx.globalAlpha;
    for (let k = 0; k < 36; k++) { const t = now / 1150 + k / 36 * 5, n = Math.floor(t), f = t - n, a = k * 2.399 + nz(k, n) * 0.9, r = D * (0.3 + 0.62 * f * (2 - f)); ctx.globalAlpha = g0 * al * 0.55 * Math.sin(Math.PI * f); ctx.drawImage(DUST, x + Math.cos(a) * r - D * (0.16 + 0.2 * f), y + Math.sin(a) * r - D * (0.16 + 0.2 * f), D * (0.32 + 0.4 * f), D * (0.32 + 0.4 * f)); }
    ctx.globalAlpha = g0;
  };
  // a puff of steam (0), smoke (1, 2) or fire (3), r its radius on the screen: soft, lit from the upper left
  const PUFF = [], TONE = [[[255, 255, 255], [176, 188, 202]], [[206, 206, 208], [118, 118, 126]], [[122, 118, 124], [46, 44, 50]], [[255, 236, 170], [220, 90, 34]]];
  Z.puff = function (ctx, x, y, r, k) {
    let v = PUFF[k]; if (!v) {
      v = PUFF[k] = canvas(96, 96); const c = v.getContext('2d'), blob = function (bx, by, br, q, al) { const g = c.createRadialGradient(bx - br * 0.25, by - br * 0.25, 0, bx, by, br); g.addColorStop(0, 'rgba(' + q + ',' + al + ')'); g.addColorStop(0.55, 'rgba(' + q + ',' + al * 0.55 + ')'); g.addColorStop(1, 'rgba(' + q + ',0)'); c.fillStyle = g; c.fillRect(0, 0, 96, 96); };
      blob(50, 50, 44, TONE[k][1], 0.75); for (let i = 0; i < 9; i++) { const a = i * 2.4, q = 8 + i % 3 * 7; blob(47 + Math.cos(a) * q, 47 + Math.sin(a) * q, 15 + i % 4 * 3, Math.cos(a) + Math.sin(a) < 0.2 ? TONE[k][0] : TONE[k][1], 0.6); }
    }
    r *= 1.35; ctx.imageSmoothingEnabled = true; ctx.drawImage(v, x - r, y - r, 2 * r, 2 * r);
  };
  // its anchors for effects, in picture units from its middle, x ahead, y to its right: { bug, schraube, schlot, duese }, each
  // a list of [x, y]; null: not in the pack
  Z.unitAt = function (name) { return has(name) ? E[name].anker || null : null; };
  // the picture of a model for the windows of the game: no pixels are read back (the page may lie in a file), an SVG tints it
  Z.unitPic = function (name, p, w) {
    if (!has(name) || !E[name].bild) return ''; const e = E[name], v = function (x) { return (x * 1.35 / 255).toFixed(3); }, id = p ? 'su' + ((p.r << 16) | (p.g << 8) | p.b).toString(16) : 'su0', c = p || { r: 150, g: 154, b: 160 }, im = function (n, x) { return '<image href="' + DIR + e.f + n + '.webp" width="100" height="100"' + x + '/>'; };
    return '<svg class="mpic st3" width="' + w + '" height="' + w + '" viewBox="0 0 100 100"><filter id="' + id + '" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB"><feColorMatrix values="' + v(c.r) + ' 0 0 0 0 0 ' + v(c.g) + ' 0 0 0 0 0 ' + v(c.b) + ' 0 0 0 0 0 1 0"/></filter>' + im('.bild', '') + (e.own ? im('.bild.own', ' filter="url(#' + id + ')"') : '') + '</svg>';
  };
  // ... of what a button orders: unit type t, model mk (planes), class c (ships); '' : none, the sign stays
  Z.orderPic = function (t, mk, c, p, w) {
    const U = G.UT, n = t === U.WARSHIP ? O.model('war' + (c || 0), mk || 1) : t === U.FIGHTER ? 'fighter' + (mk || 1) : t === U.BOMBER ? 'bomber' + (mk || 1) : t === U.STEALTH ? 'stealth' + (mk || 1) : t === U.CAS ? 'cas' : t === U.ATOM ? 'waffe-atom' : t === U.HYDRO ? 'waffe-wasserstoff' : t === U.CRUISE ? 'waffe-marsch' : t === U.SRBM ? 'waffe-srbm' : t === U.MIRV ? 'waffe-mirv' : '';
    return n ? Z.unitPic(n, p, w) : '';
  };
  // ... of a line of research that is about a weapon or a plane (src/07f_baum.js), step by step
  const LINE = { erdk: ['cas'], aam: ['waffe-luft'], agm: ['waffe-marsch'], asm: ['waffe-schiffs'], torp: ['waffe-torpedo'], ubk: ['waffe-marsch'], ubatom: ['waffe-slbm'], seel: ['waffe-schiffs'], awacs: ['recon'], aegis: ['waffe-sam1'], cruise: ['waffe-marsch'], srbm: ['waffe-srbm'], atom: ['waffe-atom', 'waffe-atom', 'waffe-wasserstoff', 'waffe-mirv'], flak: ['waffe-sam0'], abm: ['waffe-sam2'] };
  Z.linePic = function (id, mk, p, w) { const l = LINE[id]; return l ? Z.unitPic(l[Math.min(mk, l.length) - 1], p, w) : ''; };
})();
