// Writes down the sizes the game knows and the pictures need (tools/steam/masse.json): how far a town reaches, by stage.
//   node tools/steam/masse.js      (after python3 tools/build.py steam)
const { chromium } = (function () { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path'), fs = require('fs');
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox'] }), p = await b.newPage(); await p.goto('file://' + path.resolve(__dirname, '../../app/spiel/steam.html'));
  await p.waitForFunction(() => globalThis.G && G.PixMap && G.Oben, null, { timeout: 60000 });
  const m = await p.evaluate(() => ({ cityR: Array.from({ length: 14 }, (_, s) => G.PixMap.cityR(s)), SIZE: G.Oben.SIZE, units: G.Oben.UNITS }));
  fs.writeFileSync(path.join(__dirname, 'masse.json'), JSON.stringify(m) + '\n'); console.log(JSON.stringify(m)); await b.close();
})();
