// Flags (src/06v_flaggen.js): every nation of every map has one, every recipe uses known steps and colours, one's own flag
// is a valid word, junk from the network is refused (G.flagOk), and the flag reaches the player and the room.
//   node test/flaggen.js
const path = require('path'), fs = require('fs'), src = path.join(__dirname, '..', 'src');
for (const f of ['00_util.js', '01_map.js', '02_path.js', '03_game.js', '03b_posture.js', '04_units.js', '04b_rail.js', '04c_lang.js', '05_ai.js', '06v_flaggen.js', '08_net.js']) require(path.join(src, f));
const G = globalThis.G, F = G.Flaggen; let bad = 0;
const check = (n, ok, t) => { console.log((ok ? 'ok   ' : 'FAIL ') + n + (t ? ': ' + t : '')); if (!ok) bad++; };
// a canvas that only listens: it throws on a colour it does not know
let fills = 0;
const ctx = new Proxy({}, { get: (o, k) => k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : k in o ? o[k] : (...a) => { if (a.some((v) => typeof v === 'number' && !isFinite(v))) throw new Error(String(k) + ' ' + a); if (k === 'fill' || k === 'fillRect' || k === 'stroke') fills++; }, set: (o, k, v) => { if (/Style/.test(k) && v === undefined) throw new Error('colour'); o[k] = v; return true; } });
globalThis.document = { createElement: () => ({ getContext: () => ctx, toDataURL: () => 'data:' }) };
const draws = (c) => { fills = 0; try { F.pic(c, 20); } catch (e) { return false; } return fills > 2; };
const wrong = F.codes.filter((c) => !draws(c) || G.flagOk(c) !== c);
check('Länder', !wrong.length, F.codes.length + ' Flaggen ' + wrong.join(' '));
const html = fs.readFileSync(path.join(__dirname, '..', 'build', 'pixel.html'), 'utf8'), need = new Set(['AQ']);
for (const m of html.matchAll(/\["[^"\]]{2,40}",\s*[\d.-]+,\s*[\d.-]+,\s*[\d.]+,\s*"([A-Z]{2})"/g)) need.add(m[1]);
const miss = [...need].filter((c) => !F.has(c));
check('jede Nation der Karten hat eine', need.size > 150 && !miss.length, need.size + ' Nationen ' + miss.join(' '));
let own = 0, all = 0;
for (const p in F.PATTERNS) for (const s in F.SIGNS) { all++; const c = '~' + p + 'rwb' + s + 'y'; if (G.flagOk(c) === c && draws(c)) own++; }
const had = new Set();   // the same one rolled again comes from the store of F.pic and paints nothing: each is checked once
while (had.size < 200) { const c = F.random(); if (had.has(c)) continue; had.add(c); if (/^~.rwb.y$/.test(c)) continue; all++; if (G.flagOk(c) === c && draws(c)) own++; }
check('eigene Flaggen', own === all, own + ' von ' + all);
const junk = [undefined, null, 5, {}, 'ch', 'CHX', '~abc', '~abcdefg', '"><img src=x>', ['CH']];
check('Unsinn aus dem Netz wird leer', junk.every((j) => G.flagOk(j) === ''));
// the room: a guest's flag goes to the host, checked, and with the list of players to everyone
const S = Object.create(G.Session.prototype), sent = [];
Object.assign(S, { host: true, started: false, players: [], me: { id: 'h' }, on: { lobby() {} }, toAll: (m) => sent.push(m) });
S.fromGuest({ t: 'join', id: 'a', name: 'A', color: 1, flag: '~crwbay' }); S.fromGuest({ t: 'join', id: 'b', name: 'B', color: 2, flag: '<b>' });
check('Raum', S.players[0].flag === '~crwbay' && S.players[1].flag === '' && sent[1].players[0].flag === '~crwbay');
const map = G.buildMap(160, 100, G.randomClassMap(160, 100, 5), 5, { id: 'zufall', name: 'T', nations: [] });
const sum = (fl) => { const g = new G.Game(map, { seed: 9, bots: 5, difficulty: 1, me: 0, lang: true }); g.setup([{ name: 'A', flag: fl }]); for (let i = 0; i < 100; i++) g.tick(); return [g.human.flag, g.players.map((p) => p && p.tiles).join()]; };
const a = sum('CH'), b = sum(''); check('Spieler trägt sie, das Spiel bleibt gleich', a[0] === 'CH' && b[0] === '' && a[1] === b[1]);
process.exit(bad ? 1 : 0);
