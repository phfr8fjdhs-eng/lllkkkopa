// A whole late round without a browser (24.12.2026, «ab Minute 40 laggt es»): the Earth, «Langes Spiel»
// with cells, through the worker and the mirror; every 5 minutes what a tick costs, by part, the message
// to the page and laying it in, how many units and buildings there are, and what the biggest realms own.
//   node --max-old-space-size=6144 test/spaet.js [minutes=45] [seed=7] [bots=400]
//   PROF=1: a CPU profile of the last 300 ticks, by function; ROOT=<worktree> another state of the code
const fs = require('fs'), path = require('path'), v8 = require('v8');
const root = path.resolve(process.env.ROOT || path.join(__dirname, '..'));
for (const f of ['00_util.js', '01_map.js', '02_path.js', '03_game.js', '03b_posture.js', '04_units.js', '04b_rail.js', '04c_lang.js', '05_ai.js', '05b_sync.js']) require(path.join(root, 'src', f));
const G = globalThis.G, UT = G.UT, PT = G.PT;
const sharp = require(process.env.SHARP || '/opt/npm-tools/node_modules/sharp');
const MIN = +(process.argv[2] || 45), SEED = +(process.argv[3] || 7), BOTS = +(process.argv[4] || 400);
async function gray(b64) {
  const r = await sharp(Buffer.from(b64, 'base64'), { limitInputPixels: false }).raw().toBuffer({ resolveWithObject: true });
  const ch = r.info.channels, n = r.info.width * r.info.height, out = new Uint8Array(n);
  if (ch === 1) out.set(r.data); else for (let i = 0; i < n; i++) out[i] = r.data[i * ch];
  return out;
}

(async () => {
  const def = JSON.parse(fs.readFileSync(path.join(root, 'build', 'erde.json'), 'utf8'));
  const map = G.buildWorld(def, await gray(def.png), await gray(def.mag), await gray(def.hgt), { isles: true });
  let game = null;
  const setup = G.Game.prototype.setup;
  G.Game.prototype.setup = function () { game = this; return setup.apply(this, arguments); };
  const now = () => performance.now(), cur = {}, sum = {}, top = {};
  // the parts of a tick (each its own time, less the parts inside it)
  const stack = [];
  const wrap = (obj, name, grp) => {
    const o = obj[name]; if (!o) return;
    grp = grp || name;
    obj[name] = function () {
      const a = now(); stack.push(0);
      try { return o.apply(this, arguments); } finally { const d = now() - a, inner = stack.pop(); cur[grp] = (cur[grp] || 0) + d - inner; if (stack.length) stack[stack.length - 1] += d; }
    };
  };
  const GP = G.Game.prototype;
  for (const n of ['tickAttack', 'removeClusters', 'shrinkBox', 'postTick', 'tickUnit', 'pathStep', 'tickRail', 'tickDiplomacy', 'reap', 'langTick', 'langResearch', 'tickDeliveries', 'rebuildRails', 'cloakScan']) wrap(GP, n);
  wrap(G.AI.prototype, 'tick', 'AI');
  let tickMs = 0;
  { const o = GP.tick; GP.tick = function () { const a = now(); try { return o.apply(this, arguments); } finally { tickMs += now() - a; } }; }
  const In = new G.SyncIn(map);
  let bytes = 0, lay = 0;
  const scope = { postMessage: function (msg) {
    if (msg.k === 'ready') { In.apply(structuredClone(msg)); return; }
    const buf = v8.serialize(msg); bytes += buf.length;
    const m = v8.deserialize(buf), a = now(); In.apply(m); lay += now() - a;
  } };
  G.simWorker(scope);
  scope.onmessage({ data: { k: 'init', map: G.mapUnpack(G.mapPack(map, true)), opts: { seed: SEED, bots: BOTS, difficulty: 1, spawnTicks: 10, autoSpawn: true, nations: true, lang: true, zellen: true, kampf: 'grenzland', pfeile: true, bahn: true, hafen: true }, people: { name: 'Ich' } } });
  let ts = [], whole = 0;
  const M = (v) => v >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : (v / 1e3).toFixed(0) + 'K', p1 = (v) => v.toFixed(1);
  const f0 = new Map();
  let ses = null;
  for (let i = 1; i <= MIN * 600; i++) {
    if (process.env.PROF && i === MIN * 600 - 299) { const I = require('inspector'); ses = new I.Session(); ses.connect(); ses.post('Profiler.enable'); ses.post('Profiler.setSamplingInterval', { interval: 500 }); ses.post('Profiler.start'); }
    for (const k in cur) cur[k] = 0;
    tickMs = 0;
    const a = now();
    scope.onmessage({ data: { k: 'step', ticks: [[]] } });
    whole += now() - a; ts.push(tickMs);
    for (const k in cur) { sum[k] = (sum[k] || 0) + cur[k]; top[k] = Math.max(top[k] || 0, cur[k]); }
    if (i % 3000 && i !== MIN * 600) continue;
    const n = ts.length; ts.sort((x, y) => x - y);
    const by = {}; for (const u of game.units) if (u.active) by[G.UNAME[u.type] || u.type] = (by[G.UNAME[u.type] || u.type] || 0) + 1;
    const lv = game.players.reduce((s, p) => s + (p && p.alive ? 1 : 0), 0);
    console.log(`== Minute ${i / 600}: ${lv} Reiche, Tick ${p1(ts.reduce((s, v) => s + v, 0) / n)} ms (95 % ${p1(ts[Math.floor(n * 0.95)])}, längster ${p1(ts[n - 1])}), Schritt ganz ${p1(whole / n)}, Nachricht ${p1(bytes / n / 1024)} kB, einlegen ${lay / n < 0.05 ? '0.0' : p1(lay / n)} ms, Heap ${Math.round(process.memoryUsage().heapUsed / 1e6)} MB`);
    console.log('   ' + Object.keys(sum).sort((x, y) => sum[y] - sum[x]).slice(0, 9).map((k) => k + ' ' + (sum[k] / n).toFixed(2) + ' (max ' + top[k].toFixed(0) + ')').join(', '));
    console.log('   ' + Object.keys(by).sort((x, y) => by[y] - by[x]).map((k) => k + ' ' + by[k]).join(', '));
    const big = game.players.filter((p) => p && p.alive && p.type !== PT.BOT).sort((x, y) => y.tiles - x.tiles).slice(0, 6);
    for (const p of big) { const st = p.units.filter((u) => u.type === UT.CITY), was = f0.get(p.id) || 0, e = (p.earned || 0); console.log('     ' + p.name.padEnd(20) + (p.tiles / map.landTiles * 100).toFixed(1).padStart(5) + ' %  Truppen ' + M(p.troops / 10).padStart(6) + '  Gold ' + M(p.gold).padStart(6) + '  Städte ' + st.length + ' (Stufen ' + st.reduce((s, u) => s + (u.level || 1), 0) + ')'); }
    ts = []; whole = bytes = lay = 0; for (const k in sum) { sum[k] = 0; top[k] = 0; }
    if (ses && i === MIN * 600) ses.post('Profiler.stop', (e, r) => {
      const N = new Map(), par = new Map(), self = new Map(), inc = new Map();
      for (const x of r.profile.nodes) { N.set(x.id, x.callFrame.functionName + ':' + (x.callFrame.lineNumber + 1)); for (const c of x.children || []) par.set(c, x.id); }
      r.profile.samples.forEach((q, j) => { const d = (r.profile.timeDeltas[j] || 0) / 1000 / 300; self.set(N.get(q), (self.get(N.get(q)) || 0) + d); const s2 = new Set(); for (let c = q; c !== undefined; c = par.get(c)) s2.add(N.get(c)); for (const k of s2) inc.set(k, (inc.get(k) || 0) + d); });
      const t = (m, k) => [...m].sort((a, b) => b[1] - a[1]).slice(0, k).map(([a, b]) => a + ' ' + b.toFixed(2)).join(' | ');
      console.log('ms pro Tick, selbst: ' + t(self, 30)); console.log('mit allem darin: ' + t(inc, 45));
    });
    if (game.winner) { console.log('Sieger ' + game.winner.name); break; }
  }
})().catch((e) => { console.error(e); process.exit(1); });
