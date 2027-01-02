// «Rework», the economy over whole matches: takes what test/land.js has written (KURVE=<file>.json), checks the shape of
// the curve and paints it.  Call: node test/geldkurve.js <picture.png> <a.json> [b.json …]
//   KURVE=/tmp/a.json node --max-old-space-size=4096 test/land.js 100 5      (one match, half an hour)
// What is asked for (Lenno, 2.1.2027, doku/welt.md, «Geld»): every purchase counts from the first minute to the last, so income
// grows some ten-fold after minute 8 and not sixty-fold; a match lasts 60 to 80 minutes;
// money goes into arms, research and air defence too, not only into towns; the strong are richer, the poor still in it.
'use strict';
const fs = require('fs'), out = process.argv[2], sets = process.argv.slice(3).map(function (f) { return JSON.parse(fs.readFileSync(f, 'utf8')); });
if (!out || !sets.length) { console.log('node test/geldkurve.js <bild.png> <a.json> [b.json …]'); process.exit(1); }
const med = function (l) { l = l.filter(isFinite).sort(function (a, b) { return a - b; }); return l.length ? l[l.length >> 1] : NaN; };
const mins = []; for (const s of sets) for (const r of s.rows) if (r.m && !mins.includes(r.m)) mins.push(r.m); mins.sort(function (a, b) { return a - b; });
const rowAt = function (s, m) { return s.rows.find(function (r) { return r.m === m; }); };
const at = function (m, f) { return med(sets.map(function (s) { const r = rowAt(s, m); return r ? f(r) : NaN; })); };
const P = mins.map(function (m) { return { m: m, low: at(m, function (r) { return r.inc[0]; }), mid: at(m, function (r) { return r.inc[1]; }), high: at(m, function (r) { return r.inc[2]; }), top: at(m, function (r) { return r.inc[3]; }), wars: at(m, function (r) { return r.wars; }), lv: at(m, function (r) { return r.lv; }), n: at(m, function (r) { return r.n; }) }; });
const near = function (m) { let b = P[0]; for (const p of P) if (Math.abs(p.m - m) < Math.abs(b.m - m)) b = p; return b; }, last = P[P.length - 1].m;
const share = function (keys, a, b) { let s = 0, t = 0; for (const q of sets) for (const r of q.rows) if (r.m > a && r.m <= b) for (const k in r.out) { t += r.out[k]; if (keys.includes(k)) s += r.out[k]; } return t ? s / t : 0; };
const M = function (n) { return n >= 1e9 ? (n / 1e8).toFixed(1) + 'K' : String(Math.round(n / 1e5)); };
let bad = 0; const ok = function (name, is, more) { console.log((is ? 'gut     ' : 'SCHLECHT') + ' ' + name + ': ' + more); if (!is) bad++; };
console.log('Minute  Arme   Mitte   Reiche   Reichster  Kriege'); for (const p of P) if (p.m % 8 === 0) console.log(String(p.m).padStart(4), M(p.low).padStart(9), M(p.mid).padStart(9), M(p.high).padStart(9), M(p.top).padStart(9), String(p.wars).padStart(6));
const e = near(8), k = near(24), h = near(Math.min(60, last)), z = near(last);
ok('Am Anfang ist Geld knapp', e.mid < 150e6, 'eine Minute reicht für einen Zerstörer, nicht mehr, ' + M(e.mid) + ' pro Minute bei Minute ' + e.m);
ok('Danach wächst es spürbar', k.mid / e.mid > 3 && k.mid / e.mid < 6, 'mal ' + (k.mid / e.mid).toFixed(1) + ' von Minute ' + e.m + ' bis ' + k.m);
ok('Und bleibt im Rahmen', h.mid / k.mid > 1.3 && h.mid / k.mid < 4, 'mal ' + (h.mid / k.mid).toFixed(1) + ' von Minute ' + k.m + ' bis ' + h.m);
ok('Am Anfang weniger Krieg als später', e.wars < 70, e.wars + ' Reiche im Krieg bei Minute ' + e.m + ', am meisten ' + Math.max.apply(null, P.map(function (p) { return p.wars; })));
ok('Der Abstand bleibt spielbar', near(40).high / near(40).mid < 4, 'die Reichen haben bei Minute 40 mal ' + (near(40).high / near(40).mid).toFixed(1) + ' so viel wie die Mitte');
const W = [['Städte, Fabriken, Häfen', ['build']], ['Forschung', ['tech']], ['Waffen und Abwehr', ['arms', 'war']], ['Einkauf von Gütern', ['buy']]];
for (const w of W) console.log('  ' + w[0].padEnd(26) + [[0, 15], [15, 35], [35, 55], [55, 200]].map(function (q) { return Math.round(100 * share(w[1], q[0], q[1])) + ' %'; }).join('  ') + '   (bis 15, bis 35, bis 55, danach)');
ok('Städte allein sind nicht alles', share(['build'], 20, 200) < 0.45, Math.round(100 * share(['build'], 20, 200)) + ' % nach Minute 20');
ok('Waffen und Forschung lohnen sich', share(['arms', 'tech', 'war'], 20, 200) > 0.35, Math.round(100 * share(['arms', 'tech', 'war'], 20, 200)) + ' % nach Minute 20');
for (const s of sets) console.log('  Startwert ' + s.seed + ': ' + (s.win ? 'Sieg bei Minute ' + s.win.toFixed(0) : 'kein Sieger bis Minute ' + s.rows[s.rows.length - 1].m));
// ---------- the picture: income a minute on a scale in steps of ten, prices as marks at the right ----------
const w = 1160, hh = 720, L = 92, R = 268, T = 96, B = 66, y0 = 3e6, y1 = Math.pow(10, Math.ceil(Math.log10(Math.max(z.top, 1.6e10)) * 2) / 2), m1 = Math.max(last, 20);
const X = function (m) { return L + (w - L - R) * m / m1; }, Y = function (v) { return T + (hh - T - B) * (1 - Math.log(Math.max(v, y0) / y0) / Math.log(y1 / y0)); };
const line = function (k) { return P.map(function (p, i) { return (i ? 'L' : 'M') + X(p.m).toFixed(1) + ' ' + Y(p[k]).toFixed(1); }).join(''); };
const ink = '#191919', soft = '#666666', tx = function (x, y, s, o) { return '<text x="' + x + '" y="' + y + '" fill="' + (o && o.c || soft) + '" font-size="' + (o && o.s || 15) + '"' + (o && o.b ? ' font-weight="600"' : '') + (o && o.a ? ' text-anchor="' + o.a + '"' : '') + '>' + s + '</text>'; };
let g = ''; for (const v of [1e7, 1e8, 1e9, 1e10, 1e11]) if (v < y1) g += '<path d="M' + L + ' ' + Y(v) + 'H' + (w - R) + '" stroke="#e7e7e7"/>' + tx(L - 12, Y(v) + 5, M(v).replace('.0', ''), { a: 'end' });
for (let m = 0; m <= m1; m += 10) g += tx(X(m), hh - B + 26, m, { a: 'middle' }); g += tx(X(m1 / 2), hh - 14, 'Minute der Partie', { a: 'middle' });
const S = [['top', '#f47230', 'Reichster'], ['mid', '#257de0', 'Mittleres Reich'], ['low', '#00b894', 'Arme (unterste 10 %)']];
for (const s of S) g += '<path d="' + line(s[0]) + '" fill="none" stroke="' + s[1] + '" stroke-width="2.5" stroke-linejoin="round"/>';
S.forEach(function (s, i) { const x = L + i * 190; g += '<path d="M' + x + ' 74h22" stroke="' + s[1] + '" stroke-width="3"/>' + tx(x + 30, 79, s[2], { c: ink }); });
const marks = [[20e6, 'Panzer, A-10'], [38e6, 'Jäger F-16'], [140e6, 'Tarnjäger F-22'], [320e6, 'U-Boot'], [1.1e9, 'Flugzeugträger'], [2e9, 'Atombombe'], [6e9, 'Wasserstoffbombe']];
for (const q of marks) if (q[0] < y1) g += '<path d="M' + (w - R) + ' ' + Y(q[0]) + 'h10" stroke="' + soft + '"/>' + tx(w - R + 16, Y(q[0]) + 5, q[1], { c: ink }) + tx(w - 8, Y(q[0]) + 5, M(q[0]).replace('.0', ''), { a: 'end' });
const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + hh + '" viewBox="0 0 ' + w + ' ' + hh + '" font-family="Inter,Helvetica,Arial,sans-serif"><rect width="100%" height="100%" fill="#ffffff"/>' + tx(L, 34, 'Einkommen pro Minute über eine Partie', { c: ink, s: 23, b: 1 }) + tx(L, 55, 'Jede Linie nach oben ist zehnmal so viel. ' + (sets.length > 1 ? 'Mitte aus ' + sets.length + ' Partien.' : 'Eine Partie.'), {}) + tx(w - R + 16, 79, 'Was es kostet', { c: ink, b: 1 }) + g + '</svg>';
(async function () {
  const b = await require('playwright').chromium.launch(), p = await (await b.newContext({ viewport: { width: w, height: hh }, deviceScaleFactor: 2 })).newPage();
  await p.setContent('<body style="margin:0">' + svg); await p.screenshot({ path: out }); await b.close();
  console.log(bad ? bad + ' schlecht' : 'alles gut'); process.exit(bad ? 1 : 0);
})();
