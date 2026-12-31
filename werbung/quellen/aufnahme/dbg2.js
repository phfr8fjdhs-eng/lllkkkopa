const { open } = require('./capture.js');
(async () => { const o = await open({ query: '&karte=welt' }); await o.ev(() => { const a = G.attachSites; G.attachSites = function (m, c, cells) { window.__c = [c, cells]; return a.apply(this, arguments); }; G.debug.cfg.map = 'erde'; G.ui.previewMap('erde'); });
  await o.spin(() => !!window.__c, 60000);
  const r = await o.ev(() => { const c = Object.assign({}, __c[0]); delete c.png; let b = ''; const u = __c[1]; for (let i = 0; i < u.length; i += 32768) b += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return [c, btoa(b)]; });
  const fs = require('fs'); fs.writeFileSync('tmp/ctry.json', JSON.stringify(r[0])); fs.writeFileSync('tmp/laender.raw', Buffer.from(r[1], 'base64')); console.log(Object.keys(r[0]), r[0].w, r[0].h); await o.browser.close(); process.exit(); })();
