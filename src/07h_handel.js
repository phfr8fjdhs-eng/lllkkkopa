// «Rework», plan 8 step 4 on the screen (src/04h_handel.js, doku/welt.md, «Handel, Druck und Preis des Krieges»): the page
// «Handel» (what do I have and need, whom do I ask, what runs; «Länder»: send and press), the page «Chips» (everything
// about chips and nowhere else), the box «Zu Hause» on the page «Krieg» and the hole in a bombed track. Reads the game, never changes it.
(function (G) {
  'use strict';
  const D = G.Handel = {}, UT = G.UT, PT = G.PT, STOCK = ['oel', 'stahl'], TAU = Math.PI * 2;
  const $ = function (id) { return document.getElementById(id); }, esc = function (s) { return G.ui.esc(s); }, fmt = function (v) { return G.fmt(Math.round(v)); };
  let who = 0, tab = 'send', all = false, view = 'deal', sell = false, good = 'oel', whoC = false;
  const btn = function (act, text, off, tip, cls) { return '<button type="button" class="wb ' + (cls || '') + '" data-act="we:' + act + '"' + (off ? ' disabled' : '') + (tip ? ' title="' + esc(tip) + '"' : '') + '>' + text + '</button>'; };
  const pic = function (k, n) { return k === 'gold' ? G.ui.svg('gold', n) : '<span class="gi">' + G.Welt.icon(k, n) + '</span>'; };
  const css = function () {
    if ($('hdCss')) return;
    const e = document.createElement('style'); e.id = 'hdCss';
    e.textContent = '#weCard .wb.go{background:var(--accent);color:#1b1405;border-color:transparent}#weCard .wb.go small{color:#4a3a10}#weCard .hdWho{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px;margin:6px 0 4px}#weCard .hdP{display:grid;grid-template-columns:12px 1fr;gap:0 8px;align-items:center;text-align:left;padding:7px 9px;border:1px solid var(--line);border-radius:9px;background:rgba(255,255,255,.04);color:var(--ink);font:600 14.5px var(--display);cursor:pointer;min-width:0}' +
      '#weCard .hdP:hover{background:rgba(255,255,255,.09)}#weCard .hdP[aria-pressed=true]{border-color:var(--accent);background:rgba(244,183,64,.16)}#weCard .hdP i{width:12px;height:12px;border-radius:50%}#weCard .hdP b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#weCard .hdP small{grid-column:2;color:var(--muted);font-size:12px}' +
      '#weCard .hdW{margin-left:6px;opacity:.85}#weCard .hdW svg,#weCard .notes svg{fill:currentColor;vertical-align:-2px}#weCard .hdP small.war{color:#ff8a80}#weCard .hdP small.good{color:#63d391}' +
      '#weCard .hdTabs{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;margin:8px 0 10px}#weCard .hdTabs button{height:40px;border:1px solid var(--line);border-radius:9px;background:rgba(255,255,255,.05);color:var(--ink);font:700 15px var(--display);cursor:pointer}#weCard .hdTabs button[aria-pressed=true]{border-color:var(--accent);background:rgba(244,183,64,.18)}' +
      '#weCard .hdG{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:4px 10px;align-items:center;padding:8px 0;border-top:1px solid var(--line)}#weCard .hdG b{font:700 15px var(--display)}#weCard .hdG small{display:block;color:var(--muted);font-size:12.5px;font-weight:500}#weCard .hdG .wbtns{margin:0;justify-content:flex-end}' +
      '#weCard .hdBar{position:relative;height:14px;border-radius:7px;background:rgba(255,255,255,.1);margin:26px 0 8px}#weCard .hdBar>i{display:block;height:100%;border-radius:7px;background:linear-gradient(90deg,#e0a030,#e2553d)}#weCard .hdBar span{position:absolute;top:-19px;transform:translateX(-50%);font:600 12px var(--display);color:var(--muted);white-space:nowrap}#weCard .hdBar span::after{content:"";position:absolute;left:50%;top:17px;width:2px;height:18px;background:var(--ink)}#weCard .hdBar span.ok{color:#63d391}' +
      '#weCard .hdL{display:grid;grid-template-columns:1fr auto;gap:2px 12px;font-size:13.5px;margin:4px 0 8px}#weCard .hdL b{font:700 14px var(--display);text-align:right}' +
      '#weCard .hdRes{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:8px;margin:4px 0 6px}#weCard .hdR{padding:9px 11px;border:1px solid var(--line);border-radius:11px;background:rgba(255,255,255,.04)}#weCard .hdR .t{display:flex;align-items:center;gap:7px;font:700 15px var(--display)}#weCard .hdR .t em{margin-left:auto;font:600 12px var(--display);font-style:normal;padding:1px 8px;border-radius:8px;background:rgba(255,255,255,.08);color:var(--muted)}#weCard .hdR .t em.no{background:rgba(255,110,90,.2);color:#ff9a8c}#weCard .hdR .t em.yes{background:rgba(70,200,120,.18);color:#6fdc9c}' +
      '#weCard .hdR .v{display:flex;align-items:baseline;gap:8px;margin-top:3px;font:700 21px var(--display)}#weCard .hdR .v small{font:600 13px var(--display)}#weCard .hdR .p{color:var(--muted);font-size:12.5px;margin-bottom:5px}#weCard .hdR .wbtns{margin:0}#weCard .hdR .wb{flex:1;justify-content:center;padding:4px 6px}' +
      '#weCard .hdAsk{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}#weCard .hdQ{display:grid;grid-template-columns:12px minmax(0,1fr) auto;gap:2px 10px;align-items:center;padding:8px 0;border-top:1px solid var(--line)}#weCard .hdQ>i{width:12px;height:12px;border-radius:50%}#weCard .hdQ b{font:700 15px var(--display)}#weCard .hdQ small{display:block;color:var(--muted);font-size:12.5px}#weCard .hdQ .wbtns{margin:0;justify-content:flex-end}#weCard .hdQ small.no{color:#ff9a8c}#weCard .hdQ small.ok{color:#6fdc9c}#weCard .hdQ small.wt{color:var(--accent)}' +
      '#weCard .hdN{display:flex;align-items:center;gap:7px;font:600 14px var(--display)}#weCard .hdTabs.two{grid-template-columns:1fr 1fr}@media(max-width:560px){#weCard .hdG{grid-template-columns:auto 1fr}#weCard .hdG .wbtns{grid-column:1/-1;justify-content:flex-start}}';
    document.head.appendChild(e);
  };
  const others = function (g, h) { return g.players.filter(function (q) { return q && q !== h && q.alive && q.type !== PT.BOT; }); };
  // what stands between us: [text, class]
  function state(g, h, q) {
    if (g.atWar(h, q)) return ['Krieg', 'war'];
    if (h.embargo.has(q.id)) return ['Du handelst nicht mit ihm', 'war'];
    if (q.embargo.has(h.id)) return ['Handelt nicht mit dir', 'war'];
    if (h.allies.has(q.id)) return ['Verbündeter', 'good'];
    const r = g.relation(q, h); return r > 25 ? ['Mag dich', 'good'] : r < -20 ? ['Traut dir nicht', 'war'] : ['Neutral', ''];
  }
  function chosen(g, h, near) {
    const l = others(g, h); let q = g.players[who];
    if (q && q !== h && q.alive && q.type !== PT.BOT) return [q, l];
    q = l.find(function (o) { return h.allies.has(o.id); }) || l.find(function (o) { return near.has(o.id); }) || l[0]; who = q ? q.id : 0;
    return [q, l];
  }
  // who is linked with h, and how: worked out now and then, for this page only
  const way = new Map(); let wayT = -999, wayH = 0;
  const ways = function (g, h, l) {
    if (wayH === h.id && g.ticks >= wayT && g.ticks - wayT < 30) return;
    wayT = g.ticks; wayH = h.id; way.clear(); const mine = G.wayEnds(g, h);
    if (mine.see.length + mine.fab.length + mine.luft.length) for (const o of l) way.set(o.id, g.dealWay(h, o, mine));
  };
  const linked = function (l) { let n = 0; for (const o of l) if (way.get(o.id)) n++; return n ? 'Du erreichst ' + n + (n === 1 ? ' Land.' : ' Länder.') : 'Du erreichst noch niemanden: bau einen Hafen oder Flugplatz.'; };
  D.pick = function (id) { who = id; view = 'land'; tab = 'deal'; };
  const N = function (k, v) { return G.goodT(k, v); };
  const asked = function (h, q, k, sl) { return (h.asks || []).find(function (e) { return e.q === q.id && e.good === k && e.sell === (sl ? 1 : 0); }); };
  // Questions of others that wait for an answer: about chips on the page «Chips», all others on «Handel»
  function inbox(g, h, chips) {
    let s = '';
    if (h.dealAsk) for (const e of h.dealAsk) {
      const q = g.players[e.p]; if (!q || !q.alive || (e.good === 'elek') !== chips) continue;
      if (e.pac) { s += '<div class="wbox"><div class="whd">' + G.ui.svg('port', 18) + esc(q.name) + ' will bei dir einen Stützpunkt pachten</div><small class="notes">Zahlt dir ' + fmt(e.rent) + ' pro Minute und darf dort bauen. Das Land und die Truppen bleiben deine.</small><div class="wbtns">' + btn('yes:' + e.id, 'Annehmen', false, '', 'go') + btn('no:' + e.id, 'Ablehnen') + '</div></div>'; continue; }
      s += '<div class="wbox"><div class="whd">' + pic(e.good, 18) + esc(q.name) + (e.want ? ' verlangt ' + G.goodName(e.good) + (e.free ? ', umsonst' : ' von dir') : e.sell ? ' will dir ' + G.goodName(e.good) + ' verkaufen' : chips ? ' will deine Chips kaufen' : ' will dein ' + G.goodName(e.good) + ' kaufen') + '</div>' + (e.want ? '<small class="notes">Sagst du ja, ist der Krieg vorbei.</small>' : e.more ? '<small class="notes">' + (e.sell ? 'Ein Fünftel billiger als der Weltmarkt.' : 'Bietet ein Viertel mehr als den Weltpreis.') + '</small>' : '') +
        '<div class="wbtns">' + btn('yes:' + e.id, 'Annehmen', false, '', 'go') + btn('no:' + e.id, 'Ablehnen') + '</div></div>';
    }
    return s;
  }
  // The contracts that run: what, with whom, how it goes over, how much; with the reason when nothing comes
  function running(g, h, chips) {
    const l = g.deals.filter(function (d) { return (d.a === h.id || d.b === h.id) && (d.good === 'elek') === chips; }); if (!l.length) return '';
    let s = '<h3>Deine Verträge (' + l.length + (chips ? '' : ', höchstens ' + g.dealMax(h) + ' zusammen') + ')</h3>';
    for (const d of l) {
      const sl = d.a === h.id, q = g.players[sl ? d.b : d.a], w = G.WAYS[d.way];
      const how = d.way === '' ? '<small class="no">Steht still: ' + esc(g.noWay(h, q)) + '</small>' : '<small>' + (w ? 'Mit ' + w[1] + ' · ' : '') + (d.rate > 0 || d.sum > 0 ? N(d.good, d.rate) + ' pro Minute · bisher ' + N(d.good, d.sum) : 'die erste Ladung ist unterwegs') + (d.free ? ' · umsonst, noch ' + Math.ceil((d.until - g.ticks) / 600) + ' min' : ' · Preis ' + Math.round(100 * g.dealPay(d)) + ' % vom Weltmarkt') + '</small>';
      s += '<div class="hdQ"><i style="background:' + q.css + '"></i><span><b class="hdN">' + pic(d.good, 15) + G.goodName(d.good) + (sl ? ' an ' : ' von ') + esc(q.name) + (w ? ' <span class="hdW">' + G.ui.svg(w[0], 14) + '</span>' : '') + '</b>' + how + '</span><span class="wbtns">' + btn('end:' + d.id, 'Beenden') + '</span></div>';
    }
    return s;
  }
  // One row per country for «k kaufen» or «k verkaufen»: what it has or lacks, and the button to ask. Only what cannot work
  // locks the button; what it will probably say is written beside it, and how the last question ended
  function partners(g, h, k, sl) {
    const l = others(g, h), near = g.neighbors(h).ids; ways(g, h, l); let n = 0, off = 0;
    const list = l.map(function (q) {
      const f = q.fl || {}, over = Math.round((f[k] || 0) - (f['u' + k] || 0)), hard = g.dealHard(h, q, k, sl), mind = hard ? '' : g.dealMind(h, q, k, sl, false), e = asked(h, q, k, sl);
      return [q, over, hard, mind, e, (e ? 9 : 0) + (hard ? hard === 'Läuft schon' ? 6 : -9 : mind ? 0 : 5) + (h.allies.has(q.id) ? 0.5 : 0) + (near.has(q.id) ? 0.2 : 0) + Math.max(-1, Math.min(1, (sl ? -over : over) / 1e7))];
    }).sort(function (a, b) { return b[5] - a[5] || a[0].id - b[0].id; });
    let s = '';
    for (const e of list) {
      const q = e[0]; if (e[2] && e[2] !== 'Läuft schon') { off++; if (!whoC) continue; } if (++n > (whoC ? 60 : 6)) continue;
      const w = way.get(q.id), a = e[4], run = e[2] === 'Läuft schon', st = q.st ? q.st[k] : 0;
      const txt = a && !a.ans ? '<small class="wt">Anfrage ist unterwegs …</small>' : a && a.ans === 2 ? '<small class="no">Abgelehnt: ' + esc(a.why) + '</small>' : run ? '<small class="ok">Vertrag läuft</small>' : e[2] ? '<small class="no">' + esc(e[2]) + '</small>' : e[3] ? '<small class="no">Sagt wohl nein: ' + esc(e[3]) + '</small>' : '<small class="ok">Sagt wohl ja</small>';
      s += '<div class="hdQ"><i style="background:' + q.css + '"></i><span><b class="hdN">' + (q.flag ? G.flagOf(q.flag) + ' ' : '') + esc(q.name) + (w ? '<span class="hdW" title="Verbindung: ' + G.WAYS[w][1] + '">' + G.ui.svg(G.WAYS[w][0], 14) + '</span>' : '') + '</b><small>Lager ' + N(k, st) + ', ' + (over(e[1]) ? 'macht ' + N(k, e[1]) + ' pro Minute zu viel' : 'braucht ' + N(k, -e[1]) + ' pro Minute mehr') + '</small>' + txt + '</span><span class="wbtns">' +
        (run ? '' : a && a.ans === 2 && !a.more ? btn('ask:' + q.id + ':' + k + ':' + (sl ? 1 : 0) + ':1', sl ? 'Billiger anbieten <small>−20 %</small>' : 'Mehr bieten <small>+25 %</small>', !!e[2], e[2], 'go') : btn('ask:' + q.id + ':' + k + ':' + (sl ? 1 : 0) + ':0', a && !a.ans ? 'Wartet' : 'Anfragen', !!e[2] || (a && !a.ans), e[2], e[2] || e[3] ? '' : 'go')) + '</span></div>';
    }
    if (!n) s = '<div class="kwTip">' + (off ? 'Gerade geht es mit keinem Land. ' + esc(list[0][2]) + '.' : 'Kein anderes Land mehr da.') + '</div>';
    return s + (off || n > 6 ? '<div class="wbtns">' + btn('morec', whoC ? 'Weniger zeigen' : 'Alle Länder zeigen, auch wo es nicht geht') + '</div>' : '');
  }
  const over = function (v) { return v >= 0; };
  // What there is of a good, and the two buttons of the world market
  function stock(g, h, k, now) {
    const f = h.fl || {}, have = h.st ? h.st[k] : 0, cap = g.storeOfGood(h, k), use = k === 'oel' ? g.oilNeed(h).all : f['u' + k] || 0, net = (f[k] || 0) - use, P = g.mkP[k], rich = g.opts.infiniteGold;
    const no = have < cap * 0.12 && net < 0, yes = have > cap * 0.6 || (net > 0 && have > cap * 0.25), c = Math.min(0.1 * cap, cap - have) * P * g.buyAt(h), v = Math.min(0.5 * cap, have) * P * g.sellAt(h);
    return '<div class="hdR"><div class="t">' + pic(k, 18) + G.GOOD[k].name + '<em class="' + (no ? 'no' : yes ? 'yes' : '') + '">' + (no ? 'fehlt dir' : yes ? 'hast du übrig' : 'reicht') + '</em></div><div class="v">' + N(k, have) + '<small class="' + (net < 0 ? 'neg' : 'pos') + '">' + (net < 0 ? '−' : '+') + N(k, Math.abs(net)) + '/min</small></div><div class="wbar"><i style="width:' + Math.min(100, 100 * have / cap).toFixed(0) + '%"></i></div><div class="p">Weltpreis <b class="' + (P > 1.1 ? 'neg' : P < 0.9 ? 'pos' : '') + '">' + Math.round(100 * P) + ' %</b> · Platz für ' + N(k, cap) + '</div>' + (now ? '<div class="wbtns">' +
      btn('mkt:' + k + ':0.1', 'Kaufen <small>' + fmt(rich ? 0 : c) + '</small>', cap - have < cap * 0.01 || (!rich && h.gold < c * 0.2), 'Sofort vom Weltmarkt: ein Zehntel des Lagers') + btn('mkt:' + k + ':-0.5', 'Verkaufen <small>+' + fmt(v) + '</small>', have < cap * 0.01, 'Sofort auf dem Weltmarkt') + '</div>' : '') + '</div>';
  }
  // the world: what moves the prices, and the wars over oil one can take part in with gold (src/04q_oel.js)
  function world(g, h) {
    const e = g.mkE, l = g.oilWars().filter(function (w) { return w[0] !== h && w[1] !== h; }).slice(0, 4), T = g.ticks; let s = '';
    if (e) s += '<div class="kwTip"><b>Weltmarkt:</b> ' + esc(e.text) + ', noch ' + Math.max(1, Math.round((e.until - T) / 600)) + ' min.</div>';
    if (!l.length) return s;
    s += '<h3>Kriege um Öl</h3><p class="notes">Hilf einer Seite mit Gold. Ist es genug, liefert sie dir ihr Öl zum halben Preis.</p>';
    for (const w of l) {
      const x = (g.pxw || []).find(function (o) { return (o.a === w[0].id && o.b === w[1].id) || (o.a === w[1].id && o.b === w[0].id); });
      s += '<div class="hdQ"><i style="background:' + w[0].css + '"></i><span><b class="hdN">' + esc(w[0].name) + ' gegen ' + esc(w[1].name) + '</b><small>' + (x ? esc(g.players[x.x].name) + ' hilft ' + esc(g.players[x.a].name) + ', ' + esc(g.players[x.y].name) + ' hilft ' + esc(g.players[x.b].name) : 'Noch mischt sich niemand ein') + '</small></span>' +
        w.filter(function (q) { return g.oilSites(q) > 0; }).map(function (q) { return D.help(g, h, q, btn); }).join('').replace(/^(.*)$/, '<span class="wbtns">$1</span>') + '</div>';
    }
    return s;
  }
  // help for q, which has oil and is at war: the button that pays what is missing
  D.help = function (g, h, q, b) {
    const no = g.sendWhy(h, q) || g.dealHard(h, q, 'oel', false), miss = Math.max(1, Math.ceil(g.helpNeed(q) * 1.02 - (q.helpG && q.helpG[h.id] || 0))), r = Math.min(1, miss / Math.max(1, h.gold));
    return b('send:' + q.id + ':gold:' + r.toFixed(5), 'Hilf ' + esc(q.name) + ' <small>' + (no ? esc(no) : fmt(miss)) + '</small>', !!no || h.gold < miss, no);
  };
  D.page = function (g, h) {
    css();
    let s = '<div class="hdTabs two">' + [['deal', 'Handeln'], ['land', 'Länder: schicken, Druck machen']].map(function (t) { return '<button type="button" data-act="we:view:' + t[0] + '" aria-pressed="' + (view === t[0]) + '">' + t[1] + '</button>'; }).join('') + '</div>' + inbox(g, h, false);
    if (h.sanK > 0.02) s += '<div class="kwTip">Sanktionen: ' + Math.round(100 * h.sanK) + ' % der Weltwirtschaft handeln nicht mit dir. Du kaufst ' + Math.round(100 * G.HANDEL.sank.buy * h.sanK) + ' % teurer ein. Frieden, Geschenke und Verbündete helfen.</div>';
    if (view === 'land') return s + land(g, h);
    s += world(g, h);
    s += '<h3>Deine Rohstoffe</h3><div class="hdRes">' + STOCK.map(function (k) { return stock(g, h, k, true); }).join('') +
      '<div class="hdR"><div class="t">' + G.ui.svg('gold', 18) + 'Gold</div><div class="v">' + fmt(h.gold) + '<small class="pos">+' + fmt((h.income || 0) * 60) + '/min</small></div><div class="p">Damit zahlst du alles. Handel übers Meer bringt am meisten: ' + (h.cnt[UT.PORT] ? h.cnt[UT.PORT] + ' Hafenstufen' : 'dir fehlt ein Hafen') + '.</div></div></div>';
    s += running(g, h, false) + '<h3>Neue Anfrage</h3><div class="hdAsk">' + [[0, 'Kaufen'], [1, 'Verkaufen']].map(function (e) { return btn('sellm:' + e[0], e[1]).replace('<button', '<button aria-pressed="' + (sell === !!e[0]) + '"'); }).join('') + '<span style="width:10px"></span>' +
      STOCK.map(function (k) { return btn('good:' + k, pic(k, 16) + G.GOOD[k].name).replace('<button', '<button aria-pressed="' + (good === k) + '"'); }).join('') + '</div>' + partners(g, h, good, sell);
    ways(g, h, others(g, h));
    return s + '<p class="notes">Das Land antwortet nach ein paar Sekunden. Ein Vertrag läuft, bis ihn jemand beendet, und ist günstiger als der Weltmarkt. ' + linked(others(g, h)) + ' Wege: ' + G.ui.svg('port', 14) + ' Schiff, ' + G.ui.svg('factory', 14) + ' Bahn, ' + G.ui.svg('airfield', 14) + ' Flugzeug und ' + G.ui.svg('troops', 14) + ' Lastwagen zum Nachbarn (beide nur halbe Menge). Frachtschiffe können im Krieg gekapert werden: beschütze sie.</p>' +
      (G.Spur ? '<div class="wbtns">' + btn('spur', G.ui.svg('port', 16) + 'Handelswege auf der Karte zeigen') + '</div>' : '');
  };
  // ---------- one country: trade in short, send, press ----------
  function land(g, h) {
    const near = g.neighbors(h).ids, c = chosen(g, h, near), q = c[0], l = c[1]; if (!q) return '<p class="notes">Kein anderes Land mehr da.</p>';
    ways(g, h, l);
    const rank = function (o) { return (o === q ? 1e6 : 0) + (h.allies.has(o.id) ? 4000 : 0) + (g.atWar(h, o) ? 3000 : 0) + (way.get(o.id) ? 1500 : 0) + (near.has(o.id) ? 1000 : 0) + 900 * o.tiles / g.map.landTiles; };
    const r = new Map(l.map(function (o) { return [o, rank(o)]; })); l.sort(function (a, b) { return r.get(b) - r.get(a) || a.id - b.id; });
    const show = all ? 60 : 9;
    return '<div class="hdWho">' + l.slice(0, show).map(function (o) { const t = state(g, h, o); return '<button type="button" class="hdP" data-act="we:who:' + o.id + '" aria-pressed="' + (o === q) + '"><i style="background:' + o.css + '"></i><b>' + (o.flag ? G.flagOf(o.flag) + ' ' : '') + esc(o.name) + (way.get(o.id) ? '<span class="hdW" title="Verbindung: ' + G.WAYS[way.get(o.id)][1] + '">' + G.ui.svg(G.WAYS[way.get(o.id)][0], 14) + '</span>' : '') + '</b><small class="' + t[1] + '">' + t[0] + (near.has(o.id) && !t[1] ? ', Nachbar' : '') + '</small></button>'; }).join('') + '</div>' +
      (l.length > 9 ? '<div class="wbtns">' + btn('more', all ? 'Weniger zeigen' : 'Alle ' + l.length + ' Länder zeigen') + '</div>' : '') +
      '<h3>' + esc(q.name) + '</h3><div class="hdTabs">' + [['deal', 'Handeln'], ['send', 'Schicken'], ['press', 'Druck machen']].map(function (t) { return '<button type="button" data-act="we:tab:' + t[0] + '" aria-pressed="' + (tab === t[0]) + '">' + t[1] + '</button>'; }).join('') + '</div>' + (tab === 'deal' ? deal : tab === 'send' ? send : press)(g, h, q);
  }
  // ---------- chips: everything about them, and nowhere else (30.12.2026) ----------
  const USE = [['Flugabwehrkanone', UT.SAM, 3], ['Flugabwehr', UT.SAM, 0], ['Radar', UT.SAM, 2], ['Flugplatz', UT.SILO, 1], ['Silo', UT.SILO, 0], ['Jet', UT.FIGHTER], ['Bomber', UT.BOMBER], ['Tarnflugzeug', UT.STEALTH], ['Marschflugkörper', UT.CRUISE], ['Atombombe', UT.ATOM], ['Wasserstoffbombe', UT.HYDROGEN], ['MIRV', UT.MIRV]];
  const PLACE = ['schwacher Ort', 'guter Ort: Stahl in der Nähe', 'guter Ort: Gold in der Nähe', 'bester Ort: Stahl und Gold in der Nähe'];
  D.chips = function (g, h) {
    css(); const C = G.WELT.chip, have = h.st ? h.st.elek : 0, rich = g.opts.infiniteGold, P = g.mkP.elek, S = G.STUFEN, one = C * P;
    let s = inbox(g, h, true) + '<div class="hdRes">' + stock(g, h, 'elek', false) + '<div class="hdR"><div class="t">' + G.ui.svg('gold', 18) + 'Weltmarkt</div><div class="p">Sofort, aber teuer: ein Chip kostet ' + fmt(one * g.buyAt(h)) + ' und bringt ' + fmt(one * g.sellAt(h)) + '.</div><div class="wbtns">' +
      [1, 10].map(function (n) { return btn('mkt:elek:' + n, '+' + n + ' <small>' + fmt(rich ? 0 : n * one * g.buyAt(h)) + '</small>', !rich && h.gold < n * one * g.buyAt(h) * 0.2); }).join('') + btn('mkt:elek:-10', '−10', have < C) + '</div></div></div>';
    s += '<label class="gAuto"><input type="checkbox" data-auto="1"' + (h.autoB ? ' checked' : '') + '>Was fehlt, von selbst kaufen</label><h3>Dafür brauchst du Chips</h3><div class="gNeed">' +
      USE.filter(function (e) { return g.matOf(e[1], e[2]) === 'elek' && (!G.isPlane(e[1]) || !g.planeWhy(h, e[1])); }).map(function (e) { const n = g.matNeed(h, g.ecoBase(h, e[1], e[2]), 'elek'); return '<span class="' + (have >= n - 1 ? 'yes' : 'no') + '"><b>' + Math.round(n / C) + '</b>' + e[0] + '</span>'; }).join('') + '</div><small class="notes">Grün: dein Vorrat reicht. Jede weitere Stufe eines Gebäudes braucht mehr.</small>';
    s += running(g, h, true) + '<h3>Anfrage</h3><div class="hdAsk">' + [[0, 'Chips kaufen'], [1, 'Chips verkaufen']].map(function (e) { return btn('sellm:' + e[0], e[1]).replace('<button', '<button aria-pressed="' + (sell === !!e[0]) + '"'); }).join('') + '</div>' + partners(g, h, 'elek', sell);
    // the own factories: the best places first
    const fs = h.units.filter(function (u) { return u.type === UT.FACTORY && u.built; }).map(function (u) { const lk = g.chipPlace(u), m = g.fabMul(h) * g.railMul(h); return [u, lk, g.prodPlan(h, 'elek', Math.max(u.level, S.prodLv), u.opt, m, lk).out]; }).sort(function (a, b) { return (g.prodOf(b[0]) === 'elek') - (g.prodOf(a[0]) === 'elek') || b[2] - a[2]; });
    s += '<h3>Selbst herstellen</h3><p class="notes">Eine Fabrik macht Chips aus Stahl und Gold. Am besten steht sie da, wo dir ein Stahl- und ein Goldgebiet dicht beieinander gehören: dort macht sie ' + Math.round(10 * S.out[2] / S.out[0]) / 10 + '-mal so viel wie anderswo.</p><div class="wbtns">' + btn('spots', 'Beste Orte auf der Karte zeigen') + '</div>';
    for (const e of fs.slice(0, 8)) {
      const u = e[0], on = g.prodOf(u) === 'elek', low = u.level < S.prodLv;
      s += '<div class="hdQ"><i style="background:' + ['#8b939c', '#e0a030', '#e0a030', '#46c878'][e[1]] + '"></i><span><b>Fabrik Stufe ' + u.level + '</b><small>' + PLACE[e[1]] + '</small><small class="' + (on ? 'ok' : '') + '">' + (low ? 'ab Stufe ' + S.prodLv : (on ? 'macht ' : 'könnte ') + N('elek', e[2]) + ' Chips pro Minute' + (on ? '' : ' machen')) + '</small></span><span class="wbtns">' + btn('show:' + u.id, 'Zeigen') + btn('prod:' + u.id + ':' + (on ? u.site >= 0 ? 'raw' : 'ware' : 'elek'), on ? 'Aufhören' : 'Chips machen', low && !on, low ? 'Zuerst ausbauen' : '', on || e[1] < 3 ? '' : 'go') + '</span></div>';
    }
    if (!fs.length) s += '<small class="notes">Du hast noch keine Fabrik.</small>';
    const L = G.LINE.chip, lv = g.lineLv(h, 'chip'), t = L.steps[lv];
    if (t) { const no = g.techWhy(h, t.id), lab = (h.lab || []).some(function (r) { return r.id === t.id; }); s += '<h3>Forschung</h3>' + line('elek', esc(t.name), esc(t.what) + (no && !lab ? '<br>' + esc(no) : ''), lab ? '<small>läuft</small>' : btn('chipT:' + t.id, 'Erforschen <small>' + fmt(g.techGold(h, t.id)) + '</small>', !!no, no)); }
    return s;
  };
  const line = function (k, name, small, buttons) { return '<div class="hdG">' + pic(k, 22) + '<span><b>' + name + '</b><small>' + small + '</small></span><span class="wbtns">' + buttons + '</span></div>'; };
  function deal(g, h, q) {
    const w = way.get(q.id), f = q.fl || {}; let s = w ? '<p class="notes">Verbindung: ' + G.ui.svg(G.WAYS[w][0], 15) + ' ' + G.WAYS[w][1] + '</p>' : '<div class="kwTip">' + esc(g.noWay(h, q)) + '.</div>';
    for (const k of STOCK) {
      const own = Math.round((f[k] || 0) - (f['u' + k] || 0));
      s += line(k, G.GOOD[k].name, own >= 0 ? 'Macht ' + N(k, own) + ' pro Minute zu viel' : 'Braucht ' + N(k, -own) + ' pro Minute mehr', [0, 1].map(function (sl) { const no = g.dealHard(h, q, k, !!sl), e = asked(h, q, k, !!sl), wait = e && !e.ans; return btn('ask:' + q.id + ':' + k + ':' + sl + ':0', wait ? 'Wartet' : sl ? 'Verkaufen' : 'Kaufen', !!no || wait, no); }).join('')) + [0, 1].map(function (sl) { const e = asked(h, q, k, !!sl); return e && e.ans === 2 ? '<small class="notes neg">' + (sl ? 'Verkaufen' : 'Kaufen') + ' abgelehnt: ' + esc(e.why) + '</small><br>' : ''; }).join('');
    }
    return s;
  }
  function send(g, h, q) {
    const no = g.sendWhy(h, q), st = h.st || {}; let s = no ? '<div class="kwTip">' + esc(no) + (g.atWar(h, q) ? ': zuerst Frieden.' : '') + '</div>' : '';
    const part = function (k, have) { return [10, 25, 50].map(function (n) { return btn('send:' + q.id + ':' + k + ':' + n / 100, n + ' % <small>' + fmt(have * n / 100) + '</small>', !!no || have < 10); }).join(''); };
    s += line('gold', 'Gold', 'Du hast ' + fmt(h.gold), part('gold', h.gold));
    for (const k of STOCK) s += line(k, G.GOOD[k].name, 'In deinem Lager ' + fmt(st[k] || 0) + ', bei ihm ' + fmt(q.st ? q.st[k] : 0), part(k, st[k] || 0));
    const n = Math.floor(h.tank || 0);
    if (G.WELT.tanks || n) s += line('panzer', 'Panzer', 'Du hast ' + n, [1, 5].map(function (i) { return btn('send:' + q.id + ':tank:' + i, i + '', !!no || n < i); }).join(''));
    return s + '<p class="notes">Geschenke machen Freunde: wer dich mag, handelt mit dir und sagt eher ja zu einer Allianz. Seine Feinde merken es sich. Jäger und Bomber verschickst du im Fenster «Armee» mit «Verlegen».</p>';
  }
  function press(g, h, q) {
    if (g.friendly(h, q)) return '<p class="notes">' + esc(q.name) + ' ist dein Verbündeter.</p>';
    const H = G.HANDEL.press, p = g.pressOf(h, q), f = q.fl || {}, man = q.type === PT.HUMAN;
    let s = '<div class="hdBar"><i style="width:' + p[0] + '%"></i><span class="' + (p[0] >= H.trade ? 'ok' : '') + '" style="left:' + H.trade + '%">verkauft wieder</span><span class="' + (p[0] >= H.free ? 'ok' : '') + '" style="left:' + H.free + '%">liefert umsonst</span></div>' +
      '<div class="hdL">' + p[1].map(function (e) { return '<span>' + e[0] + '</span><b>' + (e[1] ? '+' + e[1] : '0') + '</b>'; }).join('') + '</div>';
    const out = g.players.length && h.embargo.has(q.id);
    s += '<div class="wbtns">' + btn('hunt:' + q.id, G.ui.svg('sub', 16) + 'Seewege sperren', !g.atWar(h, q), g.atWar(h, q) ? 'Zerstörer und U-Boote kapern die Frachter auf seinen Handelswegen. Die Ladung gehört dir.' : 'Geht nur im Krieg') + btn('emb:' + q.id + ':' + (out ? 0 : 1), out ? 'Handel wieder erlauben' : 'Handel stoppen') + '</div>';
    { const no = g.sanctionWhy(h, q); let n = 0, k = 0, all = 0; for (const o of g.players) if (o && o.alive && o.type !== PT.BOT && o !== q) { all += o.income || 0; if (g.sanctionJoin(o, h, q) || o === h) { n += o === h ? 0 : 1; k += o.income || 0; } }
      s += line('gold', 'Sanktionen der Welt', (q.sanK > 0.02 ? 'Schon ' + Math.round(100 * q.sanK) + ' % der Weltwirtschaft handeln nicht mit ihm. ' : '') + 'Mitmachen würden jetzt ' + n + (n === 1 ? ' Land' : ' Länder') + ', zusammen mit dir ' + Math.round(100 * k / Math.max(1, all)) + ' % der Weltwirtschaft. Er verliert Handelspartner, kauft teurer und verkauft billiger.', btn('sank:' + q.id, 'Ausrufen', !!no, no, n && !no ? 'go' : '')); }
    for (const k of STOCK) {
      const a = g.wantWhy(h, q, k, false), made = f[k] || 0;
      s += line(k, G.GOOD[k].name, a && a !== 'Läuft schon' ? esc(a) : 'Er macht ' + fmt(made) + ' pro Minute' + (a ? ' · läuft schon' : ''),
        a ? '' : btn('want:' + q.id + ':' + k + ':0', 'Soll verkaufen', !man && p[0] < H.trade, 'Braucht ' + H.trade + ' Druck') + btn('want:' + q.id + ':' + k + ':1', 'Umsonst', !man && p[0] < H.free, 'Braucht ' + H.free + ' Druck'));
    }
    const a = g.wantWhy(h, q, 'gold', true);
    s += line('gold', 'Gold', a ? esc(a) : Math.round(100 * G.HANDEL.tribute) + ' % seiner Einnahmen, etwa ' + fmt((q.income || 0) * 60 * G.HANDEL.tribute) + ' pro Minute', a ? '' : btn('want:' + q.id + ':gold:1', 'Soll zahlen', !man && p[0] < H.free, 'Braucht ' + H.free + ' Druck'));
    return s + '<p class="notes">Gibt er nach, ist der Krieg vorbei und er liefert zehn Minuten lang. Bomben und gekaperte Frachter wirken schnell, werden aber vergessen.</p>';
  }
  // the box «Zu Hause» on the page «Krieg»: weariness, war economy, repairs
  D.home = function (g, h) {
    css();
    const T = Math.round(h.tireN || 0), K = G.HANDEL.kw, move = Math.round((h.income || 0) * K.move); let n = 0, c = 0;
    for (const u of h.units) if (u.repWait) { n++; c += u.repC || 0; }
    return '<div class="wbox"><div class="whd">' + G.ui.svg('city', 16) + 'Zu Hause <small>Kriegsmüde ' + T + ' %</small></div>' +
      '<div class="wbar"><i style="width:' + T + '%;background:' + (T > 50 ? '#e2553d' : 'var(--accent)') + '"></i></div><small class="notes">' + (T > 4 ? 'Wegen der Toten zahlen deine Städte ' + Math.round(G.HANDEL.tired * T) + ' % weniger. Ohne Verluste erholen sie sich.' : 'Viele Tote machen das Land müde: dann zahlen deine Städte weniger.') + '</small>' +
      '<div class="wbtns">' + btn('kw:' + (h.kw ? 0 : 1), (h.kw ? 'Zurück zur Friedenswirtschaft' : 'Auf Kriegswirtschaft umstellen') + ' <small>' + fmt(move) + '</small>', h.gold < move) + '</div><small class="notes">Kriegswirtschaft' + (h.kw ? ' läuft' : '') + ': Waffen ' + Math.round(100 - 100 * K.arms) + ' % und Angriffe ' + Math.round(100 - 100 * K.war) + ' % billiger, aber ' + Math.round(100 * K.less) + ' % weniger Einnahmen aus Städten und Fabriken.</small>' +
      (n ? '<div class="wbtns">' + btn('fix:-1', G.ui.svg('hammer', 16) + (n === 1 ? 'Beschädigtes Gebäude reparieren' : 'Alle ' + n + ' beschädigten Gebäude reparieren') + ' <small>' + fmt(c) + '</small>', false, '', 'go') + '</div>' : '') +
      '<div class="wbtns">' + btn('auto:' + (h.autoRep !== 0 ? 0 : 1), 'Von selbst reparieren: ' + (h.autoRep !== 0 ? 'an' : 'aus'), false, 'Repariert jeden Schaden sofort, solange du Gold hast') + '</div></div>';
  };
  // the line in the card of a damaged building
  D.fixRow = function (g, h, u) {
    return '<div class="uprow"><button class="upbtn" type="button" data-fix="' + u.tile + '"><span>Reparieren: +' + u.repLv + (u.repLv === 1 ? ' Stufe' : ' Stufen') + (u.type === UT.CITY ? ', mehr Truppen' : '') + '</span><small>' + (g.opts.infiniteGold ? 0 : fmt(u.repC)) + ' Gold</small></button></div>';
  };
  D.act = function (a, order) {
    switch (a[1]) {
      case 'who': who = +a[2]; return true;
      case 'tab': tab = a[2]; return true;
      case 'more': all = !all; return true;
      case 'view': view = a[2]; return true;
      case 'morec': whoC = !whoC; return true;
      case 'sellm': sell = a[2] === '1'; return true;
      case 'good': good = a[2]; return true;
      case 'ask': order({ k: 'deal', p: +a[2], g: a[3], sell: +a[4], more: +a[5], say: 'Anfrage geschickt' }); return true;
      case 'spur': G.ui.closeModal(); if (!G.Spur.show) G.ui.spur(); return true;
      case 'spots': { const g = G.ui.game, l = g.chipSpots(); D.spotsT = performance.now() + 60000; G.ui.closeModal(); if (l.length) { const c = g.human.units.find(function (u) { return u.type === UT.CITY; }) || g.human.units[0] || l[0]; let b = null, bs = -1; for (const o of l) { const s = g.owner[o.t] === g.human.id ? 2 : 1 / (1 + Math.hypot(o.x - c.x, o.y - c.y)); if (s > bs) { bs = s; b = o; } } if (b && bs > 0) G.ui.view.flyTo(b.x, b.y, Math.max(1.4, Math.min(3, G.ui.view.cam.z))); } return true; }
      case 'chipT': order({ k: 'research', id: a[2], say: 'Wird erforscht' }); break;
      case 'send': order({ k: 'send', p: +a[2], g: a[3], r: +a[4], say: G.goodName(a[3]) + ' geschickt' }); break;
      case 'want': order({ k: 'want', p: +a[2], g: a[3], free: +a[4] }); break;
      case 'hunt': order({ k: 'hunt', p: +a[2] }); break;
      case 'sank': order({ k: 'sank', p: +a[2] }); break;
      case 'emb': order({ k: 'emb', p: +a[2], on: +a[3] }); break;
      case 'kw': order({ k: 'kw', on: +a[2], say: +a[2] ? 'Kriegswirtschaft läuft' : 'Wieder Friedenswirtschaft' }); break;
      case 'fix': order({ k: 'fix', t: +a[2], say: 'Reparatur läuft' }); break;
      case 'auto': order({ k: 'fix', t: -1, auto: +a[2] }); break;
    }
    return false;
  };

  // ---------- on the map ----------
  // a bombed track: a crater over the rails, sleepers thrown about; mended tracks look as before
  D.ground = function (ctx, g, z, ox, oy, v) {
    if (!g.eco || z < 2) return;
    for (const e of g.rails) {
      if (!(e.cutUntil > g.ticks) || !(e.hit >= 0)) continue;
      const x = (e.hit % g.W + 0.5) * z + ox, y = ((e.hit / g.W | 0) + 0.5) * z + oy; if (x < -40 || y < -40 || x > v.cw + 40 || y > v.ch + 40) continue;
      const r = Math.max(5, z * 1.5), rnd = function (i) { const k = Math.sin(e.hit * 12.9 + i * 78.2) * 43758.5; return k - Math.floor(k); };
      ctx.save(); ctx.translate(x, y);
      for (const c of [[1.25, 'rgba(70,52,36,.55)'], [0.95, '#5d4632'], [0.62, '#2e231a']]) { ctx.beginPath(); for (let i = 0; i <= 14; i++) { const a = i / 14 * TAU, q = r * c[0] * (0.82 + 0.3 * rnd(i % 14)); ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } ctx.fillStyle = c[1]; ctx.fill(); }
      ctx.lineCap = 'round';
      for (let i = 0; i < 6; i++) { const a = rnd(i + 20) * TAU, d = r * (0.7 + 0.7 * rnd(i + 30)), b = rnd(i + 40) * TAU, l = r * 0.26; ctx.lineWidth = Math.max(1.5, r * 0.13); ctx.strokeStyle = i % 3 ? '#7d5b3c' : '#b9bec4'; ctx.beginPath(); ctx.moveTo(Math.cos(a) * d - Math.cos(b) * l, Math.sin(a) * d - Math.sin(b) * l); ctx.lineTo(Math.cos(a) * d + Math.cos(b) * l, Math.sin(a) * d + Math.sin(b) * l); ctx.stroke(); }
      ctx.restore();
    }
  };
  // the best places for chips, for a minute after the button on the page «Chips»: a ring between steel and gold
  D.above = function (ctx, g, z, ox, oy, v) {
    if (!g.eco || !(D.spotsT > performance.now())) return; const R = Math.max(18, G.STUFEN.near * 0.8 * g.S * z);
    for (const o of g.chipSpots()) {
      const x = (o.x + 0.5) * z + ox, y = (o.y + 0.5) * z + oy; if (x < -R || y < -R || x > v.cw + R || y > v.ch + R) continue; const mine = g.owner[o.t] === g.human.id;
      ctx.save(); ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.fillStyle = 'rgba(122,92,214,.2)'; ctx.fill(); ctx.setLineDash([8, 6]); ctx.lineWidth = 2.5; ctx.strokeStyle = mine ? '#fff' : '#a08bf0'; ctx.stroke(); ctx.restore(); G.Welt.cargo(ctx, 'elek', x, y);
    }
  };
})(globalThis.G = globalThis.G || {});
