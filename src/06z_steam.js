// Steam version only (python3 tools/build.py steam, doku/plan-12-3d-steam.md): the pictures rendered in 3D
// (tools/steam/) instead of the painted ones. The pack lies beside the page (paket/paket.js: G.STEAM_PAKET, and the
// pictures); what is missing there stays as in the pixel version, so the game can always be played. Display only.
//
// A picture has two layers: the colour with the shadow in its alpha, and the parts in the owner's colour (grey, alpha:
// how much). They are put together once per owner and size on a canvas and kept.
(function () {
  'use strict';
  const G = globalThis.G, PK = globalThis.STEAM_PAKET || { bilder: {} }, B = PK.bilder, DIR = 'paket/';
  const Z = G.Steam = { paket: PK, stats: { bytes: 0, made: 0, open: 0 } }, IMG = new Map(), KEPT = new Map(), LIMIT = 900e6;
  let T = 0;
  // how many variants of a picture there are, by its name without the variant
  const VAR = new Map(); for (const n in B) { const m = /^(.*)#\d+$/.exec(n); if (m) VAR.set(m[1], (VAR.get(m[1]) || 0) + 1); }
  Z.has = function (name) { return VAR.has(name); };
  // the picture of a place: the best name that is in the pack (its land, its product, its side), its variant by the seed
  Z.nameOf = function (kind, s, o) {
    if (kind === 'cloak') s = 0;   // (one picture for all levels)
    const seed = Math.abs(o.seed | 0), t = o.type | 0, tails = kind === 'port' ? ['d' + (o.dir | 0)] : kind === 'factory' && o.made ? ['m' + o.made, ''] : [''];
    const find = function (q, e) { for (const ty of t ? [t, 0] : [0]) { const n = kind + '/' + q + '/' + ty + (e ? '/' + e : ''), v = VAR.get(n); if (v) return n + '#' + seed % v; } return null; };
    for (const e of tails) {
      let n = find(s, e); if (n) return n;
      if (e && kind === 'factory') for (let d = 1; d < 10 && !n; d++) n = (s >= d && find(s - d, e)) || (d < 3 && find(s + d, e)) || null;   // (a product has pictures of some stages only: the next one below)
      if (n) return n;
    }
    return null;
  };
  // an image of the pack, null until it is there
  Z.image = function (file) {
    let e = IMG.get(file); if (e) return e.ok ? e.im : null;
    e = { im: new Image(), ok: false }; IMG.set(file, e); Z.stats.open++;
    e.im.onload = function () { const done = function () { e.ok = true; Z.stats.open--; }; if (e.im.decode) e.im.decode().then(done, done); else done(); };
    e.im.onerror = function () { e.bad = true; Z.stats.open--; console.warn('Steam: Bild fehlt', file); };
    e.im.src = DIR + file; return null;
  };
  // colour and owner's layer on one canvas, f times smaller; p: { r, g, b } or null
  Z.mix = function (im, own, p, w, h) {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(im, 0, 0, w, h);
    if (own) {
      const q = document.createElement('canvas'); q.width = w; q.height = h; const d = q.getContext('2d'); d.imageSmoothingQuality = 'high'; d.drawImage(own, 0, 0, w, h);
      const k = 1.35, f = function (v) { return Math.min(255, Math.round(v * k)); };
      d.globalCompositeOperation = 'multiply'; d.fillStyle = p ? 'rgb(' + f(p.r) + ',' + f(p.g) + ',' + f(p.b) + ')' : '#c8ccd2'; d.fillRect(0, 0, w, h);
      d.globalCompositeOperation = 'destination-in'; d.drawImage(own, 0, 0, w, h); c.drawImage(q, 0, 0);
    }
    return cv;
  };
  // until a picture is loaded: itself, 48 px wide and soft (it comes with the index); null while even that is being read
  const TINY = PK.klein || {}, SMALL = new Map();
  Z.klein = function (name, b) {
    let e = SMALL.get(name); if (e) return e.cv ? e : null; if (!TINY[name]) return null;
    e = { cv: null, f: 1, w: b.w, h: b.h, meta: null, used: 0, seen: 0, bytes: 0, sh: null, steam: true, tiny: true }; SMALL.set(name, e); const im = new Image();
    im.onload = function () { const q = 5, c = document.createElement('canvas'); c.width = im.width * q; c.height = im.height * q; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.filter = 'blur(2.2px)'; x.drawImage(im, 0, 0, c.width, c.height); e.cv = c; }; im.src = 'data:image/webp;base64,' + TINY[name]; return null;
  };
  { const L = Object.keys(TINY); (function some() { for (let i = 0; i < 40 && L.length; i++) { const n = L.pop(); if (B[n]) Z.klein(n, B[n]); } if (L.length) setTimeout(some, 16); })(); }
  // what a player builds first is fetched in quiet moments, one picture after the other, before it is asked for
  setTimeout(function () {
    const L = Object.keys(B).filter(function (n) { const m = /^(city|factory|port|defense|silo|sam\d?|airfield|radar|site)\/([0-3])\/0(\/d0)?#[01]$/.exec(n); return !!m; }).sort(function (a, c) { return (+a.split('/')[1]) - (+c.split('/')[1]); });
    (function next() { while (L.length && Z.stats.open < 2) { const n = L.shift(); Z.image(B[n].f + '.webp'); if (B[n].own) Z.image(B[n].f + '.own.webp'); } if (L.length) setTimeout(next, 120); })();
  }, 4000);
  // Lawns, trees and the grass round a picture in the colours of its land: dry in the desert (1), under snow in the north (2).
  // Done with filters, never by reading the pixels (a picture from a file must not be read): how green a point is becomes the
  // cover of a new colour that keeps its light; snow lies thin on roofs too.
  const CLIM = { 1: [[1.55, 0.1], [1.25, 0.06], [0.82, 0.02], 11, -0.05], 2: [[0.85, 0.5], [0.87, 0.53], [0.9, 0.57], 13, -0.02] }; let svg = null;
  function climate(cv, t) {
    const q = CLIM[t]; if (!q) return cv; const c = cv.getContext('2d'), w = cv.width, h = cv.height;
    if (!svg) {
      const row = function (k) { return (0.3 * k[0]) + ' ' + (0.59 * k[0]) + ' ' + (0.11 * k[0]) + ' 0 ' + k[1]; }; svg = document.createElement('div'); svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden'; let x = '<svg width="0" height="0">';
      for (const k in CLIM) { const m = CLIM[k]; x += '<filter id="steamLand' + k + '" color-interpolation-filters="sRGB" x="0" y="0" width="1" height="1"><feColorMatrix type="matrix" values="' + row(m[0]) + ' ' + row(m[1]) + ' ' + row(m[2]) + ' ' + (-0.56 * m[3]) + ' ' + m[3] + ' ' + (-0.86 * m[3]) + ' 0.05 ' + (m[4] - 0.05) + '"/></filter>'; }
      svg.innerHTML = x + '</svg>'; document.body.appendChild(svg);
    }
    const d = document.createElement('canvas'); d.width = w; d.height = h; const e = d.getContext('2d'); e.filter = 'url(#steamLand' + t + ')'; e.drawImage(cv, 0, 0); e.filter = 'none';
    c.globalCompositeOperation = 'source-atop'; c.drawImage(d, 0, 0);
    if (t === 2) {   // a dusting: patches, more of it where several overlap
      let s = (w * 31 + h * 17) | 0; const rnd = function () { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; return s / 0x7fffffff; }; c.fillStyle = 'rgba(232,240,250,.13)'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 70; i++) { const x = rnd() * w, y = rnd() * h, r = (0.03 + 0.07 * rnd()) * w, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(238,244,252,.34)'); g.addColorStop(1, 'rgba(238,244,252,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); }
    }
    c.globalCompositeOperation = 'source-over'; return cv;
  }
  // an entry as 06p_rework.js keeps them ({ cv, f, w, h, meta }), null: not in the pack or not loaded yet. d: device pixels per picture pixel
  Z.entry = function (name, p, lv, ready, land) {   // land: 1 desert, 2 snow, for a picture made for green land
    const b = name && B[name]; if (!b) return null;
    const key = name + '/' + lv + '/' + (p ? p.r + ',' + p.g + ',' + p.b : '') + (land ? '/L' + land : ''), e = KEPT.get(key); T++;
    if (e) { e.used = T; return e; }
    const im = Z.image(b.f + '.webp'), own = b.own ? Z.image(b.f + '.own.webp') : null; if (!im || (b.own && !own)) return Z.klein(name, b);
    const k = b.k / (1 << Math.max(0, lv)), w = Math.max(1, Math.round(b.w * k)), h = Math.max(1, Math.round(b.h * k));
    if (b.meta && !b.done) { b.done = true; if (ready) ready(b.meta); }
    const n = { cv: climate(Z.mix(im, own, p, w, h), land | 0), f: 1 << Math.max(0, lv), w: b.w, h: b.h, meta: b.meta || null, used: T, seen: 0, bytes: w * h * 4, sh: null, steam: true };
    KEPT.set(key, n); Z.stats.bytes += n.bytes; Z.stats.made++;
    if (Z.stats.bytes > LIMIT) { const l = Array.from(KEPT).sort(function (a, c) { return a[1].used - c[1].used; }); for (const q of l) { if (Z.stats.bytes < LIMIT * 0.8) break; KEPT.delete(q[0]); Z.stats.bytes -= q[1].bytes; } }
    return n;
  };
  // for `place` in src/06p_rework.js; undefined: the pack has none, null: it is being loaded
  Z.place = function (kind, s, o, p, lv, ready) { const n = Z.nameOf(kind, s, o); if (!n) return undefined; if (o.type < 0) return Z.klein(n, B[n]); const land = o.type && n.split('/')[2].split('#')[0] === '0' ? o.type : 0, e = Z.entry(n, p, lv, ready, land); return e && !e.tiny && o.ruin && Z.ruinOf ? ruined(n, e, o.ruin, p, lv, kind === 'city', land) : e; };
  // the same place just hit (src/06z_steam_ruine.js), made once from its picture and kept with the others
  function ruined(name, e, grade, p, lv, town, land) {
    const key = name + '.r' + grade + '/' + lv + '/' + (p ? p.r + ',' + p.g + ',' + p.b : '') + '/L' + land; let n = KEPT.get(key); if (n) { n.used = T; return n; } let seed = grade; for (let i = 0; i < name.length; i++) seed = (seed * 31 + name.charCodeAt(i)) % 99991;
    n = Object.assign({}, e, { cv: Z.ruinOf(e.cv, B[name], grade, seed, town), sh: null, used: T }); KEPT.set(key, n); Z.stats.bytes += n.bytes; return n;
  }
})();
