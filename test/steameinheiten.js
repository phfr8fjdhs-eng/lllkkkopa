// Every ship, plane and vehicle of the Steam version on one sheet of blue, drawn by the game's own functions (turrets, radar,
// close-in guns, what is mounted), without waiting for a landscape. A few seconds.
//   python3 tools/build.py steam && node test/steameinheiten.js <bild.png> [schiffe|flug|klein] [zoom, device px per art px: 16] [Grad]
//   ZIEL=1: with an enemy abeam, FIT=luft
const { chromium } = (function () { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path'), E = process.env, out = process.argv[2], was = process.argv[3] || 'schiffe', zoom = +(process.argv[4] || 16), grad = +(process.argv[5] || 0);
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'] }), p = await b.newPage({ viewport: { width: 1600, height: 900 } }), bad = [];
  p.on('pageerror', (e) => bad.push(e.stack || e.message)); p.on('console', (m) => { if (m.type() === 'error' || /Steam/.test(m.text())) bad.push(m.text()); });
  await p.goto('file://' + path.resolve(E.HTML || path.join(__dirname, '../app/spiel/steam.html')) + '?worker=0'); await p.waitForFunction(() => globalThis.G && G.Steam && G.Steam.unit && G.Rework, null, { timeout: 60000 });
  const n = await p.evaluate(async ([was, zoom, grad, ziel, fit]) => {
    G.Rework.model = 1; const UT = G.UT, W = G.Rework, O = G.Oben, zz = zoom * 6, me = { r: 60, g: 130, b: 230, id: 1, flag: '' }, wer = { r: 220, g: 70, b: 50, id: 2, flag: '' }, a = grad * Math.PI / 180, g = { eco: {}, S: 1, W: 1000, ticks: 1000, players: [me, wer], fieldMk: function () { return 3; }, structAt: new Map(), human: me };
    const c = document.createElement('canvas'), L = []; document.body.appendChild(c); c.style.cssText = 'position:fixed;left:0;top:0;z-index:99999'; c.id = 'blatt';
    if (was === 'schiffe') { for (const e of [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [1, 1], [1, 2], [1, 3], [1, 4], [1, 5], [2, 1], [2, 2], [2, 3], [2, 4], [3, 1], [3, 2], [3, 3], [4, 1], [5, 1]]) L.push({ t: 'war' + e[0] + ' mk' + e[1], u: { type: UT.WARSHIP, cls: e[0], mk: e[1], fit: e[0] === 0 ? fit : '', air: e[0] === 3 ? { [UT.FIGHTER]: 5 } : null, hp: 1000 } }); for (const k of [0, 1, 2]) { L.push({ t: 'trade' + k, u: { type: UT.TRADE, kind: k } }); L.push({ t: 'tank' + k, u: { type: UT.TRADE, kind: k, good: 'oel' } }); } L.push({ t: 'boat', u: { type: UT.TRANSPORT } }); }
    else for (const k of Object.keys(G.STEAM_PAKET ? G.STEAM_PAKET.einheiten : STEAM_PAKET.einheiten).filter(function (k) { const f = /^(fighter|bomber|stealth|recon|cargo|cas|jet|heli|rotor)/.test(k); return was === 'flug' ? f : !f && !/^(war|trade|tank\d|boat|waffe)/.test(k); })) L.push({ t: k });
    const cw = was === 'klein' ? 150 : 24 * zoom * 0.25 * 6.4, ch = was === 'klein' ? 150 : was === 'flug' ? cw : Math.max(24 * zoom * 0.25 * 1.75, Math.abs(Math.sin(a)) * cw), nx = Math.max(1, Math.floor(1590 / cw)); c.width = 1600; c.height = Math.ceil(L.length / nx) * ch; const ctx = c.getContext('2d');
    const draw = function (now) {
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = was === 'klein' ? '#7d8a5a' : '#2f5a73'; ctx.fillRect(0, 0, c.width, c.height); let ok = 0;
      L.forEach(function (e, i) {
        const x = (i % nx + 0.5) * cw, y = (Math.floor(i / nx) + 0.5) * ch, U = zoom / 4;
        if (e.u) { const u = e.u; u.owner = me; u.id = i + 1; u.x = u.vx = u.y = u.vy = 100; u.va = a; if (ziel) u.target = { active: true, type: UT.WARSHIP, x: 104, y: 112, vx: 104, vy: 112, owner: wer }; W.ship(ctx, g, u, x, y, a, zoom * (G.PixWorld.K ? 6 : 6), 1, now); }
        else { const s = G.Steam.unit(e.t.replace(/\/.*/, ''), a, me, U, /\//.test(e.t) ? e.t.replace(/.*\//, '') : was === 'flug' && !/heli|rotor|jet/.test(e.t) ? 'full' : undefined); if (s) { ctx.imageSmoothingEnabled = true; const q = was === 'klein' && Math.max(s.w, s.h) * U > 140 ? 140 / Math.max(s.w, s.h) / U : 1; ctx.drawImage(s.cv, x + s.ox * U * q, y + s.oy * U * q, s.w * U * q, s.h * U * q); ok++; } }
        ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.font = '12px sans-serif'; ctx.fillStyle = '#fff'; ctx.fillText(e.t, (i % nx) * cw + 6, Math.floor(i / nx) * ch + 14);
      }); return ok;
    };
    let now = performance.now(); for (let i = 0; i < 60; i++) { now += 100; draw(now); await new Promise((r) => setTimeout(r, 60)); } draw(now + 100); return [L.length, c.height, zz];
  }, [was, zoom, grad, !!E.ZIEL, E.FIT || '']);
  await p.setViewportSize({ width: 1600, height: Math.min(6000, n[1]) }); await p.locator('#blatt').screenshot({ path: out }); console.log(out, n, bad.length ? bad.slice(0, 5) : 'ohne Fehler'); await b.close(); if (bad.length) process.exitCode = 1;
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
