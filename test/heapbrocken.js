// Round 12: the largest pieces of a heap snapshot (SNAP=datei node test/speicher.js), with the way
// from the root to each (the first retainer that is not weak), and the sum per kind.
//   node --max-old-space-size=8192 test/heapbrocken.js datei [anzahl=30]
const fs = require('fs');
const snap = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), N = +(process.argv[3] || 30);
const m = snap.snapshot.meta, nf = m.node_fields, ef = m.edge_fields, NF = nf.length, EF = ef.length;
const nodes = snap.nodes, edges = snap.edges, strings = snap.strings;
const iT = nf.indexOf('type'), iN = nf.indexOf('name'), iS = nf.indexOf('self_size'), iE = nf.indexOf('edge_count');
const eT = ef.indexOf('type'), eN = ef.indexOf('name_or_index'), eTo = ef.indexOf('to_node');
const ntypes = m.node_types[0], etypes = m.edge_types[0];
const count = nodes.length / NF;
const first = new Int32Array(count + 1);
for (let i = 0, e = 0; i < count; i++) { first[i] = e; e += nodes[i * NF + iE] * EF; }
first[count] = edges.length;
// one retainer per node (not weak, not from the shortcut/hidden roots if another exists)
const ret = new Int32Array(count).fill(-1), retE = new Int32Array(count).fill(-1);
for (let i = 0; i < count; i++) for (let e = first[i]; e < first[i + 1]; e += EF) {
  const t = etypes[edges[e + eT]], to = edges[e + eTo] / NF;
  if (t === 'weak' || t === 'shortcut') continue;
  if (ret[to] < 0 || (t !== 'hidden' && etypes[edges[retE[to] + eT]] === 'hidden')) { ret[to] = i; retE[to] = e; }
}
const nm = (i) => { const t = ntypes[nodes[i * NF + iT]], n = strings[nodes[i * NF + iN]]; return t === 'object' || t === 'native' ? n : t + ':' + String(n).slice(0, 30); };
const en = (e) => { const t = etypes[edges[e + eT]], v = edges[e + eN]; return t === 'element' || t === 'hidden' ? '[' + v + ']' : String(strings[v]); };
const way = (i) => { const p = []; let k = i; for (let d = 0; d < 9 && ret[k] >= 0; d++) { p.push(en(retE[k])); k = ret[k]; p.push(nm(k)); } return p.reverse().join(' > '); };
const ix = [];
for (let i = 0; i < count; i++) ix.push(i);
ix.sort((a, b) => nodes[b * NF + iS] - nodes[a * NF + iS]);
let tot = 0; for (let i = 0; i < count; i++) tot += nodes[i * NF + iS];
console.log('Knoten', count, ', zusammen', (tot / 1048576).toFixed(0), 'MB');
for (let r = 0; r < N; r++) { const i = ix[r]; console.log(((nodes[i * NF + iS]) / 1048576).toFixed(1).padStart(7), 'MB ', nm(i).padEnd(22), way(i).slice(-200)); }
const by = new Map();
for (let i = 0; i < count; i++) { const k = nm(i).slice(0, 40); by.set(k, (by.get(k) || 0) + nodes[i * NF + iS]); }
console.log('--- nach Art');
for (const [k, v] of [...by.entries()].sort((a, b) => b[1] - a[1]).slice(0, 15)) console.log((v / 1048576).toFixed(1).padStart(7), 'MB ', k);
