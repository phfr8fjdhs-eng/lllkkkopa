// A whole game in the browser, as a player has it: the pixel page (docs/pixel.html, what grenzland
// serves) with the worker, on the Earth, at 4×. A scripted player spreads out, takes bots, builds
// cities, a port, a factory, a university, researches, hits back and attacks nations once it is
// stronger; now and then it opens the research tree, the menu and the build bar, and zooms far, middle
// and near. Collected: errors of the page, NaN, «undefined» or Infinity in the visible text, a game that
// stands still, long frames, orders turned down; a picture every 10 minutes of play.
//   node test/durchspielen.js [html=docs/pixel.html] [minutes of play=70] [out=build/durchspielen]
//   KARTE=welt, KAMPF=grenzen (the combat system), START=<seed of the player's dice>, SPAWN=frei (a start with
//   much free land around instead of the middle of Europe)
const { chromium } = (function () { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path'), fs = require('fs');
const HTML = path.resolve(process.argv[2] || path.join(__dirname, '..', 'docs', 'pixel.html'));
const MIN = +(process.argv[3] || 70), OUT = path.resolve(process.argv[4] || path.join(__dirname, '..', 'build', 'durchspielen'));
const KARTE = process.env.KARTE || 'erde', START = +(process.env.START || 7);
fs.mkdirSync(OUT, { recursive: true });
const t0 = Date.now(), log = (...a) => console.log('[' + ((Date.now() - t0) / 1000).toFixed(0).padStart(4) + ' s]', ...a);

(async () => {
  const browser = await chromium.launch({ args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 760 } });
  const page = await ctx.newPage(), errs = [];
  page.on('pageerror', (e) => { errs.push('PAGEERROR ' + e.message); log('PAGEERROR', e.message, (e.stack || '').split('\n').slice(1, 4).join(' | ')); });
  page.on('console', (m) => { if (m.type() === 'error') { errs.push('CONSOLE ' + m.text()); log('CONSOLE', m.text()); } });
  page.on('crash', () => { errs.push('CRASH'); log('SEITE ABGESTÜRZT'); });
  await page.goto('file://' + HTML + '?karte=' + KARTE);
  await page.waitForTimeout(1500);
  if (process.env.KAMPF) await page.evaluate((k) => { G.debug.cfg.kampf = k; }, process.env.KAMPF);
  await page.click('#fStart');
  await page.waitForFunction(() => { const g = G.debug.game, h = document.getElementById('hud'), l = document.getElementById('lade'); return g && g.players.length > 5 && h && !h.hidden && !(l && !l.hidden); }, null, { timeout: 300000 });
  log('Spiel geladen');
  // the start: the free land tile with most land around it, in the middle of Europe
  await page.evaluate(([seed, frei]) => {
    const g = G.debug.game, W = g.W, x0 = Math.round(((G.EARTH_LON0 !== undefined ? 9.2 - G.EARTH_LON0 : 180) / 360) * W);
    let best = -1;
    if (frei) {
      // SPAWN=frei: of 4000 tiles one may start on, the one with most free land around (a grid every 4 tiles, 50 tiles out)
      let q = seed * 31 + 7, top = -1;
      for (let k = 0; k < 4000; k++) {
        q = (q * 1103515245 + 12345) % 2147483648; const t = Math.floor(q / 2147483648 * g.N);
        if (!g.canSpawnAt(t) || g.map.shore[t] || (g.map.coldOf && g.map.coldOf(t) > 1.2)) continue;
        const x = t % W, y = (t - x) / W; let n = 0;
        for (let dy = -48; dy <= 48; dy += 4) for (let dx = -48; dx <= 48; dx += 4) { const u = (y + dy) * W + x + dx; if (y + dy >= 0 && y + dy < g.H && g.map.land[u] && !g.owner[u]) n++; }
        if (n > top) { top = n; best = t; }
      }
    }
    for (let y = Math.round(g.H * 0.2); y < g.H * 0.5 && best < 0; y++) for (let dx = 0; dx < 60 && best < 0; dx += 3) { const t = y * W + x0 + dx; if (g.canSpawnAt(t) && !g.map.shore[t]) best = t; }
    G.debug.act({ k: 'spawn', t: best });
    window.__seed = seed;
  }, [START, process.env.SPAWN === 'frei']);
  await page.waitForFunction(() => G.debug.game.phase === 'play', null, { timeout: 120000 });
  // 4× as a player sets it: twice the button
  await page.click('#bSpeed'); await page.click('#bSpeed');
  const info = await page.evaluate(() => { const g = G.debug.game; return { lang: g.lang, kampf: g.opts.kampf, pixel: !!g.opts.pixel, speed: document.getElementById('bSpeed').textContent, players: g.players.filter((p) => p && p.alive).length, worker: !!(G.debug.host && G.debug.host.w) }; });
  log('Start', JSON.stringify(info));
  // the player, in the page: reads the mirror, gives orders as a click would (G.debug.act)
  await page.evaluate(() => {
    const S = window.__dp = { turn: 0, deny: {}, orders: {}, lastTick: 0, still: 0, frames: [], last: performance.now(), uni: 0, techs: 0, notes: [] };
    let q = window.__seed * 7919 + 1;
    const rnd = (n) => { q = (q * 1103515245 + 12345) % 2147483648; return Math.floor(q / 2147483648 * n); };
    const fr = (now) => { S.frames.push(now - S.last); S.last = now; requestAnimationFrame(fr); };
    requestAnimationFrame(fr);
    const order = (c) => {
      S.orders[c.k] = (S.orders[c.k] || 0) + 1;
      const g = G.debug.game, host = G.debug.host;
      host.exec(g.human.id, c, (why) => { if (why) { const k = c.k + ': ' + why; S.deny[k] = (S.deny[k] || 0) + 1; } });
    };
    S.think = () => {
      const g = G.debug.game, h = g && g.human, PT = G.PT, UT = G.UT, W = g.W, map = g.map;
      if (!h || !h.alive || g.phase !== 'play') return;
      if (g.eco && !S.auto) { S.auto = 1; order({ k: 'mkt', g: 'auto', r: 1 }); }   // (buys oil by itself)
      const near = (id) => { for (const b of h.border) for (const n of [b - 1, b + 1, b - W, b + W]) if (n >= 0 && n < g.N && map.land[n] && g.owner[n] === id) return n; return -1; };
      const max = g.maxTroops(h), nb = g.neighbors(h);
      for (const at of h.inc) {
        if (!at.active || at.a.type === PT.BOT || g.friendly(h, at.a) || h.out.some((a) => a.active && a.tid === at.a.id)) continue;
        if (h.troops > at.a.troops * 0.8) { const t = near(at.a.id); if (t >= 0) { order({ k: 'strike', t: t, r: 0.5 }); break; } }
      }
      const bots = [...nb.ids].map((id) => g.players[id]).filter((p) => p.type === PT.BOT);
      const free = near(0);
      if (free >= 0 && h.troops / max > 0.2 && !h.out.some((a) => a.active && !a.tid)) order({ k: 'strike', t: free, r: 0.4 });
      for (const p of bots) if (!h.out.some((a) => a.active && a.tid === p.id) && h.troops > p.troops * 2 && h.troops / max > 0.25) { const t = near(p.id); if (t >= 0) { order({ k: 'strike', t: t, r: 0.35 }); break; } }
      if (h.troops / max >= 0.6 && g.ticks >= g.immuneUntil && free < 0) {
        let foe = null;
        for (const id of nb.ids) { const p = g.players[id]; if (p.type !== PT.BOT && !g.friendly(h, p) && (!foe || p.troops < foe.troops)) foe = p; }
        if (foe && !h.out.some((a) => a.active && a.tid === foe.id) && h.troops > foe.troops * 1.2) {
          const r = Math.min(0.7, Math.max(0.3, foe.troops * 0.8 / Math.max(1, h.troops)));
          S.turn++;
          const city = foe.units.find((u) => u.type === UT.CITY && u.built);
          if (S.turn % 2 === 0 && city) order({ k: 'strike', t: city.tile, r: r, w: 2 }); else { const t = near(foe.id); if (t >= 0) order({ k: 'strike', t: t, r: r, w: 0 }); }
        }
      }
      const inner = () => { for (let k = 0; k < 40; k++) { const t = (h.y0 + rnd(h.y1 - h.y0 + 1)) * W + h.x0 + rnd(h.x1 - h.x0 + 1); if (g.owner[t] === h.id && !h.border.has(t)) return t; } return -1; };
      const cities = h.units.filter((u) => u.type === UT.CITY && u.built);
      if (h.gold > g.cost(h, UT.CITY) * 1.2 && cities.length < 8) { const t = inner(); if (t >= 0) order({ k: 'build', u: UT.CITY, t: t }); }
      if (h.cnt[UT.CITY] >= 2 && h.cnt[UT.FACTORY] < h.cnt[UT.CITY] / 2 && h.gold > g.cost(h, UT.FACTORY) * 1.2) { const t = inner(); if (t >= 0) order({ k: 'build', u: UT.FACTORY, t: t }); }
      if (h.cnt[UT.PORT] < 1 && h.gold > g.cost(h, UT.PORT)) { for (const b of h.border) if (map.shore[b]) { order({ k: 'build', u: UT.PORT, t: b }); break; } }
      // a university as soon as a city has the level for it, then research whatever is open
      const L = G.LANG, unis = h.units.filter((u) => u.uni).length;
      const big = cities.filter((u) => u.level >= L.uniLevel && !u.uni).sort((a, b) => b.level - a.level)[0];
      if (big && unis < L.uniMax && h.gold > L.uniCost * 1.1) order({ k: 'uni', t: big.tile });
      else if (!big && cities.length && h.gold > 1.2e6) { const u = cities.sort((a, b) => b.level - a.level)[0]; if (u.level < 20) order({ k: 'up', t: u.tile, n: 1 }); }
      if (unis && (h.lab || []).length < unis && G.TECH) {
        const open = G.TECH.filter((t) => !g.has(h, t.id) && !(h.lab || []).some((r) => r.id === t.id) && !g.techWhy(h, t.id));
        if (open.length) order({ k: 'research', id: open[rnd(open.length)].id });
      }
      if (h.gold > 6e6) { const u = h.units.find((v) => v.built && (v.type === UT.CITY || v.type === UT.PORT) && v.level < 20); if (u) order({ k: 'up', t: u.tile, n: 1 }); }
      S.uni = unis; S.techs = G.TECH ? G.TECH.filter((t) => g.has(h, t.id)).length : 0;
    };
    // what a person reads: the HUD and the panels in view, checked for broken numbers
    S.textBad = () => {
      const out = [];
      for (const el of document.querySelectorAll('#hud, #hud *, .panel, #tech, #feed, #modal, #sheet, [role=dialog]')) {
        if (!el.offsetParent && el.id !== 'hud') continue;
        if (el.children.length) continue;
        const t = el.textContent || '';
        if (/\bNaN\b|undefined|Infinity|\[object/.test(t)) out.push((el.id || el.className || el.tagName) + ': ' + t.trim().slice(0, 80));
      }
      return [...new Set(out)].slice(0, 6);
    };
  });

  const end = MIN * 600;
  let lastTick = 0, lastReal = Date.now(), stuck = 0, shot = 0, bad = new Set(), nextUi = 2, minute = -1, result = null;
  const zoomAt = async (kind) => page.evaluate((kind) => {
    const v = G.debug.view, g = G.debug.game, h = g.human, c = v.cam, PW = G.PixWorld;
    if (!h || !h.alive) return;
    const K = PW && PW.K ? PW.K(g) : 8, dpr = v.dpr || 1;
    const z = kind === 'nah' ? K / dpr : kind === 'mittel' ? K / 2 / dpr : Math.min(v.cw / g.W, v.ch / g.H) * 1.5;
    const city = h.units.find((u) => u.type === G.UT.CITY && u.built), t = city ? city.tile : [...h.border][0];
    v.fly = null; if (v.zoomStop) v.zoomStop();
    c.zw = undefined; c.z = z; c.x = t % g.W; c.y = (t / g.W) | 0; v.clampCam();
  }, kind);
  while (true) {
    await page.waitForTimeout(2000);
    const s = await page.evaluate(() => {
      const g = G.debug.game, h = g.human, S = window.__dp;
      try { S.think(); } catch (e) { S.notes.push('think: ' + e.message); }
      if (h && h.alive) { S.wasTiles = h.tiles; S.by = h.inc.filter((a) => a.active).map((a) => a.a.name + (a.a.type === G.PT.BOT ? ' (Bot)' : a.a.type === G.PT.NATION ? ' (Nation)' : '') + ' mit ' + Math.round(a.troops / 1000) + 'K'); }
      else if (h && S.wasTiles !== undefined && !S.deadNote) { S.deadNote = true; S.notes.push('ausgeschieden bei Tick ' + g.ticks + ', zuletzt ' + S.wasTiles + ' Felder, angegriffen von ' + (S.by.join(', ') || 'niemandem')); }
      const fr = S.frames.splice(0).sort((a, b) => a - b);
      const alive = g.players.filter((p) => p && p.alive && p.type !== G.PT.BOT).sort((a, b) => b.tiles - a.tiles);
      const endEl = document.getElementById('modal');
      return { ticks: g.ticks, alive: h && h.alive, tiles: h ? h.tiles : 0, troops: h ? Math.round(h.troops) : 0, gold: h ? Math.round(h.gold) : 0, land: g.map.landTiles,
        rank: alive.indexOf(h) + 1, n: alive.length, top: alive[0] ? alive[0].name + ' ' + (alive[0].tiles / g.map.landTiles * 100).toFixed(1) + ' %' : '-',
        winner: g.winner ? g.winner.name : null, endShown: !!(endEl && endEl.offsetParent), endText: endEl ? endEl.textContent.trim().slice(0, 120) : '',
        nan: [h && h.troops, h && h.gold, h && h.tiles].some((x) => typeof x === 'number' && !isFinite(x)),
        f50: fr.filter((x) => x > 50).length, fmax: Math.round(fr[fr.length - 1] || 0), fn: fr.length, bad: S.textBad(), uni: S.uni, techs: S.techs,
        cities: h ? h.units.filter((u) => u.type === G.UT.CITY && u.built).length : 0, notes: S.notes.splice(0), speed: document.getElementById('bSpeed').textContent };
    });
    for (const b of s.bad) if (!bad.has(b)) { bad.add(b); log('TEXT KAPUTT', b); }
    for (const n of s.notes) log('SPIELER', n);
    if (s.nan) log('NaN beim Spieler', s.troops, s.gold, s.tiles);
    const rate = (s.ticks - lastTick) / ((Date.now() - lastReal) / 1000);
    if (s.ticks === lastTick && !s.winner) { if (++stuck >= 5) { log('SPIEL STEHT seit 10 s bei Tick', s.ticks); errs.push('stuck ' + s.ticks); stuck = 0; } } else stuck = 0;
    lastTick = s.ticks; lastReal = Date.now();
    const m = Math.floor(s.ticks / 600);
    if (m !== minute) {
      minute = m;
      log('Min ' + String(m).padStart(2) + ': ' + (s.alive ? 'Spieler ' + s.tiles + ' Felder = ' + (s.tiles / s.land * 100).toFixed(2) + ' % (Platz ' + s.rank + '/' + s.n + '), ' + Math.round(s.troops / 1000) + 'K Truppen, ' + (s.gold / 1e6).toFixed(1) + ' Mio. Gold, ' + s.cities + ' Städte, Uni ' + s.uni + ', erforscht ' + s.techs : 'Spieler ausgeschieden') +
        ' | Spitze ' + s.top + ' | ' + rate.toFixed(0) + ' Ticks/s, Bilder ' + s.fn + ' in 2 s, über 50 ms ' + s.f50 + ', längstes ' + s.fmax + ' ms');
    }
    // the bedienung a person uses, every few minutes of play
    if (m >= nextUi && !s.winner) {
      nextUi = m + 3;
      try {
        for (const k of ['weit', 'mittel', 'nah']) { await zoomAt(k); await page.waitForTimeout(1500); }
        // the defeat card: «Zuschauen», as a person would, then on
        const watch = await page.$('#modal:not([hidden]) [data-act=close]');
        if (watch) await watch.click({ timeout: 3000 });
        if (await page.isVisible('#techFab')) { await page.click('#techFab', { timeout: 3000 }); await page.waitForTimeout(800); await page.keyboard.press('Escape'); }
        await page.click('#bMenu', { timeout: 3000 }); await page.waitForTimeout(500); await page.keyboard.press('Escape');
        await zoomAt('mittel');
      } catch (e) { log('BEDIENUNG', e.message.split('\n')[0]); }
    }
    if (m >= shot * 10) { await page.screenshot({ path: path.join(OUT, 'min' + String(m).padStart(2, '0') + '.png') }); shot++; }
    if (s.winner || s.ticks >= end) {
      if (s.winner) await page.waitForFunction(() => !document.getElementById('modal').hidden, null, { timeout: 10000 }).catch(() => log('KEIN ENDFENSTER nach 10 s'));
      const fin = await page.evaluate(() => { const S = window.__dp, e = document.getElementById('modal'); return { deny: S.deny, orders: S.orders, end: e ? { shown: !!e.offsetParent, text: e.textContent.trim().slice(0, 160) } : null }; });
      await page.screenshot({ path: path.join(OUT, 'ende.png') });
      result = Object.assign({ s: s }, fin);
      break;
    }
    if (Date.now() - t0 > 3.2e6) { log('ABBRUCH nach Zeit'); result = { s: s }; break; }
  }
  log('Ende:', result.s.winner ? 'Sieger ' + result.s.winner : 'Zeit um', 'nach', (result.s.ticks / 600).toFixed(1), 'min; Endfenster', JSON.stringify(result.end));
  log('Befehle', JSON.stringify(result.orders));
  log('Abgelehnt', JSON.stringify(result.deny));
  log('Fehler der Seite:', errs.length, errs.slice(0, 10).join(' || '));
  log('Kaputter Text:', bad.size);
  await browser.close();
  process.exit(errs.length ? 1 : 0);
})();
