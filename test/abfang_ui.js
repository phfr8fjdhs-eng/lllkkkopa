// «Rework», Abfangen im Browser, mit Worker wie beim Spieler: fremden Jet anklicken (auch daneben, auch rechts), Karte,
// «Abfangen», Linie, Auftrag im Hangar, Warnung anklicken. Aufruf: node test/abfang_ui.js [ordner]   (nach dem Build)
const { chromium } = (function () { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path'), DIR = process.argv[2]; let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
(async () => {
  const br = await chromium.launch({ args: ['--no-sandbox'] }), p = await (await br.newContext({ viewport: { width: 1180, height: 760 } })).newPage(); p.on('pageerror', (e) => { console.log(e.stack.split('\n').slice(0, 3).join(' ')); bad++; });
  // the scene without its own orders: only I send a jet
  const html = require('fs').readFileSync(path.join(__dirname, '..', 'build', 'pixel.html'), 'utf8').split("g.exec(me.id, { k: 'abf', q: n.owner.id, u: n.id })").join('0'), file = path.join(require('os').tmpdir(), 'abfang_ui.html'); require('fs').writeFileSync(file, html);
  await p.goto('file://' + file); await p.waitForTimeout(500); await p.evaluate(() => G.Neuheiten.start(404)); await p.waitForFunction(() => G.debug.game && G.debug.game.phase === 'play', null, { timeout: 60000 });
  ok(await p.evaluate(() => !G.debug.host.local), 'Spiel im Worker');
  const foe = () => p.evaluate(() => { const g = G.debug.game, n = g.nukes.find((u) => u.active && u.owner !== g.human && u.job === 'sea' && !u.leg && !(u.delay > 0) && u.prog * u.dist > 10); if (!n) return null; const v = G.ui.view, s = G.Flug.seen(n), r = document.getElementById('cv').getBoundingClientRect(), c = v.cam; return { id: n.id, x: r.left + (s.x + 0.5 - c.x) * c.z + v.cw / 2, y: r.top + (s.y + 0.5 - c.y) * c.z + v.ch / 2 }; });
  const wait = async () => { for (let i = 0; i < 600; i++) { const f = await foe(); if (f) return f; await p.waitForTimeout(100); } throw new Error('kein Angriff'); };
  const card = () => p.evaluate(() => { const e = document.getElementById('hov'); return e.hidden ? '' : e.innerText.replace(/\n+/g, ' | '); });
  const warn = await p.waitForSelector('#news .msg.go', { timeout: 30000 }).catch(() => null); ok(!!warn, 'die Warnung ist anklickbar'); if (warn) { await p.evaluate(() => document.querySelector('#news .msg.go').click()); await p.waitForTimeout(700); ok(/Abfangen/.test(await card()), 'sie zeigt den Jet mit seiner Karte'); }
  await p.evaluate(() => { const v = G.ui.view; v.flyTo(150, 110, 4); }); await p.waitForTimeout(900); await p.mouse.click(60, 400); await p.waitForTimeout(200);
  let f = await wait(); await p.mouse.click(f.x + 24, f.y - 8); await p.waitForTimeout(350); let t = await card(); console.log('       ' + t); ok(/Abfangen/.test(t) && /Chance/.test(t), 'ein Klick daneben trifft ihn trotzdem');
  await p.mouse.click(60, 400); await p.waitForTimeout(200); f = await foe(); if (f) { await p.mouse.click(f.x, f.y, { button: 'right' }); await p.waitForTimeout(350); ok(/Abfangen/.test(await card()), 'auch mit der rechten Taste'); }
  if (DIR) await p.screenshot({ path: path.join(DIR, 'abfang1.png') });
  await p.evaluate(() => { const b = document.querySelector('#hov [data-act^="abf"]'); b.click(); });
  const up = await p.waitForFunction(() => { const g = G.debug.game, u = g.nukes.find((v) => v.owner === g.human && v.duel === 1); return u && u.target && u.target.owner !== g.human; }, null, { timeout: 5000 }).then(() => true, () => false); ok(up, 'ein Jäger steigt auf und kennt sein Ziel');
  await p.waitForTimeout(900); ok(/ist unterwegs/.test(await card()), 'die Karte sagt, dass er unterwegs ist');
  await p.waitForTimeout(4000); if (DIR) await p.screenshot({ path: path.join(DIR, 'abfang2.png') }); ok(await p.evaluate(() => { const g = G.debug.game, u = g.nukes.find((v) => v.owner === g.human && v.duel === 1 && !v.leg); return !u || /fängt ab: F-4.* von Polen/.test(G.Hangar.flight(g, u)[1]); }), 'der Hangar sagt, was er tut');
  const end = await p.waitForFunction(() => G.debug.game.nukes.some((v) => v.dogE || v.doomT), null, { timeout: 25000 }).then(() => true, () => false); ok(end, 'sie treffen sich'); await p.waitForTimeout(3000); if (DIR) await p.screenshot({ path: path.join(DIR, 'abfang3.png') });
  console.log(bad ? bad + ' FEHLER' : 'alles gut'); await br.close(); process.exit(bad ? 1 : 0);
})();
