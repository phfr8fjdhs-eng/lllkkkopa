// «Ernster Look (Test)» (src/06z_ernst.js), as a player has it, with the worker: the box in the menu turns it on and off in the
// running game and keeps it; off everything is as with ?ernst=0 (numbers of the look, colours of the controls); on the sheet
// lies between the map and what moves; without «Rework» it never holds. Needs the build and Playwright.
//   node test/ernst.js [ordner für Bilder]
const { chromium } = (function () { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path'), fs = require('fs'), DIR = process.argv[2];
let bad = 0; const must = (ok, what) => { console.log((ok ? 'ok      ' : 'FEHLER  ') + what); if (!ok) bad++; };
const state = () => {
  const css = (s) => { const e = document.querySelector(s); if (!e) return null; const c = getComputedStyle(e); return [c.backgroundColor, c.backgroundImage, c.borderColor, c.borderRadius, c.color, c.fontFamily].join('|'); };
  const el = document.getElementById('ernstTuch'), P = G.PIX_STYLE, kids = [...document.getElementById('cv').parentNode.children];
  return { on: G.Ernst.on, sheet: !!el && !el.hidden, under: kids.indexOf(el) === kids.indexOf(document.getElementById('cv')) - 1, shallow: G.PIXMAP.shallowC.join(),
    look: JSON.stringify([P.pale, P.dull, P.ownSat, P.coastA, P.foeA, P.fillMid, P.fillNear]), ui: [css('#techFab'), css('#hotbar button'), css('#ctrl'), css('#tools')].join('\n') };
};
(async () => {
  if (DIR) fs.mkdirSync(DIR, { recursive: true });
  const b = await chromium.launch({ args: ['--no-sandbox'] }), ctx = await b.newContext({ viewport: { width: 1280, height: 760 } }), errs = [];
  const open = async (q) => {
    const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(e.message));
    await p.goto('file://' + path.join(__dirname, '..', 'build', 'pixel.html') + q); await p.waitForTimeout(700);
    await p.evaluate(() => G.Neuheiten.start(398)); await p.waitForFunction(() => G.debug.game && G.debug.game.phase === 'play', null, { timeout: 60000 }); await p.waitForTimeout(2500); return p;
  };
  const shot = async (p, n) => { if (DIR) { await p.waitForTimeout(3000); await p.screenshot({ path: path.join(DIR, n + '.png') }); } };
  const turn = async (p) => { await p.click('#bMenu'); await p.click('#mErnst'); await p.click('[data-act=resume]'); await p.waitForTimeout(1500); await p.mouse.move(640, 200); await p.waitForTimeout(400); };
  const old = await open('?ernst=0'), A = await old.evaluate(state); await shot(old, 'alt');
  must(!A.on && !A.sheet, 'mit ?ernst=0 aus'); await old.close();
  const p = await open('?ernst=1'), B = await p.evaluate(state); await shot(p, 'neu');
  must(B.on && B.sheet && B.under, 'an: das Tuch liegt genau unter dem, was sich bewegt'); must(B.look !== A.look && B.ui !== A.ui && B.shallow !== A.shallow, 'an: Karte und Bedienung sehen anders aus');
  await turn(p); const C = await p.evaluate(state);
  must(!C.on && !C.sheet, 'im Menü ausgeschaltet'); must(C.look === A.look && C.shallow === A.shallow, 'aus: die Zahlen der Karte wie vorher'); must(C.ui === A.ui, 'aus: die Bedienung wie vorher'); if (C.ui !== A.ui) console.log(A.ui + '\n--\n' + C.ui);
  must(await p.evaluate(() => JSON.parse(localStorage.getItem('grenzland.v1')).ernst === false), 'die Wahl ist gespeichert');
  await turn(p); const D = await p.evaluate(state); must(D.on && D.look === B.look && D.ui === B.ui, 'wieder ein: wie beim ersten Mal');
  await p.evaluate(() => G.Rework.set(false)); must(await p.evaluate(() => !G.Ernst.on && !document.body.classList.contains('ernst')), 'ohne «Rework» nie');
  must(!errs.length, 'keine Fehler auf der Seite ' + errs.slice(0, 3).join(' | '));
  await b.close(); process.exit(bad ? 1 : 0);
})();
