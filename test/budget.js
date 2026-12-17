// Budget test (plan 5, step 0.2, doku/plan-5-leistung.md): a guard with fixed limits. It plays the
// mode «Langes Spiel» on the Earth as the browser does (inside G.simWorker, with the messages to the
// page cloned and applied to a mirror) and fails when a tick, the message to the page or the heap
// grows past the limits in test/budget-grenzen.json. It measures, it changes nothing in the game.
//   node --max-old-space-size=4096 test/budget.js            full: 2 min warm-up, 3 min measured
//   node --max-old-space-size=4096 test/budget.js kurz       short form for test/schnell.js
//   ZELLEN=1 node ... test/budget.js                         with the switch opts.zellen (plan 5, from step 1.0)
//   JSON=1 ...                                               also print the result as one line of JSON
//   TEILE=1 ...                                              also the message in parts (kB per message, players by field)
//                                                            and whether the mirror holds every tile's owner (plan 5, 1.6)
// Limits: today's value + 15 % (full), twice today's value for the times in the short form (the
// clock varies a lot on shared machines, e.g. on GitHub); the message size does not depend on
// the clock and keeps the tight limit. Who moves a limit writes the reason into doku/leistung.md.
const fs = require('fs'), path = require('path'), v8 = require('v8');
const root = path.join(__dirname, '..'), src = path.join(root, 'src');
for (const f of ['00_util.js', '01_map.js', '02_path.js', '03_game.js', '03b_posture.js', '04_units.js', '04b_rail.js', '04c_lang.js', '05_ai.js', '05b_sync.js']) require(path.join(src, f));
const G = globalThis.G;
const sharp = require(process.env.SHARP || '/opt/npm-tools/node_modules/sharp');

const KURZ = process.argv.includes('kurz');
const ZELLEN = process.env.ZELLEN === '1';
// 10 ticks are one second of play
const CFG = KURZ ? { warm: 300, ticks: 300 } : { warm: 1200, ticks: 1800 };
const BOTS = 150;

async function gray(b64) {
  const r = await sharp(Buffer.from(b64, 'base64'), { limitInputPixels: false }).raw().toBuffer({ resolveWithObject: true });
  const ch = r.info.channels, n = r.info.width * r.info.height, out = new Uint8Array(n);
  if (ch === 1) out.set(r.data); else for (let i = 0; i < n; i++) out[i] = r.data[i * ch];
  return out;
}

(async () => {
  const t0 = Date.now();
  // the Earth as the page builds it for the long game (src/07_ui.js: isles for the island bases)
  const def = JSON.parse(fs.readFileSync(path.join(root, 'build', 'erde.json'), 'utf8'));
  const map = G.buildWorld(def, await gray(def.png), await gray(def.mag), await gray(def.hgt), { isles: true });
  const loadMs = Date.now() - t0;

  let game = null;
  const setup = G.Game.prototype.setup;
  G.Game.prototype.setup = function () { game = this; return setup.apply(this, arguments); };

  // parts of a tick, as in test/phasen.js (top level only, nothing per tile)
  const PARTS = [
    [G.Game.prototype, 'tickAttack', 'Eroberung'], [G.Game.prototype, 'removeClusters', 'Eroberung'], [G.Game.prototype, 'shrinkBox', 'Eroberung'],
    [G.Game.prototype, 'postTick', 'Dichte'], [G.AI.prototype, 'tick', 'Bots'],
    [G.Game.prototype, 'tickUnit', 'Einheiten'], [G.Game.prototype, 'pathStep', 'Einheiten'], [G.Game.prototype, 'tickRail', 'Einheiten']
  ];
  const cur = { Eroberung: 0, Dichte: 0, Bots: 0, Einheiten: 0 }, sum = { Eroberung: 0, Dichte: 0, Bots: 0, Einheiten: 0, Rest: 0 };
  for (const [obj, name, grp] of PARTS) {
    const orig = obj[name];
    if (!orig) continue;
    obj[name] = function () {
      const a = process.hrtime.bigint();
      try { return orig.apply(this, arguments); } finally { cur[grp] += Number(process.hrtime.bigint() - a) / 1e6; }
    };
  }
  let tickMs = 0;
  const tick = G.Game.prototype.tick;
  G.Game.prototype.tick = function () {
    const a = process.hrtime.bigint();
    try { return tick.apply(this, arguments); } finally { tickMs += Number(process.hrtime.bigint() - a) / 1e6; }
  };

  // the worker with a fake scope; every message is cloned as postMessage would and applied to a mirror
  const In = new G.SyncIn(map);
  let measuring = false;
  const bytes = [], TEILE = process.env.TEILE === '1', parts = {};
  let nParts = 0;
  const scope = {
    postMessage: function (msg) {
      if (msg.k === 'ready') { In.apply(structuredClone(msg)); return; }
      const buf = v8.serialize(msg);
      if (measuring) {
        bytes.push(buf.length);
        if (TEILE) {
          nParts++;
          for (const k in msg) parts[k] = (parts[k] || 0) + v8.serialize(msg[k]).length;
          if (msg.players) for (let i = 1; i < msg.players.length; i += 2) for (const f in msg.players[i]) parts['players.' + f] = (parts['players.' + f] || 0) + v8.serialize(msg.players[i][f]).length;
        }
      }
      In.apply(v8.deserialize(buf));
    }
  };
  G.simWorker(scope);
  const opts = { seed: 7, bots: BOTS, difficulty: 1, spawnTicks: 10, autoSpawn: true, nations: true, lang: true };
  if (ZELLEN) opts.zellen = true;
  scope.onmessage({ data: { k: 'init', map: G.mapUnpack(G.mapPack(map, true)), opts: opts, people: { name: 'Ich' } } });

  const times = [];
  for (let i = 0; i < CFG.warm + CFG.ticks; i++) {
    measuring = i >= CFG.warm;
    for (const k in cur) cur[k] = 0;
    tickMs = 0;
    scope.onmessage({ data: { k: 'step', ticks: [[]] } });
    if (!measuring) continue;
    times.push(tickMs);
    let parts = 0;
    for (const k in cur) { sum[k] += cur[k]; parts += cur[k]; }
    sum.Rest += Math.max(0, tickMs - parts);
  }
  // a full garbage collection before reading the heap, else it depends on when the last one ran
  v8.setFlagsFromString('--expose_gc');
  require('vm').runInNewContext('gc')();
  const n = times.length, s = times.slice().sort((a, b) => a - b), q = (f) => s[Math.min(n - 1, Math.floor(n * f))];
  const avgTick = s.reduce((t, v) => t + v, 0) / n;
  const b = bytes.slice().sort((x, y) => x - y);
  const alive = game.players.filter((p) => p && p.alive).length;
  const res = {
    form: KURZ ? 'kurz' : 'voll', zellen: ZELLEN, ticks: n, warm: CFG.warm,
    tickMittel: avgTick, tick95: q(0.95), tick99: q(0.99), tickMax: s[n - 1],
    anteile: Object.fromEntries(Object.keys(sum).map((k) => [k, sum[k] / n])),
    nachrichtMittelKB: b.reduce((t, v) => t + v, 0) / b.length / 1024, nachrichtMaxKB: b[b.length - 1] / 1024,
    heapMB: process.memoryUsage().heapUsed / 1e6, arraysMB: process.memoryUsage().arrayBuffers / 1e6,
    reiche: alive, einheiten: game.units.filter((u) => u.active).length, ladenS: loadMs / 1000, dauerS: (Date.now() - t0) / 1000
  };

  const f1 = (v) => v.toFixed(1), f2 = (v) => v.toFixed(2);
  console.log(`Budget ${res.form}${ZELLEN ? ', mit Zellen' : ''}: Erde, Langes Spiel, ${BOTS} Bots und Nationen, ${CFG.warm} Ticks Vorlauf, ${n} gemessen`);
  console.log(`  Tick: Mittel ${f2(res.tickMittel)} ms, 95 % ${f1(res.tick95)} ms, 99 % ${f1(res.tick99)} ms, längster ${f1(res.tickMax)} ms`);
  console.log('  Anteile pro Tick: ' + Object.keys(res.anteile).map((k) => `${k} ${f2(res.anteile[k])} ms`).join(', '));
  console.log(`  Nachricht Worker → Seite: Mittel ${f1(res.nachrichtMittelKB)} kB, grösste ${f1(res.nachrichtMaxKB)} kB`);
  console.log(`  Heap ${Math.round(res.heapMB)} MB, Arrays ${Math.round(res.arraysMB)} MB; ${res.reiche} Reiche, ${res.einheiten} Einheiten; Karte ${f1(res.ladenS)} s, alles ${f1(res.dauerS)} s`);
  if (TEILE) {
    const ks = Object.keys(parts).sort((a, b) => parts[b] - parts[a]).filter((k) => parts[k] / nParts >= 51.2);
    console.log('  Teile der Nachricht (kB im Mittel): ' + ks.map((k) => `${k} ${f1(parts[k] / nParts / 1024)}`).join(', '));
    let bad = 0;
    for (let t = 0; t < game.N; t++) if (game.owner[t] !== In.m.owner[t] || game.fallout[t] !== In.m.fallout[t]) bad++;
    console.log(`  Spiegel: ${bad} Felder mit anderem Besitz oder Fallout`);
  }
  if (process.env.JSON === '1') console.log('RESULT ' + JSON.stringify(res));

  // limits
  const file = path.join(__dirname, 'budget-grenzen.json');
  if (!fs.existsSync(file)) { console.log('keine Grenzen (test/budget-grenzen.json fehlt), nur gemessen'); return; }
  const lim = JSON.parse(fs.readFileSync(file, 'utf8'))[res.form];
  if (!lim) { console.log('keine Grenzen für «' + res.form + '», nur gemessen'); return; }
  let bad = 0;
  for (const k of Object.keys(lim)) {
    if (k[0] === '_') continue;
    const v = res[k];
    if (typeof v !== 'number') continue;
    const ok = v <= lim[k];
    if (!ok) bad++;
    console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${k.padEnd(18)} ${f2(v).padStart(9)}  Grenze ${lim[k]}`);
  }
  if (bad) { console.log(`FAIL: ${bad} Grenze(n) überschritten (Grund für neue Grenzen in doku/leistung.md)`); process.exit(1); }
  console.log('alle Grenzen eingehalten');
})().catch((e) => { console.error(e); process.exit(1); });
