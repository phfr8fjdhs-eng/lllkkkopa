// Two browsers play together through a local relay: room, invite link, start, orders, and the
// check that both devices compute exactly the same game. Needs aedes and ws (see BROKER below).
const BROKER = process.env.BROKER_MODULES || '/tmp/broker/node_modules';
const { chromium } = (function () { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path'), http = require('http');
const aedes = require(BROKER + '/aedes')();
const ws = require(BROKER + '/websocket-stream');
// HTML=build/pixel.html: the pixel page (the «Langes Spiel», «Stücke 4×4» sent along by the host); PORT for two at once
const page = 'file://' + (process.env.HTML ? path.resolve(process.env.HTML) : path.join(__dirname, '..', 'build', 'index.html')), PORT = +(process.env.PORT || 18883);
(async () => {
  const server = http.createServer();
  ws.createServer({ server }, aedes.handle);
  await new Promise((r) => server.listen(PORT, r));
  const relay = 'ws://localhost:' + PORT;
  const browser = await chromium.launch({ executablePath: require('fs').existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined, args: ['--no-sandbox'] });
  const errors = [];
  const open = async (url, name) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push(name + ' PAGEERROR ' + e.message + '\n' + (e.stack || '')));
    p.on('console', (m) => { if (m.type() === 'error' && !/ERR_TUNNEL|Failed to load resource/.test(m.text())) errors.push(name + ' CONSOLE ' + m.text()); });
    await p.goto(url);
    await p.waitForTimeout(900);
    return p;
  };
  const must = (ok, what) => { if (!ok) { errors.push('FAILED: ' + what); console.log('FAILED', what); } else console.log('ok', what); };

  const host = await open(page + '?relay=' + encodeURIComponent(relay) + (process.env.HOST_LOCAL ? '&worker=0' : ''), 'host');
  await host.fill('#fName', 'Anna');
  // the pixel page always plays with «Rework» (25.12.2026); REWORK=1: with flags too
  if (process.env.REWORK && await host.$('#fFlag')) { await host.click('[data-ftab=land]'); await host.click('[data-flag=CH]'); }
  await host.evaluate(() => { document.getElementById('fBots').value = 60; document.getElementById('fBots').dispatchEvent(new Event('input')); });
  await host.click('#fHost');
  await host.waitForSelector('#lLink', { timeout: 10000 });
  const link = await host.inputValue('#lLink');
  console.log('invite link', link.replace(/^file:.*index.html/, '…/index.html'));
  await host.screenshot({ path: path.join(__dirname, '..', 'build', 'net_1lobby.png') });

  // the host plays with the game in a worker (the default), the guest with the game on the page:
  // both ways must compute the same game
  const guest = await open(link + (process.env.GUEST_WORKER ? '' : '&worker=0'), 'guest');
  await guest.screenshot({ path: path.join(__dirname, '..', 'build', 'net_2invited.png') });
  await guest.fill('#fName', 'Ben');
  await guest.click('.sw[data-i="1"]');
  await guest.click('#fJoin');
  await host.waitForFunction(() => G.debug.mp.players.length === 2, null, { timeout: 10000 });
  await guest.waitForFunction(() => G.debug.mp && G.debug.mp.players.length === 2, null, { timeout: 10000 });
  must(true, 'guest appears in the room on both devices');
  await host.screenshot({ path: path.join(__dirname, '..', 'build', 'net_3room.png') });
  await host.click('#lStart');
  for (const p of [host, guest]) {
    await p.waitForFunction(() => G.debug.game && G.debug.game.humans.length === 2, null, { timeout: 20000 });
    // every 100th tick each device hands its checksum to the room (mp.sum); kept here as well
    await p.evaluate(() => {
      window.sums = {};
      const mp = G.debug.mp, sum = mp.sum;
      mp.sum = function (t, s) { window.sums[t] = s; return sum.apply(mp, arguments); };
    });
  }
  must(await guest.evaluate(() => G.debug.game.human.name) === 'Ben' && await host.evaluate(() => G.debug.game.human.name) === 'Anna', 'each device controls its own player');
  if (process.env.HTML && /pixel/.test(process.env.HTML)) for (const p of [host, guest]) must(await p.evaluate(() => G.debug.game.rework === G.Rework.on && G.Rework.on), '«Rework» on in the pixel version');
  if (process.env.REWORK && /pixel/.test(process.env.HTML || '')) {   // 27.12.2026: each device sees the flag of the other
    const f = await Promise.all([host, guest].map((p) => p.evaluate(() => G.debug.game.humans.map((h) => h.flag).join())));
    must(f[0] === f[1] && /^CH,~[a-z]{6}$/.test(f[0]), 'flags on both devices: ' + f[0]);
  }
  { const z = await Promise.all([host, guest].map((p) => p.evaluate(() => [!!G.debug.game.lang, !!G.debug.game.zell]))); must(z.every((q) => q[0] === q[1]), 'cells (Stücke 4×4) on both devices, only in the Langes Spiel: ' + JSON.stringify(z)); }
  const spawn = (p, k) => p.evaluate((k) => {
    const g = G.debug.game;
    let n = 0;
    for (let t = 0; t < g.N; t += 97) if (g.canSpawnAt(t) && !g.map.shore[t] && n++ === k) { G.debug.act({ k: 'spawn', t: t }); return t; }
  }, k);
  await spawn(host, 40);
  await host.waitForTimeout(700);
  must(await host.evaluate(() => G.debug.game.phase) === 'spawn', 'game waits until everyone has a start point');
  await host.screenshot({ path: path.join(__dirname, '..', 'build', 'net_4wait.png') });
  await spawn(guest, 90);
  for (const p of [host, guest]) await p.waitForFunction(() => G.debug.game.phase === 'play', null, { timeout: 8000 });
  must(true, 'game starts on both devices once both have picked');
  const expand = (p) => p.evaluate(() => {
    const g = G.debug.game, h = g.human, W = g.W;
    for (const b of h.border) for (const n of [b - 1, b + 1, b - W, b + W]) if (g.map.land[n] && g.owner[n] !== h.id) { G.debug.act({ k: 'strike', t: n, r: 0.5 }); return; }
  });
  for (let i = 0; i < 6; i++) {
    await expand(host); await expand(guest);
    await host.waitForTimeout(2500);
    if (i === 2) {      // cut the guest's line for a moment: it must catch up from the host's log
      await guest.evaluate(() => G.debug.mp.link.ws.close());
    }
  }
  // play on until each device has handed over at least four checksums (every 100th tick)
  await host.waitForFunction(() => Object.keys(window.sums).length >= 4, null, { timeout: 90000 });
  await guest.waitForFunction(() => Object.keys(window.sums).length >= 4, null, { timeout: 30000 });
  const a = await host.evaluate(() => ({ sums: window.sums, bad: G.debug.mp.bad, tiles: G.debug.game.humans.map((h) => h.tiles), T: G.debug.game.ticks }));
  const b = await guest.evaluate(() => ({ sums: window.sums, bad: G.debug.mp.bad, tiles: G.debug.game.humans.map((h) => h.tiles), T: G.debug.game.ticks }));
  let same = 0, diff = 0;
  for (const k in a.sums) if (k in b.sums) { if (a.sums[k] === b.sums[k]) same++; else diff++; }
  if (process.env.SUMS) console.log(JSON.stringify(a.sums), JSON.stringify(b.sums));
  console.log('host tick', a.T, 'guest tick', b.T, 'tiles', a.tiles, b.tiles, 'checks equal', same, 'different', diff);
  must(same >= 4 && diff === 0 && !a.bad && !b.bad, 'both devices compute the same game');
  must(a.tiles[0] > 60 && a.tiles[1] > 60, 'orders of both players were carried out');
  must(Math.abs(a.T - b.T) < 12, 'guest keeps up after a short loss of connection');
  // fast forward together: both have to agree, one is enough to slow down
  const fast = (p) => p.evaluate(() => ({ f: G.debug.mp.fast, w: G.debug.mp.want.length, t: document.getElementById('bSpeed').textContent, T: G.debug.game.ticks }));
  const until = (p, f, w) => p.waitForFunction(([f, w]) => G.debug.mp.fast === f && G.debug.mp.want.length === w, [f, w], { timeout: 8000 });
  const rate = async (ms) => { const a = [await fast(host), await fast(guest)]; await host.waitForTimeout(ms); const b = [await fast(host), await fast(guest)]; return a.map((q, i) => Math.round((b[i].T - q.T) / ms * 1000)); };
  await guest.click('#bSpeed'); await until(host, 1, 1); await until(guest, 1, 1);
  must(/1\/2/.test((await fast(host)).t), 'one wish is not enough, the host sees it: ' + (await fast(host)).t);
  await host.waitForTimeout(400);
  await host.screenshot({ path: path.join(__dirname, '..', 'build', 'net_6wish.png') });
  await host.click('#bSpeed'); await until(host, 4, 2); await until(guest, 4, 2);
  await host.waitForTimeout(1500);
  const r4 = await rate(5000); must(r4.every((r) => r > 25), 'both agree, both run fast (ticks a second): ' + r4);
  await guest.screenshot({ path: path.join(__dirname, '..', 'build', 'net_7fast.png') });
  await guest.click('#bSpeed'); await until(host, 1, 0); await until(guest, 1, 0);
  await host.waitForTimeout(2500);
  const r1 = await rate(4000); must(r1.every((r) => r >= 7 && r <= 14), 'one slows down, both are back at 1x: ' + r1);
  await host.click('#bSpeed'); await until(guest, 1, 1); await guest.click('#bSpeed'); await until(host, 4, 2); await until(guest, 4, 2);
  await host.waitForTimeout(6000);
  await host.click('#bSpeed'); await until(guest, 1, 0);
  must(true, 'fast again, the host slows down for both');
  await host.waitForTimeout(3000);
  { const [x, y] = await Promise.all([host, guest].map((p) => p.evaluate(() => ({ s: window.sums, bad: G.debug.mp.bad })))); const k = Object.keys(x.s).filter((t) => t in y.s);
    must(k.length > same && k.every((t) => x.s[t] === y.s[t]) && !x.bad && !y.bad, 'still the same game after fast forward, checks ' + k.length); }
  // the host's window goes to the background (no more pictures): the guest must not freeze
  await host.evaluate(() => { window.requestAnimationFrame = function () { return 0; }; });
  await host.waitForTimeout(500);
  const g0 = await guest.evaluate(() => G.debug.game.ticks);
  await host.waitForTimeout(4000);
  const g1 = await guest.evaluate(() => G.debug.game.ticks), h1 = await host.evaluate(() => G.debug.game.ticks);
  console.log('host in background: guest ticks', g0, '->', g1, 'host tick', h1);
  must(g1 - g0 >= 30 && Math.abs(h1 - g1) < 30, 'guest keeps playing while the host window is in the background');
  await guest.screenshot({ path: path.join(__dirname, '..', 'build', 'net_5play.png') });
  // an alliance between players: no answer at once is fine, asking back says yes
  const ask = (p) => p.evaluate(() => { const g = G.debug.game, q = g.humans.find((x) => x !== g.human); G.debug.act({ k: 'ally', p: q.id }); });
  const allied = (p) => p.waitForFunction(() => G.debug.game.human.allies.size === 1, null, { timeout: 8000 });
  await ask(host); await guest.waitForSelector('#feedMsgs .yes', { state: 'attached', timeout: 8000 });
  must(await guest.evaluate(() => [...document.querySelectorAll('#lbRows .lbrow')].some((e) => /Anna/.test(e.textContent))), 'the other player stands in the ranking');
  await guest.waitForTimeout(24000);
  must(await guest.evaluate(() => { const b = document.querySelector('#feedMsgs .yes'); if (b) b.click(); return !!b; }), 'the question still stands after 24 seconds');
  await allied(host); await allied(guest);
  await host.evaluate(() => { const g = G.debug.game, q = g.humans.find((x) => x !== g.human); G.debug.act({ k: 'break', p: q.id }); });
  await guest.waitForFunction(() => G.debug.game.human.allies.size === 0, null, { timeout: 8000 });
  await ask(guest); await host.waitForFunction(() => G.debug.game.requests.length > 0, null, { timeout: 8000 }); await ask(host);
  await allied(host); await allied(guest); must(true, 'both ask each other: allied at once');
  // the guest leaves: the host alone may go fast
  await guest.evaluate(() => G.debug.mp.close());
  await host.waitForFunction(() => G.debug.mp.there === 1, null, { timeout: 8000 });
  await host.evaluate(() => G.debug.mp.wish(true));
  must(await host.evaluate(() => G.debug.mp.fast) === 4, 'who has left does not block fast forward');
  console.log(errors.length ? errors.join('\n') : 'no errors');
  await browser.close(); server.close(); aedes.close();
  process.exit(errors.length ? 1 : 0);
})();
