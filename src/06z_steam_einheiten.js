// Steam version only: everything that moves (ships, planes, missiles, vehicles, turrets, launchers) from the pictures
// rendered in 3D (tools/steam/einheiten.py). A unit has one sheet with its directions, each with the light from the upper
// left, and the same sheet with the parts in the owner's colour. src/06p_rework.js asks here first (`sprite`, `skin`,
// `W.pic`) and paints as before when a unit is not in the pack or not loaded yet. Display only.
(function () {
  'use strict';
  const G = globalThis.G, Z = G.Steam, O = G.Oben; if (!Z || !O) return;
  const E = Z.paket.einheiten || {}, DIR = 'paket/einheiten/', TAU = Math.PI * 2, SHEET = new Map(), KEPT = new Map(), LIMIT = 260e6, FULL = 10;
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
      s.full = q[0]; s.fown = q[1]; s.used = T; const l = Array.from(SHEET.values()).filter(function (v) { return v.full; }); if (l.length > FULL) { l.sort(function (a, b) { return a.used - b.used; }); const v = l[0]; v.full.close(); if (v.fown) v.fown.close(); v.full = v.fown = null; v.asked = false; }
    }).catch(function () { s.asked = false; });
  }
  // fetched one after the other in quiet moments, what is seen most first, so that nothing changes its look when it appears
  const FIRST = /^(war|trade|tank\d|boat|fighter|bomber|turret|ciws|bar)/, QUEUE = Object.keys(E).sort(function (a, b) { return FIRST.test(b) - FIRST.test(a); });
  function fetchOn() { while (QUEUE.length && SHEET.has(QUEUE[0])) QUEUE.shift(); if (!QUEUE.length) return; if (open < 2) sheet(QUEUE.shift()); setTimeout(fetchOn, 60); }
  setTimeout(fetchOn, 1500);

  // ---------------------------------------------------------------- one direction, in the colours of its owner
  const canvas = function (w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  function cut(im, f, k, w, h) { const c = canvas(w, h), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, f[0] * k, f[1] * k, f[2] * k, f[3] * k, 0, 0, w, h); return c; }
  function tint(cv, own, p) {
    const c = own.getContext('2d'), w = cv.width, h = cv.height, m = canvas(w, h), q = m.getContext('2d'), v = function (x) { return Math.min(255, Math.round(x * 1.35)); }; q.drawImage(own, 0, 0);
    c.globalCompositeOperation = 'multiply'; c.fillStyle = p ? 'rgb(' + v(p.r) + ',' + v(p.g) + ',' + v(p.b) + ')' : '#c8ccd2'; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'destination-in'; c.drawImage(m, 0, 0);
    const d = cv.getContext('2d'); d.drawImage(own, 0, 0);
  }
  // name towards a (0: to the right, clockwise on the screen), d device pixels per picture unit; arg 'full': standing by
  // itself, a ship with its turrets, a plane with its shadow on the ground. An entry as `sprite` gives it, with ox, oy: where
  // its upper left corner lies from the middle of the unit. null: the pack has none (or not yet)
  Z.unit = function (name, a, p, d, arg) {
    const alone = arg === 'full'; if (arg !== undefined && !alone) name += '/' + arg;
    if (!has(name)) return null; const e = E[name], s = sheet(name); if (!s.ok) return null;
    const i = ((Math.round(a / TAU * e.n) % e.n) + e.n) % e.n; let m = 0; while (m < 5 && e.k / (2 << m) >= d * 0.94) m++;
    T++; if (m === 0) { s.used = T; if (!s.full) whole(name, s); }
    const key = name + ':' + i + ':' + m + (alone ? 'F' : '') + (p ? ':' + p.r + ',' + p.g + ',' + p.b : ''), old = KEPT.get(key); if (old) { old.used = T; return old; }
    const big = m === 0 && !!s.full, k = big ? 1 : 0.5, f = e.fr[i], r = e.k / (1 << m), w = Math.max(1, Math.ceil(f[2] / (1 << m))), h = Math.max(1, Math.ceil(f[3] / (1 << m))), at = i / e.n * TAU;
    let cv = cut(big ? s.full : s.half, f, k, w, h); if (e.own) tint(cv, cut(big ? s.fown : s.own, f, k, w, h), p);
    if (alone) { const q = stand(name, e, cv, f, r, at, p, d); if (!q) return null; cv = q; }
    const n = { cv: cv, f: 1 << m, w: cv.width / r, h: cv.height / r, ox: f[4] / e.k, oy: f[5] / e.k, a: at, meta: null, used: T, seen: 0, bytes: cv.width * cv.height * 4, sh: null, steam: true };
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
    return '<svg class="mpic" width="' + w + '" height="' + w + '" viewBox="0 0 100 100"><filter id="' + id + '" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB"><feColorMatrix values="' + v(c.r) + ' 0 0 0 0 0 ' + v(c.g) + ' 0 0 0 0 0 ' + v(c.b) + ' 0 0 0 0 0 1 0"/></filter>' + im('.bild', '') + (e.own ? im('.bild.own', ' filter="url(#' + id + ')"') : '') + '</svg>';
  };
})();
