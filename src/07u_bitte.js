// «Rework», plan 12, steps 3 and 4 (2.1.2027): asking on the screen (src/04y_bitte.js) and the top chip works (src/04z_chipwerk.js).
//   rows   the lines in the card at the pointer: an enemy: «Verbündete rufen»; anybody else: «Um etwas bitten»
//   page   the same with every possible target on the page «Länder», tab «Bitten»
//   live   a request to me: a question with yes and no at the edge, with what a yes means
//   top    the line in the card of a factory, topPage the part of the page «Chips», draw its sign on the map
// Reads the game and never changes it; orders go through G.ui.order.
(function (G) {
  'use strict';
  const B = G.Bitte = {}, UT = G.UT, PT = G.PT, fmt = G.fmt, esc = function (t) { return G.ui.esc(t); };
  const real = function (q) { return q && q.alive && q.type !== PT.BOT; };
  const KIND = [['hilf', 'sword', 'Hilf mir gegen '], ['mit', 'sword', 'Greif mit mir an: '], ['sperr', 'lock', 'Verkauf nichts mehr an ']];
  const mine = function (h, q, k, z) { return (h.bit || []).find(function (e) { return e.q === q.id && e.g === k && e.z === (z ? z.id : 0); }); };
  // [class, words]: how it stands with this request, or how q would answer now
  B.says = function (g, h, q, k, z) {
    const e = mine(h, q, k, z), no = g.bittHard(h, q, k, z);
    if (e && !e.ans) return ['', 'überlegt noch', true]; if (no) return ['no', no, true];
    if (e && e.ans === 2 && g.ticks - e.at < G.BITTE.again) return ['no', 'Nein: ' + e.why, true];
    if (q.type === PT.HUMAN) return ['', 'entscheidet selbst', false];
    const m = g.bittMind(h, q, k, z); return m ? ['no', 'Eher nein: ' + m, false] : ['ok', 'Sagt wohl ja', false];
  };
  const foes = function (g, h) { return g.warsOf(h).filter(real).sort(function (a, b) { return b.troops - a.troops || a.id - b.id; }); };
  const holds = function (q) { return (q.tc || 0) >= 1 || q.units.some(function (u) { return u.top > 0; }); };
  B.rows = function (g, h, q, line, open) {
    if (!real(q) || g.lv && !g.lv.def.bitt) return '';
    if (g.atWar(h, q)) { const n = h.allies.size; return line('bitt:ruf', 'ally', 'Verbündete rufen', n ? 'alle ' + n + ' um Hilfe bitten' : 'du hast keine', '', { off: !n }); }
    const l = foes(g, h).slice(0, 2), chip = g.topOn() && holds(q); if (!l.length && !chip) return line('bittp', 'ally', 'Um etwas bitten');
    let s = line('sub:bitt', 'ally', 'Um etwas bitten', '', open === 'bitt' ? '▴' : '▾'); if (open !== 'bitt') return s;
    s += '<div class="in">'; const row = function (k, ic, t, z) { const a = B.says(g, h, q, k, z); return line('bitt:' + k + ':' + (z ? z.id : 0), ic, t, esc(a[1]), k === 'chip' ? fmt(g.topPrice()) : '', { off: a[2], col: a[0] }); };
    for (const z of l) s += row('hilf', 'sword', 'Hilf mir gegen ' + esc(z.name), z) + row('sperr', 'lock', 'Verkauf ' + esc(z.name) + ' nichts mehr', z);
    if (chip) s += row('chip', 'flask', G.TOP.pack + ' Spitzen-Chips', null);
    return s + line('bittp', 'ally', 'Gegen ein anderes Land …') + '</div>';
  };
  const ask = function (q, k, z) { G.ui.order(k === 'ruf' ? { k: 'ruf', p: q.id } : { k: 'bitt', p: q.id, g: k, z: z || 0, say: q.name + ' wird gefragt' }); };
  B.act = function (a, q) { ask(q, a[1], +a[2]); };
  // ---------- the page «Länder» ----------
  let goal = 0;
  B.pick = function (id) { goal = id; };
  B.page = function (g, h, q, btn) {
    const war = foes(g, h), near = g.neighbors(h).ids, l = g.players.filter(function (z) { return real(z) && z !== h && z !== q && !g.friendly(h, z); }).sort(function (a, b) { return (g.atWar(h, b) ? 1 : 0) - (g.atWar(h, a) ? 1 : 0) || (near.has(b.id) ? 1 : 0) - (near.has(a.id) ? 1 : 0) || b.tiles - a.tiles || a.id - b.id; });
    let s = ''; if (!l.some(function (z) { return z.id === goal; })) goal = war.length && war[0] !== q ? war[0].id : l.length ? l[0].id : 0;
    const z = g.players[goal]; if (g.betrayer(h)) s += '<div class="kwTip">Du hast ' + esc(g.players[h.betQ].name) + ' verraten: noch ' + Math.ceil((h.betT - g.ticks) / 600) + ' min hilft dir niemand</div>';
    if (z) {
      s += '<div class="hdAsk"><label>Gegen <select data-bitt="1">' + l.slice(0, 60).map(function (o) { return '<option value="' + o.id + '"' + (o === z ? ' selected' : '') + '>' + esc(o.name) + (g.atWar(h, o) ? ' (Krieg)' : '') + '</option>'; }).join('') + '</select></label></div>';
      for (const k of KIND) { if (k[0] === (g.atWar(h, z) ? 'mit' : 'hilf')) continue; s += line(btn, g, h, q, k[0], k[1], k[2] + esc(z.name), z); }
    }
    return s + (g.topOn() && holds(q) ? line(btn, g, h, q, 'chip', 'flask', G.TOP.pack + ' Spitzen-Chips kaufen', null) : '');
  };
  const line = function (btn, g, h, q, k, ic, t, z) {
    const a = B.says(g, h, q, k, z), e = mine(h, q, k, z);
    return '<div class="hdG">' + G.ui.svg(ic, 22) + '<span><b>' + t + '</b><small class="' + a[0] + '">' + esc(a[1]) + '</small></span><span class="wbtns">' + btn('bitt:' + q.id + ':' + k + ':' + (z ? z.id : 0), e && !e.ans ? 'Wartet' : k === 'chip' ? 'Fragen <small>' + fmt(g.topPrice()) + '</small>' : 'Fragen', a[2], a[1], 'go') + '</span></div>';
  };
  B.send = function (q, k, z) { ask(q, k, z); };
  // ---------- asked by others ----------
  let seen = new Set(), of = '';
  B.live = function (g, h, add, drop, keys) {
    const id = g.opts.seed + ':' + h.id; if (of !== id) { of = id; seen = new Set(); }
    const l = h.bitAsk || [];
    for (const e of l) {
      if (seen.has(e.id)) continue; seen.add(e.id); const p = g.players[e.p], z = e.z ? g.players[e.z] : null; if (!p) continue;
      const t = e.g === 'chip' ? p.name + ' will ' + G.TOP.pack + ' Spitzen-Chips für ' + fmt(e.c) + ' Gold. Ja: viel Gold, aber ' + p.name + ' wird stärker' :
        e.g === 'sperr' ? p.name + ' bittet: Verkauf ' + z.name + ' nichts mehr. Ja: kein Handel mehr mit ' + z.name + ', ' + p.name + ' mag dich' :
          p.name + (e.g === 'hilf' ? ' ruft um Hilfe gegen ' : ' will mit dir angreifen: ') + z.name + '. Ja: du bist im Krieg mit ' + z.name + (h.allies.has(p.id) ? '. Nein: ' + p.name + ' ist enttäuscht' : '');
      add('b' + e.id, t, 'Ja', 'Nein', function () { G.ui.order({ k: 'bittans', id: e.id, y: 1 }); }, function () { G.ui.order({ k: 'bittans', id: e.id, y: 0 }); }, p);
    }
    for (const k of keys) if (k[0] === 'b' && !l.some(function (e) { return 'b' + e.id === k; })) drop(k);
  };
  document.addEventListener('change', function (e) { if (e.target.dataset && e.target.dataset.bitt) { goal = +e.target.value; G.Welt.act('we:tab:bitt'); } });
  // ---------- top chip works ----------
  const N1 = function (v) { return Math.floor(v || 0); };
  B.top = function (g, h, u, btn) {
    if (!g.topOn() || g.prodOf(u) !== 'elek') return '';
    if (u.top) return '<div class="kwTip">Spitzen-Chipwerk: ' + G.TOP.rate + ' Spitzen-Chips pro Minute, im Lager ' + N1(h.tc) + ' von ' + G.TOP.store + '</div>';
    const no = g.topWhy(h, u); return '<h3>Spitzen-Chipwerk</h3><div class="wbtns">' + btn('top:' + u.id, 'Ausbauen <small>' + fmt(G.TOP.cost) + '</small>', !!no, no) + '</div><small class="notes">' + (no ? esc(no) : 'Nur ' + G.TOP.max + ' auf der ganzen Welt') + '</small>';
  };
  B.topPage = function (g, h, btn) {
    if (!g.topOn()) return ''; const l = g.topList(), T = G.TOP;
    let s = '<h3>Spitzen-Chips</h3><div class="gNeed"><span class="' + ((h.tc || 0) >= T.plane ? 'yes' : 'no') + '"><b>' + N1(h.tc) + '</b>im Lager</span><span><b>' + T.plane + '</b>pro B-21</span><span><b>' + T.sam + '</b>für Stufe ' + G.LUFT.top + ' der Flugabwehr</span></div>';
    for (const e of l) s += '<div class="hdQ"><i style="background:' + e.p.css + '"></i><span><b>' + (e.p === h ? 'Dein Werk' : esc(e.p.name)) + '</b><small>' + (e.p === h ? T.rate + ' pro Minute' : N1(e.p.tc) + ' im Lager') + '</small></span><span class="wbtns">' + btn('at:' + u2(e.u), 'Zeigen') + '</span></div>' + (e.p === h ? '' : g.atWar(h, e.p) ? '<small class="notes">Im Krieg verkauft er dir nichts: erobern oder zerstören</small>' : line(btn, g, h, e.p, 'chip', 'flask', T.pack + ' davon kaufen', null));
    if (l.length < T.max) {
      let u = null, why = l.some(function (e) { return e.p === h; }) ? 'Braucht eine weitere Chipfabrik' : 'Du hast noch keine Chipfabrik'; for (const v of h.units) if (v.type === UT.FACTORY && v.built && !v.top && g.prodOf(v) === 'elek' && (!u || v.level > u.level)) u = v;
      if (u) why = g.topWhy(h, u);
      s += '<div class="hdG">' + G.ui.svg('factory', 22) + '<span><b>' + (l.length ? 'Das zweite der Welt' : 'Das erste der Welt') + '</b><small class="' + (why ? 'no' : 'ok') + '">' + (why ? esc(why) : 'Bereit') + '</small></span><span class="wbtns">' + btn('top:' + (u ? u.id : 0), 'Ausbauen <small>' + fmt(T.cost) + '</small>', !!why, why, 'go') + '</span></div>';
    }
    return s;
  };
  const u2 = function (u) { return Math.round(u.x) + ':' + Math.round(u.y); };
  B.draw = function (ctx, g, z, ox, oy, v) {
    if (!g.eco || !g.topN || g.phase !== 'play' || !g.topOn()) return; if (B.lT !== g.ticks) { B.lT = g.ticks; B.l = g.topList(); }
    for (const e of B.l) {
      const x = (e.u.x + 0.5) * z + ox, y = (e.u.y + 0.5) * z + oy - (z > 1.2 ? 15 * Math.min(2.4, z / 1.5) : 0); if (x < -40 || y < -40 || x > v.cw + 40 || y > v.ch + 40) continue;
      const r = z > 1.2 ? 11 : 9; ctx.save(); ctx.fillStyle = 'rgba(24,18,44,.94)'; ctx.fillRect(x - r, y - r, 2 * r, 2 * r); ctx.lineWidth = 2; ctx.strokeStyle = e.p.css; ctx.strokeRect(x - r, y - r, 2 * r, 2 * r);
      ctx.strokeStyle = '#c3b2ff'; ctx.lineWidth = 1.4; ctx.strokeRect(x - r * 0.42, y - r * 0.42, r * 0.84, r * 0.84); ctx.beginPath(); for (const k of [-0.22, 0.22]) for (const s of [-1, 1]) { ctx.moveTo(x + k * r, y + s * r * 0.42); ctx.lineTo(x + k * r, y + s * r * 0.72); ctx.moveTo(x + s * r * 0.42, y + k * r); ctx.lineTo(x + s * r * 0.72, y + k * r); } ctx.stroke(); ctx.restore();
    }
  };
})(globalThis.G = globalThis.G || {});
