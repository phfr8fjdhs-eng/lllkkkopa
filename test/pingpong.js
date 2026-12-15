// Watchdog for the «ping-pong» seen in play (14.12.2026, doku/plan-playtest-14-12.md, phase 1):
// a large realm falls to a small attack in under a second, and soon after a third player who
// had nothing to do with it takes everything again.
//
// Whole games of nations and bots run in the mode «Langes Spiel», nobody steering. Every tile
// that changes hands is booked to the way it went: an attack (`tickAttack`), a pocket
// (`capturePocket`, with `enclosed` the main body), the rest of a realm (`finishOff`) or something
// else (ships, bombs). Every time a realm of at least `MIN` tiles loses `DROP` of its land within
// one second, the case is printed: who took what by which way, and the attacks on it. It is a
// ping-pong when, within 30 s, a third takes half of that piece off the winner again, and that
// within one second.
//
//   node test/pingpong.js                    europa, both combat systems, 3 seeds, 15 000 ticks
//   node test/pingpong.js grenzen welt 5 20000
//   KLASSISCH=1 node test/pingpong.js       the same in the classic game
//
// `node test/pingpong.js szene`: the case from play, built by hand. A (a person, millions of
// troops, a large realm) lies between B and C. B attacks A with 1000 troops, then C attacks B
// with 1000. Measured is what B and C take within one and within ten seconds, in both combat
// systems and with A's troops standing in three ways:
//   gleich    evenly over the whole realm (as after a long quiet)
//   frisch    the western half of the realm just taken (postGain starts every new cell empty),
//             the troops in the eastern half
//   front     all troops in the easternmost tenth (where a person draws the net in a war)
// C lies south of A and B, so once B has taken A's land it borders C.
const fs = require('fs'), path = require('path');
const src = path.join(__dirname, '..', 'src');
for (const f of ['00_util.js', '01_map.js', '02_path.js', '03_game.js', '03b_posture.js', '04_units.js', '04b_rail.js', '04c_lang.js', '05_ai.js']) require(path.join(src, f));
const G = globalThis.G;
const sharp = require('/opt/npm-tools/node_modules/sharp');

const SZENE = process.argv[2] === 'szene';
const KAMPF = process.argv[2] && process.argv[2] !== 'beide' && !SZENE ? [process.argv[2]] : ['grenzland', 'grenzen'];
const MAP = process.argv[3] || 'europa', SEEDS = +(process.argv[4] || 3), TICKS = +(process.argv[5] || 15000);
const MIN = +(process.env.MIN || 3000), DROP = 0.4, WIN = 10;
const HIT = +(process.env.ANGRIFF || 1000);
const LANG = process.env.KLASSISCH !== '1';   // KLASSISCH=1: the classic game instead of «Langes Spiel»    // szene: troops in the attacks of B and C

async function loadMap(id) {
  const maps = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'build', 'maps.json'), 'utf8'));
  const m = maps.find((x) => x.id === id);
  const raw = await sharp(Buffer.from(m.png, 'base64')).raw().toBuffer({ resolveWithObject: true });
  const ch = raw.info.channels, cls = new Uint8Array(m.w * m.h);
  for (let i = 0; i < cls.length; i++) cls[i] = Math.round(raw.data[i * ch] / 85);
  return G.buildMap(m.w, m.h, cls, 12345, { id: m.id, name: m.name, nations: m.nations, lat: m.lat, lon: m.lon });
}

// ---------- booking every conquered tile to its way ----------
const P = G.Game.prototype;
let way = 'sonst', book = null, pocketInfo = null;
const wrap = (name, tag, before) => {
  const f = P[name];
  P[name] = function () {
    const was = way; way = tag;
    if (before) before.apply(this, arguments);
    try { return f.apply(this, arguments); } finally { way = was; }
  };
};
wrap('tickAttack', 'angriff');
wrap('finishOff', 'rest');
// a pocket: also note how big the cluster of border tiles was that set it off, against what fell
wrap('capturePocket', 'kessel', function (p, cl) { pocketInfo = { victim: p.id, border: cl.length, tilesBefore: p.tiles, main: this._mainCl === cl }; });
const enc = P.enclosed;
P.enclosed = function (p, cl) { const r = enc.apply(this, arguments); if (r) this._mainCl = cl; return r; };
// the density of the cell (`dk`) every tile taken by an attack on a realm was paid with
let lastDk = -1;
const tt = P.tileTime;
P.tileTime = function (speed, R, dk) { if (way === 'angriff') lastDk = dk; return tt.apply(this, arguments); };
const DK = [0.01, 0.1, 0.3, 1, 1e9], DKN = ['dk<0.01', '<0.1', '<0.3', '<1', '>=1'];
const conq = P.conquer;
P.conquer = function (p, t) {
  const prev = this.owner[t];
  if (book && prev && prev !== p.id) {
    const k = prev + '>' + p.id + ':' + way;
    book.set(k, (book.get(k) || 0) + 1);
    if (way === 'angriff' && lastDk >= 0) { const kd = prev + '>' + p.id + ':dk' + DK.findIndex((v) => lastDk < v); book.set(kd, (book.get(kd) || 0) + 1); }
    lastDk = -1;
    if (way === 'kessel' && pocketInfo) { const s = book.pocket || (book.pocket = []); if (!s.includes(pocketInfo)) s.push(pocketInfo); }
  }
  return conq.apply(this, arguments);
};

function name(g, id) { const p = g.players[id]; return p ? p.name + '#' + id + (p.type === G.PT.BOT ? '(Bot)' : p.type === G.PT.NATION ? '(Nation)' : '') : '?'; }

async function main() {
  if (SZENE) return szene();
  const map = await loadMap(MAP);
  let cases = 0, pongs = 0;
  const sum = {};
  for (const kampf of KAMPF) {
    for (let s = 0; s < SEEDS; s++) {
      const g = new G.Game(map, { seed: 101 + s, bots: 60, difficulty: 2, lang: LANG, kampf: kampf, spawnTicks: 10 });
      g.setup(null);
      const hist = [];        // per tick: tiles of every player and the bookings of that tick
      let found = 0;
      // ping-pong proper: B took a big piece of X; within 30 s a third C takes half of it off B again,
      // within one second
      const watch = [];
      for (let i = 0; i < TICKS; i++) {
        book = new Map(); pocketInfo = null;
        // attacks on every realm before the tick: who, with how much
        const att = new Map();
        for (const at of g.attacks) if (at.active && at.tid) { const l = att.get(at.tid) || []; l.push([at.a.id, Math.round(at.troops)]); att.set(at.tid, l); }
        g.tick(); g.dirtyN = 0; g.dirtyFlag.fill(0); g.events.length = 0;
        for (let w = watch.length - 1; w >= 0; w--) {
          const x = watch[w];
          for (const [key, v] of book) {
            const m = /^(\d+)>(\d+):(\w+)$/.exec(key);
            if (!m || +m[1] !== x.b || +m[2] === x.x) continue;
            const kk = m[3].startsWith('dk') ? '      davon bei ' + DKN[+m[3].slice(2)] : '      an ' + name(g, +m[2]) + ' per ' + m[3];
            x.by[kk] = (x.by[kk] || 0) + v;
            if (!m[3].startsWith('dk')) x.now += v;
          }
          // what it lost to a third within the last second
          x.win.push(x.now); x.now = 0; if (x.win.length > 10) x.win.shift();
          x.lost = x.win.reduce((a, b) => a + b, 0);
          for (const at of g.attacks) if (at.active && at.tid === x.b && at.a.id !== x.x) x.att.set(at.a.id, Math.max(x.att.get(at.a.id) || 0, Math.round(at.troops)));
          if (x.lost >= x.gain / 2) { pongs++; console.log('   PING-PONG: ' + name(g, x.b) + ' verliert ' + x.lost + ' Felder in 1 s, ' + ((g.ticks - x.t) / 10).toFixed(0) + ' s nachdem es ' + x.gain + ' von ' + name(g, x.x) + ' nahm'); for (const k of Object.keys(x.by).sort()) console.log(k + ': ' + x.by[k]); console.log('      Angriffe auf ' + name(g, x.b) + ': ' + [...x.att].map((e) => name(g, e[0]) + ' mit ' + e[1]).join(', ') + '; ' + name(g, x.b) + ' hat ' + Math.round(g.players[x.b].troops) + ' Truppen, ' + g.players[x.b].tiles + ' Felder'); watch.splice(w, 1); }
          else if (g.ticks - x.t > 300) watch.splice(w, 1);
        }
        const tiles = g.players.map((p) => p ? p.tiles : 0), troops = g.players.map((p) => p ? Math.round(p.troops) : 0);
        hist.push({ tick: g.ticks, tiles: tiles, troops: troops, book: book, att: att });
        if (hist.length > WIN + 1) hist.shift();
        const h0 = hist[0];
        for (let id = 1; id < tiles.length; id++) {
          if (h0.tiles[id] < MIN || h0.tiles[id] - tiles[id] < DROP * h0.tiles[id]) continue;
          // a case: sum up the bookings since h0 that took from this realm
          const by = {}, dks = {};
          let pk = [];
          for (let k = 1; k < hist.length; k++) {
            for (const [key, v] of hist[k].book) {
              const [fromTo, w] = key.split(':'), [from, to] = fromTo.split('>');
              if (+from !== id) continue;
              if (w.startsWith('dk')) {
                const kk = '      davon bei ' + DKN[+w.slice(2)];
                dks[kk] = (dks[kk] || 0) + v;
                if (+w.slice(2) === 0) sum[kampf + ' angriff dk<0.01'] = (sum[kampf + ' angriff dk<0.01'] || 0) + v;
                continue;
              }
              const kk = name(g, +to) + ' per ' + w;
              by[kk] = (by[kk] || 0) + v;
              sum[kampf + ' ' + w] = (sum[kampf + ' ' + w] || 0) + v;
            }
            if (hist[k].book.pocket) pk = pk.concat(hist[k].book.pocket.filter((x) => x.victim === id));
          }
          cases++; found++;
          console.log('\n[' + kampf + ', Seed ' + (101 + s) + ', Tick ' + h0.tick + '–' + g.ticks + '] ' + name(g, id) + ': ' + h0.tiles[id] + ' → ' + tiles[id] + ' Felder, Truppen ' + h0.troops[id] + ' → ' + troops[id]);
          for (const k in by) console.log('   ' + k + ': ' + by[k] + ' Felder');
          for (const k of Object.keys(dks).sort()) console.log(k + ': ' + dks[k]);
          for (const x of pk) console.log('   Kessel: Randcluster ' + x.border + ' Felder, Reich davor ' + x.tilesBefore + (x.main ? ', HAUPTKÖRPER (enclosed)' : ''));
          const am = new Map();
          for (let k = 0; k < hist.length; k++) for (const a of (hist[k].att.get(id) || [])) am.set(a[0], Math.max(am.get(a[0]) || 0, a[1]));
          const at = [...am];
          console.log('   Angriffe darauf (grösste Truppen im Fenster): ' + (at.length ? at.map((a) => name(g, a[0]) + ' mit ' + a[1]).join(', ') : 'keine'));
          // the main taker of this fall is watched for 30 s
          const takers = new Map();
          for (let k = 1; k < hist.length; k++) for (const [key, v] of hist[k].book) { const m = /^(\d+)>(\d+):(angriff|kessel|rest|sonst)$/.exec(key); if (m && +m[1] === id) takers.set(+m[2], (takers.get(+m[2]) || 0) + v); }
          let tb = 0, tg = 0;
          for (const [b, v] of takers) if (v > tg) { tg = v; tb = b; }
          if (tb) watch.push({ x: id, b: tb, gain: tg, t: g.ticks, lost: 0, now: 0, win: [], by: {}, att: new Map() });
          hist.length = 0;    // do not report the same fall twice
          break;
        }
      }
      const alive = g.players.filter((p) => p && p.alive && p.type !== G.PT.BOT).sort((a, b) => b.tiles - a.tiles).slice(0, 4);
      console.log('== ' + kampf + ' Seed ' + (101 + s) + ': ' + found + ' Fälle; grösste Nationen am Ende: ' + alive.map((p) => p.name + ' ' + p.tiles).join(', '));
    }
  }
  console.log('\nFälle insgesamt: ' + cases + ', davon Ping-Pong (der Sieger verliert in den 30 s danach die Hälfte innert 1 s an einen Dritten): ' + pongs);
  console.log('Felder in den Fällen nach Weg:', sum);
}

// ---------- the case from play, by hand ----------
function szene() {
  return loadMap('welt').then((map) => {
    console.log('Szene: A (Mensch, 2 Mio. Truppen), B im Westen, C im Süden von beiden; B und C je 200K Truppen daheim. B greift A mit ' + HIT + ' an, 1 s danach greift C B mit ' + HIT + ' an.');
    console.log('Gemessen: Felder, die B von A und C von B nehmen, nach 1 s und nach 10 s; dazu was vom Angriff von B nach 1 s übrig ist.\n');
    const rows = [];
    for (const kampf of ['grenzland', 'grenzen']) for (const stand of ['gleich', 'frisch', 'front']) rows.push(play(map, kampf, stand));
    let bad = 0;
    for (const r of rows) {
      console.log((r.kampf + ' / ' + r.stand).padEnd(22) + ' A ' + r.aTiles + ' Felder' +
        ' | B nimmt von A: 1 s ' + r.b1 + ' (Angriff übrig ' + r.bLeft + '), 10 s ' + r.b10 +
        ' | C nimmt von B: 1 s ' + r.c1 + ', 10 s ' + r.c10 + (r.cA ? ', von A ' + r.cA : '') +
        ' | davon per Kessel ' + r.pocket + ', per Rest ' + r.rest + (r.aDead ? ' | A ist tot' : ''));
      if (r.b10 > 0.2 * r.aTiles) bad++;
    }
    console.log('\nPing-Pong (B nimmt mit ' + HIT + ' Truppen mehr als 20 % von A): ' + bad + ' von ' + rows.length + ' Fällen');
    process.exit(bad ? 1 : 0);
  });
}
function play(map, kampf, stand) {
  const g = new G.Game(map, { seed: 11, bots: 0, difficulty: 1, spawnTicks: 10, lang: true, kampf: kampf });
  g.setup({ name: 'A', color: [220, 60, 50] });
  const A = g.human, W = g.W, N = g.N, land = map.land;
  let seed = -1;
  for (let r = 0; r < 400 && seed < 0; r++) { const t = Math.round(g.H * 0.3) * W + Math.round(W * 0.72) + r; if (land[t] && g.canSpawnAt(t)) seed = t; }
  g.spawn(A, seed);
  while (g.phase !== 'play') g.tick();
  for (const p of g.players) if (p) p.ai = null;
  g.troopGrowth = function () { return 0; };
  g.immuneUntil = 0;
  const nat = g.players.filter((p) => p && p !== A && p.alive && p.type === G.PT.NATION), B = nat[0], C = nat[1];
  // a blob of land: C its southern strip, of the rest B the west and A everything else
  const nb = 600, na = 20000, nc = 1500, seen = new Uint8Array(N), q = [seed];
  seen[seed] = 1;
  for (let i = 0; i < q.length && q.length < nb + na + nc; i++) {
    const t = q[i];
    for (const n of [t - 1, t + 1, t - W, t + W]) if (n >= 0 && n < N && land[n] && !seen[n] && q.length < nb + na + nc) { seen[n] = 1; q.push(n); }
  }
  q.sort((x, y) => y - x);
  const south = q.slice(0, nc), restQ = q.slice(nc).sort((x, y) => (x % W) - (y % W) || x - y);
  for (let t = 0; t < N; t++) if (g.owner[t] && !seen[t]) g.relinquish(t);
  for (const t of south) g.conquer(C, t);
  for (let i = 0; i < restQ.length; i++) g.conquer(i < nb ? B : A, restQ[i]);
  for (const p of g.players) if (p && p.alive && !p.tiles) g.kill(p);
  A.troops = 2e6; B.troops = 201000; C.troops = 201000;     // B and C keep 200K at home, evenly
  for (const p of [B, C]) { let h = 0; for (const c of p.post.cells.values()) { c.u = c.n; h += c.u; } p.post.H = h; }
  // A's troops stand as asked
  const cells = [...A.post.cells.values()], cx = (c) => c.id % g.CW;
  cells.sort((x, y) => cx(x) - cx(y));
  let H = 0;
  cells.forEach((c, i) => {
    const f = i / cells.length;
    c.u = stand === 'gleich' ? c.n : stand === 'frisch' ? (f < 0.5 ? 0 : c.n * 2) : (f > 0.9 ? c.n * 10 : 0);
    H += c.u;
  });
  A.post.H = H;
  A.post.autoAt = 1e9;      // the person does not touch the net meanwhile
  const ticks = (n, f) => { for (let k = 0; k < n; k++) { if (f) f(); g.tick(); g.dirtyN = 0; g.dirtyFlag.fill(0); g.events.length = 0; } };
  const hold = () => { A.troops = Math.max(A.troops, 2e6); };
  const firstTile = (from, to) => { for (const b of from.border) for (const n of [b - 1, b + 1, b - W, b + W]) if (g.owner[n] === to.id) return n; return -1; };
  const aTiles = A.tiles;
  book = new Map();
  // tiles that went from one player to another, by any way (or by the way given)
  const count = (from, to, w) => { let n = 0; for (const [k, v] of book) { const m = /^(\d+)>(\d+):(\w+)$/.exec(k); if (m && +m[1] === from.id && (!to || +m[2] === to.id) && (!w || m[3] === w)) n += v; } return n; };
  g.attack(B, A.id, HIT, -1, firstTile(B, A));
  const bAt = B.out.find((x) => x.active);
  ticks(10, hold); const b1 = count(A, B), bLeft = bAt && bAt.active ? Math.round(bAt.troops) : 0;
  // «kurz danach»: C attacks what B has just taken, one second after B
  const ct = firstTile(C, B);
  let c1 = 0, c10 = 0, cA = 0, cAt = null;
  if (ct >= 0) { g.attack(C, B.id, HIT, -1, ct); cAt = true; }
  ticks(10, hold); if (cAt) c1 = count(B, C);
  ticks(80, hold); const b10 = count(A, B); if (cAt) { c10 = count(B, C); cA = count(A, C); }
  const pocket = count(A, null, 'kessel') + count(B, null, 'kessel'), rest = count(A, null, 'rest') + count(B, null, 'rest');
  book = null;
  return { kampf: kampf, stand: stand, aTiles: aTiles, b1: b1, bLeft: bLeft, b10: b10, c1: c1, c10: c10, cA: cA, pocket: pocket, rest: rest, aDead: !A.alive };
}
main();
