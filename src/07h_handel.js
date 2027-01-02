// «Rework», plan 8 step 4 on the screen (src/04h_handel.js, doku/welt.md, «Handel, Druck und Preis des Krieges»): the page
// «Handel» (what do I have and need, whom do I ask, what runs; «Länder»: send and press), the page «Chips» (everything
// about chips and nowhere else) and the box «Zu Hause» on the page «Krieg». Reads the game, never changes it.
(function (G) {
  'use strict';
  const D = G.Handel = {}, UT = G.UT, PT = G.PT, STOCK = ['oel', 'stahl'], TAU = Math.PI * 2;
  const $ = function (id) { return document.getElementById(id); }, esc = function (s) { return G.ui.esc(s); }, fmt = function (v) { return G.fmt(Math.round(v)); };
  let info = false, who = 0, tab = 'deal', sell = false, good = 'oel', whoC = false;
  const btn = function (act, text, off, tip, cls) { return '<button type="button" class="wb ' + (cls || '') + '" data-act="we:' + act + '"' + (off ? ' disabled' : '') + (tip ? ' title="' + esc(tip) + '"' : '') + '>' + text + '</button>'; };
  const pic = function (k, n) { return k === 'gold' ? G.ui.svg('gold', n) : '<span class="gi">' + G.Welt.icon(k, n) + '</span>'; };
  const css = function () {
    if ($('hdCss')) return;
    const e = document.createElement('style'); e.id = 'hdCss';
    e.textContent = '#weCard .wb.go{background:var(--accent);color:#1b1405;border-color:transparent}#weCard .wb.go small{color:#4a3a10}#weCard .hdWho{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px;margin:6px 0 4px}#weCard .hdP{display:grid;grid-template-columns:12px 1fr;gap:0 8px;align-items:center;text-align:left;padding:7px 9px;border:1px solid var(--line);border-radius:9px;background:rgba(255,255,255,.04);color:var(--ink);font:600 14.5px var(--display);cursor:pointer;min-width:0}' +
      '#weCard .hdInf{margin:6px 0 10px;border:1px solid var(--line);border-radius:10px;background:rgba(255,255,255,.04)}#weCard .hdInf button{display:flex;align-items:center;gap:9px;width:100%;min-height:42px;padding:6px 11px;border:0;background:none;color:var(--ink);font:600 14.5px var(--display);text-align:left;cursor:pointer;flex-wrap:wrap}#weCard .hdInf i{display:grid;place-items:center;width:22px;height:22px;border-radius:50%;background:var(--accent);color:#1b1405;font:700 15px Georgia,serif}#weCard .hdInf span{margin-left:auto;color:var(--muted);font-weight:500;font-size:13px}#weCard .hdInf dl{display:grid;grid-template-columns:auto 1fr;gap:6px 12px;margin:0;padding:4px 12px 12px;font-size:13.5px;line-height:1.4}#weCard .hdInf dt{font-weight:700}#weCard .hdInf dd{margin:0;color:var(--muted)}#weCard .hdInf dd b{color:var(--ink)}#weCard small em.neg{color:#ff9a8c}#weCard small em.pos,#weCard .hdInf em.pos{color:#6fdc9c}#weCard .hdInf em.neg{color:#ff9a8c}' +
      '#weCard .hdP:hover{background:rgba(255,255,255,.09)}#weCard .hdP[aria-pressed=true]{border-color:var(--accent);background:rgba(244,183,64,.16)}#weCard .hdP i{width:12px;height:12px;border-radius:50%}#weCard .hdP b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#weCard .hdP small{grid-column:2;color:var(--muted);font-size:12px}' +
      '#weCard .hdW{margin-left:6px;opacity:.85}#weCard .hdW svg,#weCard .notes svg{fill:currentColor;vertical-align:-2px}#weCard .hdP small.war{color:#ff8a80}#weCard .hdP small.good{color:#63d391}' +
      '#weCard .hdTabs{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;margin:8px 0 10px}#weCard .hdTabs button{height:40px;border:1px solid var(--line);border-radius:9px;background:rgba(255,255,255,.05);color:var(--ink);font:700 15px var(--display);cursor:pointer}#weCard .hdTabs button[aria-pressed=true]{border-color:var(--accent);background:rgba(244,183,64,.18)}' +
      '#weCard .hdG{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:4px 10px;align-items:center;padding:8px 0;border-top:1px solid var(--line)}#weCard .hdG b{font:700 15px var(--display)}#weCard .hdG small{display:block;color:var(--muted);font-size:12.5px;font-weight:500}#weCard .hdG .wbtns{margin:0;justify-content:flex-end}' +
      '#weCard .hdBar{position:relative;height:14px;border-radius:7px;background:rgba(255,255,255,.1);margin:26px 0 8px}#weCard .hdBar>i{display:block;height:100%;border-radius:7px;background:linear-gradient(90deg,#e0a030,#e2553d)}#weCard .hdBar span{position:absolute;top:-19px;transform:translateX(-50%);font:600 12px var(--display);color:var(--muted);white-space:nowrap}#weCard .hdBar span::after{content:"";position:absolute;left:50%;top:17px;width:2px;height:18px;background:var(--ink)}#weCard .hdBar span.ok{color:#63d391}' +
      '#weCard .hdL{display:grid;grid-template-columns:1fr auto;gap:2px 12px;font-size:13.5px;margin:4px 0 8px}#weCard .hdL b{font:700 14px var(--display);text-align:right}' +
      '#weCard .hdRes{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:8px;margin:4px 0 6px}#weCard .hdR{padding:9px 11px;border:1px solid var(--line);border-radius:11px;background:rgba(255,255,255,.04)}#weCard .hdR .t{display:flex;align-items:center;gap:7px;font:700 15px var(--display)}#weCard .hdR .t em{margin-left:auto;font:600 12px var(--display);font-style:normal;padding:1px 8px;border-radius:8px;background:rgba(255,255,255,.08);color:var(--muted)}#weCard .hdR .t em.no{background:rgba(255,110,90,.2);color:#ff9a8c}#weCard .hdR .t em.yes{background:rgba(70,200,120,.18);color:#6fdc9c}' +
      '#weCard .hdR .v{display:flex;align-items:baseline;gap:8px;margin-top:3px;font:700 21px var(--display)}#weCard .hdR .v small{font:600 13px var(--display)}#weCard .hdR .p{color:var(--muted);font-size:12.5px;margin-bottom:5px}#weCard .hdR .wbtns{margin:0}#weCard .hdR .wb{flex:1;justify-content:center;padding:4px 6px}' +
      '#weCard .hdAsk{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}#weCard .hdQ{display:grid;grid-template-columns:12px minmax(0,1fr) auto;gap:2px 10px;align-items:center;padding:8px 0;border-top:1px solid var(--line)}#weCard .hdQ>i{width:12px;height:12px;border-radius:50%}#weCard .hdQ b{font:700 15px var(--display)}#weCard .hdQ small{display:block;color:var(--muted);font-size:12.5px}#weCard .hdQ .wbtns{margin:0;justify-content:flex-end}#weCard .hdQ small.no{color:#ff9a8c}#weCard .hdQ small.ok{color:#6fdc9c}#weCard .hdQ small.wt{color:var(--accent)}' +
      '#weCard .dpl{display:grid;grid-template-columns:200px minmax(0,1fr);gap:14px;align-items:start}#weCard .dpL{display:grid;gap:4px;position:sticky;top:50px;max-height:min(560px,calc(100dvh - 130px));overflow-y:auto}#weCard .dpL .hdP{padding:5px 9px}#weCard .dpH{display:flex;align-items:center;gap:9px}#weCard .dpH i{width:16px;height:16px;border-radius:50%}#weCard .dpH b{font:700 22px var(--display)}#weCard .dpH em{margin-left:auto;font:600 14px var(--display);font-style:normal;color:var(--muted)}#weCard .dpH .war{color:#ff8a80}#weCard .dpH .good{color:#63d391}#weCard .dpW{display:block;margin:2px 0 6px;color:#ff8a80}#weCard .dpW svg{fill:currentColor;vertical-align:-2px;margin-right:5px}' +
      '#weCard .dpTs{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:6px;margin:8px 0 12px}#weCard .dpT{display:grid;justify-items:center;align-content:center;gap:3px;min-height:66px;padding:7px 4px;border:1px solid var(--line);border-radius:10px;background:rgba(255,255,255,.05);color:var(--ink);cursor:pointer;text-align:center}#weCard .dpT svg{fill:currentColor}#weCard .dpT b{font:600 14px/1.1 var(--display)}#weCard .dpT small{color:var(--muted);font:600 12px var(--display)}#weCard .dpT:hover:not(:disabled){background:rgba(255,255,255,.11)}#weCard .dpT:disabled{opacity:.45;cursor:default}#weCard .dpT.go{background:var(--accent);color:#1b1405}#weCard .dpT.go small{color:#4a3a10}#weCard .dpT.bad{color:#ff9a8c}#weCard .dpT.on{border-color:#ff8a80}#weCard .dpV{display:flex;align-items:center;gap:6px;color:var(--muted);font:600 13px var(--display)}#weCard .dpV svg{fill:currentColor}' +
      '#weCard em.neg,#weCard em.pos{font-style:normal}#weCard .hdG small.no{color:#ff9a8c}#weCard .hdG small.ok{color:#6fdc9c}#weCard select{height:34px;background:#223047;color:var(--ink);border:1px solid var(--line);border-radius:8px;padding:0 6px}@media(max-width:640px){#weCard .dpl{grid-template-columns:1fr}#weCard .dpTs{grid-template-columns:repeat(3,1fr)}#weCard .dpR .gNeed span{flex:1 1 56px;padding:5px 7px}#weCard .dpL{display:flex;overflow-x:auto;position:static}#weCard .dpL .hdP{flex:none}}' +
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
  D.pick = function (id, t) { who = id; tab = t || 'deal'; };
  const N = function (k, v) { return G.goodT(k, v); };
  // a reason in a word or two; the whole of it is the title
  const SHORT = [[/im Krieg/, 'Krieg'], [/Bau einen Hafen$/, 'Hafen fehlt'], [/Bau einen Flugplatz, /, 'Flugplatz fehlt'], [/Reichweite/, 'Ausser Reichweite'], [/gestoppt/, 'Handel gestoppt'], [/handelt nicht/, 'Handelt nicht mit dir'], [/Verträge/, 'Zu viele Verträge'],
    [/^Du hast kein/, 'Hast du nicht'], [/hat keine? /, 'Hat nichts'], [/traut dir nicht/, 'Traut dir nicht'], [/selbst genug/, 'Hat genug'], [/braucht es selbst/, 'Braucht es selbst'], [/überlegt/, 'Überlegt noch']];
  const short = D.short = function (t) { for (const e of SHORT) if (e[0].test(t)) return e[1]; return String(t || '').split(/[:,.]/)[0]; };
  const why = function (t, cls, pre) { return '<small class="' + (cls || 'no') + '" title="' + esc(t) + '">' + (pre || '') + esc(short(t)) + '</small>'; };
  const perMin = function (k, v) { return '<em class="' + (v < 0 ? 'neg' : 'pos') + '">' + (v < 0 ? '−' : '+') + N(k, Math.abs(v)) + '/min</em>'; };
  const asked = function (h, q, k, sl) { return (h.asks || []).find(function (e) { return e.q === q.id && e.good === k && e.sell === (sl ? 1 : 0); }); };
  const gold = function (v) { return '<em class="' + (v < 0 ? 'neg' : 'pos') + '">' + (v < 0 ? '−' : '+') + fmt(Math.abs(v)) + ' Gold/min</em>'; };
  // What trade is good for (2.1.2027, «nowhere does it say what it brings»): always a button, with what the contracts bring
  // right now; open, the rules in a few words (doku/welt.md, «Was Verträge bringen»)
  const INFO = [['Verkaufen', 'Du gibst Rohstoffe und bekommst <b>mehr Gold</b>: den vollen Preis, auf dem Weltmarkt nur 80 %.'], ['Kaufen', 'Du bekommst Rohstoffe und <b>zahlst Gold</b> dafür, ein Fünftel weniger als auf dem Weltmarkt. Es kommt so lange, bis dein Lager voll ist: Das kann am Anfang viel kosten.'],
    ['Viele Verträge', 'Du verkaufst nie mehr, als du hast. Ein zweiter Käufer hilft nur, wenn bei dir viel übrig bleibt.'], ['Lange Verträge', 'Der Preis steigt langsam bis 15 %: gut für den Verkäufer.'], ['Vorsicht', 'Bei Krieg ist der Vertrag weg. Kapert jemand das Schiff, ist die Ladung weg.']];
  function infoBox(g, h) {
    let v = 0, n = 0; for (const d of g.deals) if (d.a === h.id || d.b === h.id) { v += g.dealGold(d, h); n++; }
    return '<div class="hdInf"><button type="button" data-act="we:info" aria-expanded="' + info + '"><i>i</i><b>Was bringt Handel?</b><span>' + (n ? 'Deine Verträge: ' + gold(v) : 'Noch kein Vertrag') + '</span></button>' + (info ? '<dl>' + INFO.map(function (e) { return '<dt>' + e[0] + '</dt><dd>' + e[1] + '</dd>'; }).join('') + '</dl>' : '') + '</div>';
  }
  // what a contract would bring or cost, before one asks
  const guess = function (g, h, q, k, sl, w, more) { const v = w ? g.dealGuess(sl ? h : q, sl ? q : h, k, w, more ? sl ? 0.8 : 1.25 : 0) : 0; return v < 1000 ? '' : '<small class="hdGs">' + (sl ? 'bringt etwa ' + gold(v) : 'kostet etwa ' + gold(-v)) + '</small>'; };
  // Questions of others that wait for an answer: about chips on the page «Chips», all others on «Handel»
  function inbox(g, h, chips) {
    let s = '';
    if (h.dealAsk) for (const e of h.dealAsk) {
      const q = g.players[e.p]; if (!q || !q.alive || (e.good === 'elek') !== chips) continue;
      if (e.pac) { s += '<div class="wbox"><div class="whd">' + G.ui.svg('port', 18) + esc(q.name) + ' pachtet einen Stützpunkt <small>+' + fmt(e.rent) + '/min</small></div><div class="wbtns">' + btn('yes:' + e.id, 'Annehmen', false, '', 'go') + btn('no:' + e.id, 'Ablehnen') + '</div></div>'; continue; }
      s += '<div class="wbox"><div class="whd">' + pic(e.good, 18) + esc(q.name) + (e.want ? ' verlangt ' : e.sell ? ' verkauft dir ' : ' kauft dir ab: ') + G.goodName(e.good) + ' <small>' + (e.want ? (e.free ? 'umsonst · ' : '') + 'dann Frieden' : e.more ? (e.sell ? '−20 %' : '+25 %') : 'Weltpreis') + '</small></div>' +
        '<div class="wbtns">' + btn('yes:' + e.id, 'Annehmen', false, '', 'go') + btn('no:' + e.id, 'Ablehnen') + '</div></div>';
    }
    return s;
  }
  // The contracts that run: what, with whom, how it goes over, how much; with the reason when nothing comes
  function running(g, h, chips) {
    const l = g.deals.filter(function (d) { return (d.a === h.id || d.b === h.id) && (d.good === 'elek') === chips; }); if (!l.length) return '';
    let s = '<h3>Verträge ' + l.length + (chips ? '' : ' / ' + g.dealMax(h)) + '</h3>';
    for (const d of l) {
      const sl = d.a === h.id, q = g.players[sl ? d.b : d.a], w = G.WAYS[d.way];
      const how = d.way === '' ? why(g.noWay(h, q), 'no', 'Steht still: ') : '<small>' + (d.rate > 0 || d.sum > 0 ? (d.free && d.good !== 'gold' ? '' : gold(g.dealGold(d, h)) + ' · ') + (d.good === 'gold' ? '' : N(d.good, d.rate) + '/min · ') + 'bisher ' + N(d.good, d.sum) : 'unterwegs') + (d.free ? ' · umsonst, noch ' + Math.ceil((d.until - g.ticks) / 600) + ' min' : ' · ' + Math.round(100 * g.dealPay(d)) + ' % vom Weltpreis') + '</small>';
      s += '<div class="hdQ"><i style="background:' + q.css + '"></i><span><b class="hdN">' + pic(d.good, 15) + G.goodName(d.good) + (sl ? ' an ' : ' von ') + esc(q.name) + (w ? ' <span class="hdW">' + G.ui.svg(w[0], 14) + '</span>' : '') + '</b>' + how + '</span><span class="wbtns">' + btn('end:' + d.id, 'Beenden') + '</span></div>';
    }
    return s;
  }
  // One row per country for «k kaufen» or «k verkaufen»: what it has or lacks, and the button to ask. Only what cannot work
  // locks the button; what it will probably say is written beside it, and how the last question ended
  function partners(g, h, k, sl) {
    const l = others(g, h), near = g.neighbors(h).ids; ways(g, h, l); let n = 0, off = 0, any = whoC;
    const list = l.map(function (q) {
      const f = q.fl || {}, over = Math.round((f[k] || 0) - (f['u' + k] || 0)), hard = g.dealHard(h, q, k, sl), mind = hard ? '' : g.dealMind(h, q, k, sl, false), e = asked(h, q, k, sl);
      return [q, over, hard, mind, e, (e ? 9 : 0) + (hard ? hard === 'Läuft schon' ? 6 : -9 : mind ? 0 : 5) + (h.allies.has(q.id) ? 0.5 : 0) + (near.has(q.id) ? 0.2 : 0) + Math.max(-1, Math.min(1, (sl ? -over : over) / 1e7))];
    }).sort(function (a, b) { return b[5] - a[5] || a[0].id - b[0].id; });
    if (!list.some(function (e) { return !e[2] || e[2] === 'Läuft schon'; })) any = true;   // nobody can: then at least the reasons
    let s = '';
    for (const e of list) {
      const q = e[0]; if (e[2] && e[2] !== 'Läuft schon') { off++; if (!any) continue; } if (++n > (whoC ? 60 : 6)) continue;
      const w = way.get(q.id), a = e[4], run = e[2] === 'Läuft schon', st = q.st ? q.st[k] : 0;
      const txt = a && !a.ans ? '<small class="wt">Wartet auf Antwort</small>' : a && a.ans === 2 ? why(a.why, 'no', 'Nein: ') : run ? '<small class="ok">Vertrag läuft</small>' : e[2] ? why(e[2]) : e[3] ? why(e[3], 'no', 'Eher nein: ') : '<small class="ok">Sagt wohl ja</small>';
      s += '<div class="hdQ"><i style="background:' + q.css + '"></i><span><b class="hdN">' + (q.flag ? G.flagOf(q.flag) + ' ' : '') + esc(q.name) + (w ? '<span class="hdW" title="Verbindung: ' + G.WAYS[w][1] + '">' + G.ui.svg(G.WAYS[w][0], 14) + '</span>' : '') + '</b><small>' + N(k, st) + ' ' + perMin(k, e[1]) + '</small>' + (run || e[2] ? '' : guess(g, h, q, k, sl, w, a && a.ans === 2)) + txt + '</span><span class="wbtns">' +
        (run ? '' : a && a.ans === 2 && !a.more ? btn('ask:' + q.id + ':' + k + ':' + (sl ? 1 : 0) + ':1', sl ? 'Billiger anbieten <small>−20 %</small>' : 'Mehr bieten <small>+25 %</small>', !!e[2], e[2], 'go') : btn('ask:' + q.id + ':' + k + ':' + (sl ? 1 : 0) + ':0', a && !a.ans ? 'Wartet' : 'Anfragen', !!e[2] || (a && !a.ans), e[2], e[2] || e[3] ? '' : 'go')) + '</span></div>';
    }
    if (!n) s = '<small class="notes">Kein Land mehr da</small>';
    return s + ((off && !any) || whoC || n > 6 ? '<div class="wbtns">' + btn('morec', whoC ? 'Weniger zeigen' : 'Alle Länder') + '</div>' : '');
  }
  // What there is of a good, and the two buttons of the world market
  function stock(g, h, k, now) {
    const f = h.fl || {}, have = h.st ? h.st[k] : 0, cap = g.storeOfGood(h, k), use = k === 'oel' ? g.oilNeed(h).all : f['u' + k] || 0, net = (f[k] || 0) - use, P = g.mkP[k], rel = G.Welt.price(g, k), rich = g.opts.infiniteGold;
    const no = have < cap * 0.12 && net < 0, yes = have > cap * 0.6 || (net > 0 && have > cap * 0.25), c = Math.min(0.1 * cap, cap - have) * P * g.buyAt(h), v = Math.min(0.5 * cap, have) * P * g.sellAt(h);
    return '<div class="hdR"><div class="t">' + pic(k, 18) + G.GOOD[k].name + '<em class="' + (no ? 'no' : yes ? 'yes' : '') + '">' + (no ? 'fehlt' : yes ? 'übrig' : 'reicht') + '</em></div><div class="v">' + N(k, have) + '<small class="' + (net < 0 ? 'neg' : 'pos') + '">' + (net < 0 ? '−' : '+') + N(k, Math.abs(net)) + '/min</small></div><div class="wbar"><i style="width:' + Math.min(100, 100 * have / cap).toFixed(0) + '%"></i></div><div class="p">Weltpreis <b class="' + (rel > 1.1 ? 'neg' : rel < 0.9 ? 'pos' : '') + '">' + Math.round(100 * rel) + ' %</b> · Platz ' + N(k, cap) + '</div>' + (now ? '<div class="wbtns">' +
      btn('mkt:' + k + ':0.1', 'Kaufen <small>' + fmt(rich ? 0 : c) + '</small>', cap - have < cap * 0.01 || (!rich && h.gold < c * 0.2), 'Vom Weltmarkt: ein Zehntel des Lagers, kommt mit dem Schiff') + btn('mkt:' + k + ':-0.5', 'Verkaufen <small>+' + fmt(v) + '</small>', have < cap * 0.01, 'Sofort auf dem Weltmarkt') + '</div>' : '') + '</div>';
  }
  // the world: what moves the prices, and the wars over oil one can take part in with gold (src/04q_oel.js)
  function world(g, h) {
    const e = g.mkE, l = g.oilWars().filter(function (w) { return w[0] !== h && w[1] !== h; }).slice(0, 4), T = g.ticks; let s = '';
    if (e) s += '<div class="kwTip">' + esc(e.text) + ' · ' + Math.max(1, Math.round((e.until - T) / 600)) + ' min</div>';
    if (!l.length) return s;
    s += '<h3 title="Wem du mit Gold hilfst, der liefert dir Öl zum halben Preis">Kriege um Öl</h3>';
    for (const w of l) {
      const x = (g.pxw || []).find(function (o) { return (o.a === w[0].id && o.b === w[1].id) || (o.a === w[1].id && o.b === w[0].id); });
      s += '<div class="hdQ"><i style="background:' + w[0].css + '"></i><span><b class="hdN">' + esc(w[0].name) + ' gegen ' + esc(w[1].name) + '</b><small>' + (x ? esc(g.players[x.a].name) + ' + ' + esc(g.players[x.x].name) + ' · ' + esc(g.players[x.b].name) + ' + ' + esc(g.players[x.y].name) : 'Öl zum halben Preis') + '</small></span>' +
        w.filter(function (q) { return g.oilSites(q) > 0; }).map(function (q) { return D.help(g, h, q, btn); }).join('').replace(/^(.*)$/, '<span class="wbtns">$1</span>') + '</div>';
    }
    return s;
  }
  // help for q, which has oil and is at war: the button that pays what is missing
  D.help = function (g, h, q, b) {
    const no = g.sendWhy(h, q) || g.dealHard(h, q, 'oel', false), miss = Math.max(1, Math.ceil(g.helpNeed(q) * 1.02 - (q.helpG && q.helpG[h.id] || 0))), r = Math.min(1, miss / Math.max(1, h.gold));
    return b('send:' + q.id + ':gold:' + r.toFixed(5), 'Hilf ' + esc(q.name) + ' <small>' + (no ? esc(no) : fmt(miss)) + '</small>', !!no || h.gold < miss, no);
  };
  const pick = function (act, list, on) { return list.map(function (e) { return btn(act + ':' + e[0], e[1]).replace('<button', '<button aria-pressed="' + (on === e[0]) + '"'); }).join(''); };
  // the page «Handel»: what runs, and one list of who buys or sells
  D.page = function (g, h) {
    css();
    let s = infoBox(g, h) + inbox(g, h, false) + world(g, h);
    if (h.sanK > 0.02) s += '<div class="kwTip" title="Frieden, Geschenke und Verbündete helfen">Sanktionen gegen dich: ' + Math.round(100 * h.sanK) + ' % der Welt · Einkauf +' + Math.round(100 * G.HANDEL.sank.buy * h.sanK) + ' %</div>';
    return s + running(g, h, false) + '<h3>Anfragen</h3><div class="hdAsk">' + pick('sellm', [[0, 'Kaufen'], [1, 'Verkaufen']], sell ? 1 : 0) + '<span style="width:10px"></span>' + pick('good', STOCK.map(function (k) { return [k, pic(k, 16) + G.GOOD[k].name]; }), good) +
      (G.Spur ? '<span style="flex:1"></span>' + btn('spur', G.ui.svg('port', 16) + 'Handelswege') : '') + '</div>' + partners(g, h, good, sell);
  };
  // ---------- the page «Länder» (1.1.2027, plan 11 package 5): the countries on the left, on the right everything one can do
  // with the chosen one: peace or alliance, trade, send, press. It also takes the place of the old card of a realm ----------
  D.lands = function (g, h) {
    css();
    const near = g.neighbors(h).ids, c = chosen(g, h, near), q = c[0], l = c[1]; if (!q) return '<div class="kwTip">Kein Land mehr da</div>';
    ways(g, h, l);
    const rank = function (o) { return (h.allies.has(o.id) ? 4000 : 0) + (g.atWar(h, o) ? 5000 : 0) + (near.has(o.id) ? 1000 : 0) + 900 * o.tiles / g.map.landTiles; };
    const r = new Map(l.map(function (o) { return [o, rank(o)]; })); l.sort(function (a, b) { return r.get(b) - r.get(a) || a.id - b.id; });
    return '<div class="dpl"><div class="dpL">' + l.slice(0, 80).map(function (o) { const t = state(g, h, o); return '<button type="button" class="hdP" data-act="we:who:' + o.id + '" aria-pressed="' + (o === q) + '"><i style="background:' + o.css + '"></i><b>' + (o.flag ? G.flagOf(o.flag) + ' ' : '') + esc(o.name) + '</b><small class="' + t[1] + '">' + t[0] + '</small></button>'; }).join('') + '</div><div class="dpR">' + one(g, h, q) + '</div></div>';
  };
  const tile = function (act, icon, name, sub, o) { o = o || {}; return '<button type="button" class="dpT ' + (o.cls || '') + '" data-act="we:' + act + '"' + (o.off ? ' disabled' : '') + (o.tip ? ' title="' + esc(o.tip) + '"' : '') + '>' + G.ui.svg(icon, 20) + '<b>' + name + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</button>'; };
  function one(g, h, q) {
    const T = g.ticks, al = h.allies.get(q.id), war = g.atWar(h, q), t = state(g, h, q), man = q.type === PT.HUMAN, w = way.get(q.id), out = h.embargo.has(q.id), cost = g.px(G.LANG.spyCost), spy = g.spying(h, q);
    const fact = function (n, v) { return '<span><b>' + v + '</b>' + n + '</span>'; }, foes = g.warsOf(q).filter(function (o) { return o !== h && o.type !== PT.BOT; });
    let s = '<div class="dpH"><i style="background:' + q.css + '"></i><b>' + (q.flag ? G.flagOf(q.flag) + ' ' : '') + esc(q.name) + '</b><em class="' + t[1] + '">' + t[0] + (al ? ' · ' + G.ui.clock((al.end - T) / 10) : '') + '</em></div>' +
      '<div class="gNeed">' + fact('Truppen', G.troopsSeen(g, q)) + fact('Gold', fmt(q.gold)) + fact('Land', (100 * q.tiles / Math.max(1, g.map.landTiles - g.falloutCount)).toFixed(1).replace('.', ',') + ' %') + fact('Städte', q.cityLv || 0) + (war && q.will !== undefined ? fact('Wille', Math.round(q.will) + ' %') : '') + '</div>';
    if (foes.length) s += '<small class="dpW">' + G.ui.svg('sword', 13) + foes.slice(0, 4).map(function (o) { return esc(o.name); }).join(', ') + '</small>';
    s += '<div class="dpTs">';
    if (war) s += tile('do:peace', 'flag', q.peace && q.peace[h.id] > T ? 'Frieden annehmen' : 'Frieden anbieten', h.peace && h.peace[q.id] > T ? 'angeboten' : '', { cls: 'go' }) + tile('hunt:' + q.id, 'sub', 'Seewege sperren', 'Schiffe kapern') + tile('bitt:' + q.id + ':ruf:0', 'ally', 'Verbündete rufen', h.allies.size ? 'gegen ' + esc(q.name) : 'du hast keine', { off: !h.allies.size });
    else if (al) s += tile('do:renew', 'ally', 'Verlängern', '') + tile('do:break', 'close', 'Brechen', '', { cls: 'bad' });
    else s += tile('do:ally', 'ally', 'Bündnis', '', { off: !g.canRequestAlliance(h, q) });
    s += tile('do:spy', 'recon', 'Spion', spy ? 'noch ' + Math.ceil((h.spy[q.id] - T) / 600) + ' min' : fmt(cost), { off: spy || (!g.opts.infiniteGold && h.gold < cost) });
    if (!al) { const no = g.sanctionWhy(h, q); let n = 0, k = 0, all = 0; for (const o of g.players) if (o && o.alive && o.type !== PT.BOT && o !== q) { all += o.income || 0; if (g.sanctionJoin(o, h, q) || o === h) { n += o === h ? 0 : 1; k += o.income || 0; } }
      s += tile('sank:' + q.id, 'lock', 'Sanktionen', no ? esc(short(no)) : n + (n === 1 ? ' Land' : ' Länder') + (n ? ' · ' + Math.round(100 * k / Math.max(1, all)) + ' %' : '') + (q.sanK > 0.02 ? ' (jetzt ' + Math.round(100 * q.sanK) + ' %)' : ''), { off: !!no, tip: 'So viele Länder machen mit, so viel der Weltwirtschaft handelt dann nicht mehr mit ihm' }); }
    s += tile('emb:' + q.id + ':' + (out ? 0 : 1), 'port', out ? 'Handel erlauben' : 'Handel stoppen', '', { cls: out ? 'on' : '' }) + tile('fly:' + q.id, 'target', 'Zeigen', '') + '</div>';
    const tabs = (war ? [] : [['deal', 'Handeln'], ['send', 'Schicken'], ['bitt', 'Bitten']]).concat(al ? [] : [['press', 'Druck machen']]), at = tabs.some(function (e) { return e[0] === tab; }) ? tab : tabs[0][0];
    return s + (war ? '<h3>Druck machen</h3>' : '<div class="hdTabs" style="grid-template-columns:repeat(' + tabs.length + ',1fr)">' + tabs.map(function (e) { return '<button type="button" data-act="we:tab:' + e[0] + '" aria-pressed="' + (at === e[0]) + '">' + e[1] + '</button>'; }).join('') + '</div>') + (at === 'bitt' ? G.Bitte.page(g, h, q, btn) : at === 'deal' ? deal(g, h, q, w) : at === 'send' ? send(g, h, q, al) : press(g, h, q, man));
  }
  // ---------- chips: everything about them, and nowhere else (30.12.2026) ----------
  const USE = [['Flugabwehrkanone', UT.SAM, 3], ['Flugabwehr', UT.SAM, 0], ['Radar', UT.SAM, 2], ['Flugplatz', UT.SILO, 1], ['Silo', UT.SILO, 0], ['Jet', UT.FIGHTER], ['Bomber', UT.BOMBER], ['Tarnflugzeug', UT.STEALTH], ['Marschflugkörper', UT.CRUISE], ['Atombombe', UT.ATOM], ['Wasserstoffbombe', UT.HYDROGEN], ['MIRV', UT.MIRV]];
  const PLACE = ['schwacher Ort', 'Stahl nah', 'Gold nah', 'Stahl und Gold nah'];
  D.chips = function (g, h) {
    css(); const C = G.WELT.chip, have = h.st ? h.st.elek : 0, rich = g.opts.infiniteGold, P = g.mkP.elek, S = G.STUFEN, one = C * P;
    let s = infoBox(g, h) + inbox(g, h, true) + '<div class="wbox">' + G.Welt.good(g, h, 'elek') + '</div>';
    s += '<label class="gAuto"><input type="checkbox" data-auto="1"' + (h.autoB ? ' checked' : '') + '>Was fehlt, von selbst kaufen</label><h3>Verbrauch pro Stück</h3><div class="gNeed">' +
      USE.filter(function (e) { return g.matOf(e[1], e[2]) === 'elek' && (!G.isPlane(e[1]) || !g.planeWhy(h, e[1])); }).map(function (e) { const n = g.matNeed(h, g.ecoBase(h, e[1], e[2]), 'elek'); return '<span class="' + (have >= n - 1 ? 'yes' : 'no') + '"><b>' + Math.round(n / C) + '</b>' + e[0] + '</span>'; }).join('') + '</div>';
    s += G.Bitte.topPage(g, h, btn) + running(g, h, true) + '<h3>Anfrage</h3><div class="hdAsk">' + [[0, 'Chips kaufen'], [1, 'Chips verkaufen']].map(function (e) { return btn('sellm:' + e[0], e[1]).replace('<button', '<button aria-pressed="' + (sell === !!e[0]) + '"'); }).join('') + '</div>' + partners(g, h, 'elek', sell);
    // the own factories: the best places first
    const fs = h.units.filter(function (u) { return u.type === UT.FACTORY && u.built; }).map(function (u) { const lk = g.chipPlace(u), m = g.fabMul(h) * g.railMul(h); return [u, lk, g.prodPlan(h, 'elek', Math.max(u.level, S.prodLv), u.opt, m, lk).out]; }).sort(function (a, b) { return (g.prodOf(b[0]) === 'elek') - (g.prodOf(a[0]) === 'elek') || b[2] - a[2]; });
    s += '<h3>Herstellen</h3><div class="wbtns">' + btn('spots', 'Beste Orte zeigen <small>bis ' + String(Math.round(10 * S.out[2] / S.out[0]) / 10).replace('.', ',') + ' ×</small>', false, 'Wo ein Stahl- und ein Goldgebiet nahe beieinander liegen') + '</div>';
    for (const e of fs.slice(0, 8)) {
      const u = e[0], on = g.prodOf(u) === 'elek', low = u.level < S.prodLv;
      s += '<div class="hdQ"><i style="background:' + ['#8b939c', '#e0a030', '#e0a030', '#46c878'][e[1]] + '"></i><span><b>Fabrik Stufe ' + u.level + '</b><small>' + PLACE[e[1]] + '</small><small class="' + (on ? 'ok' : '') + '">' + (low ? 'ab Stufe ' + S.prodLv : (on ? '' : 'möglich: ') + N('elek', e[2]) + '/min') + '</small></span><span class="wbtns">' + btn('show:' + u.id, 'Zeigen') + btn('prod:' + u.id + ':' + (on ? u.site >= 0 ? 'raw' : 'ware' : 'elek'), on ? 'Aufhören' : 'Chips machen', low && !on, low ? 'Zuerst ausbauen' : '', on || e[1] < 3 ? '' : 'go') + '</span></div>';
    }
    if (!fs.length) s += '<small class="notes">Noch keine Fabrik</small>';
    const L = G.LINE.chip, lv = g.lineLv(h, 'chip'), t = L.steps[lv];
    if (t) { const no = g.techWhy(h, t.id), lab = (h.lab || []).some(function (r) { return r.id === t.id; }); s += '<h3>Forschung</h3>' + line('elek', esc(t.name), esc(t.what) + (no && !lab ? '<br>' + esc(no) : ''), lab ? '<small>läuft</small>' : btn('chipT:' + t.id, 'Erforschen <small>' + fmt(g.techGold(h, t.id)) + '</small>', !!no, no)); }
    return s;
  };
  const line = function (k, name, small, buttons, more) { return '<div class="hdG">' + (k[0] === '!' ? G.ui.svg(k.slice(1), 22) : pic(k, 22)) + '<span><b>' + name + '</b><small>' + small + '</small>' + (more || '') + '</span><span class="wbtns">' + buttons + '</span></div>'; };
  function deal(g, h, q, w) {
    const f = q.fl || {}, no0 = w ? '' : g.noWay(h, q); let s = infoBox(g, h) + '<div class="dpV">' + (w ? G.ui.svg(G.WAYS[w][0], 15) + G.WAYS[w][1] : why(no0)) + '</div>';
    for (const k of g.chips() ? STOCK.concat(['elek']) : STOCK) {
      const own = Math.round((f[k] || 0) - (f['u' + k] || 0)); let say = '';
      s += line(k, G.GOOD[k].name, N(k, q.st ? q.st[k] : 0) + ' ' + perMin(k, own), [0, 1].map(function (sl) {
        const no = g.dealHard(h, q, k, !!sl), e = asked(h, q, k, !!sl), wait = e && !e.ans; if (e && e.ans === 2) say += why(e.why, 'no', 'Nein: '); else if (!no && !say) { const m = g.dealMind(h, q, k, !!sl, false); if (m && !sl) say = why(m, 'no', 'Eher nein: '); }
        return btn('ask:' + q.id + ':' + k + ':' + sl + ':' + (e && e.ans === 2 && !e.more ? 1 : 0), wait ? 'Wartet' : no === 'Läuft schon' ? 'Läuft' : (sl ? 'Verkaufen' : 'Kaufen') + (e && e.ans === 2 && !e.more ? ' <small>' + (sl ? '−20 %' : '+25 %') + '</small>' : ''), !!no || wait, no); }).join(''), say);
    }
    return s;
  }
  function send(g, h, q, al) {
    const no = g.sendWhy(h, q), st = h.st || {}, rich = g.opts.infiniteGold; let s = no ? '<div class="dpV">' + why(no) + '</div>' : '';
    const part = function (k, have) { return [10, 25, 50].map(function (n) { return btn('send:' + q.id + ':' + k + ':' + n / 100, n + ' %', !!no || have < 10, fmt(have * n / 100)); }).join(''); };
    s += line('gold', 'Gold', fmt(h.gold), part('gold', h.gold));
    for (const k of STOCK) s += line(k, G.GOOD[k].name, fmt(st[k] || 0), part(k, st[k] || 0));
    if (al) {
      const rm = g.roomFor(q), F = G.ui.fmtT; s += line('!troops', 'Truppen', F(h.troops) + ' · Platz ' + F(rm), [10, 25, 50].map(function (n) { return btn('do:troops' + n, n + ' %', rm < 10, F(Math.min(h.troops * n / 100, rm))); }).join(''));
      s += '<h3 title="Du bezahlst, der Verbündete feuert sie gratis ab">Waffen</h3><div class="wbtns">' + G.GIFT.filter(function (u) { return !G.langCut(u) || u === UT.SRBM; }).map(function (u) { const c = g.cost(h, u); return btn('do:arms' + u, esc(G.ui.plain(u)) + ' <small>' + fmt(c) + '</small>', !rich && h.gold < c); }).join('') + '</div>';
      const mine = G.techList(g).filter(function (t) { return g.has(h, t.id) && !g.has(q, t.id) && !(q.tech && q.tech[t.id] === -1); });
      if (mine.length) s += '<h3>Forschung</h3><div class="wbtns"><select id="giveTech">' + mine.map(function (t) { return '<option value="' + t.id + '">' + esc(t.name) + '</option>'; }).join('') + '</select><select id="givePrice"><option value="0">schenken</option><option value="500000">500K</option><option value="1000000">1M</option><option value="3000000">3M</option></select>' + btn('do:give', 'Schicken') + '</div>';
    }
    return s;
  }
  function press(g, h, q, man) {
    const H = G.HANDEL.press, p = g.pressOf(h, q), f = q.fl || {};
    let s = '<div class="hdBar"><i style="width:' + p[0] + '%"></i><span class="' + (p[0] >= H.trade ? 'ok' : '') + '" style="left:' + H.trade + '%">verkauft</span><span class="' + (p[0] >= H.free ? 'ok' : '') + '" style="left:' + H.free + '%">umsonst</span></div>' +
      '<div class="hdL">' + p[1].filter(function (e) { return e[1]; }).map(function (e) { return '<span>' + e[0] + '</span><b>+' + e[1] + '</b>'; }).join('') + '</div>';
    for (const k of STOCK) {
      const a = g.wantWhy(h, q, k, false), made = f[k] || 0;
      s += line(k, G.GOOD[k].name, perMin(k, made), a ? '' : btn('want:' + q.id + ':' + k + ':0', 'Verkaufen lassen', !man && p[0] < H.trade, 'Ab ' + H.trade + ' Druck') + btn('want:' + q.id + ':' + k + ':1', 'Umsonst', !man && p[0] < H.free, 'Ab ' + H.free + ' Druck'), a ? why(a, a === 'Läuft schon' ? 'ok' : 'no') : '');
    }
    const a = g.wantWhy(h, q, 'gold', true);
    return s + line('gold', 'Gold', perMin('gold', Math.round((q.income || 0) * 60 * G.HANDEL.tribute)), a ? '' : btn('want:' + q.id + ':gold:1', 'Zahlen lassen', !man && p[0] < H.free, 'Ab ' + H.free + ' Druck'), a ? why(a) : '');
  }
  // the box «Zu Hause» on the page «Krieg»: weariness, war economy, repairs
  D.home = function (g, h) {
    css();
    const T = Math.round(h.tireN || 0), K = G.HANDEL.kw, move = Math.round((h.income || 0) * K.move); let n = 0, c = 0;
    for (const u of h.units) if (u.repWait) { n++; c += u.repC || 0; }
    return '<div class="wbox"><div class="whd">' + G.ui.svg('city', 16) + 'Zu Hause <small>kriegsmüde ' + T + ' %' + (T > 4 ? ' · Städte −' + Math.round(G.HANDEL.tired * T) + ' %' : '') + '</small></div>' +
      '<div class="wbar"><i style="width:' + T + '%;background:' + (T > 50 ? '#e2553d' : 'var(--accent)') + '"></i></div>' +
      '<div class="wbtns">' + btn('kw:' + (h.kw ? 0 : 1), (h.kw ? 'Friedenswirtschaft' : 'Kriegswirtschaft') + ' <small>' + fmt(move) + '</small>', h.gold < move) + btn('auto:' + (h.autoRep !== 0 ? 0 : 1), 'Städte von selbst reparieren: ' + (h.autoRep !== 0 ? 'an' : 'aus')) + '</div>' +
      '<div class="hgCh"><span>Waffen <b>−' + Math.round(100 - 100 * K.arms) + ' %</b></span><span>Angriffe <b>−' + Math.round(100 - 100 * K.war) + ' %</b></span><span>Einnahmen <b>−' + Math.round(100 * K.less) + ' %</b></span></div>' +
      (n ? '<div class="wbtns">' + btn('fix:-1', G.ui.svg('hammer', 16) + n + (n === 1 ? ' Stadt' : ' Städte') + ' reparieren' + ' <small>' + fmt(c) + '</small>', false, '', 'go') + '</div>' : '') +
      '</div>';
  };
  // the line in the card of a damaged building
  D.fixRow = function (g, h, u) {
    return '<div class="uprow"><button class="upbtn" type="button" data-fix="' + u.tile + '"><span>Reparieren: +' + u.repLv + (u.repLv === 1 ? ' Stufe' : ' Stufen') + (u.type === UT.CITY ? ', mehr Truppen' : '') + '</span><small>' + (g.opts.infiniteGold ? 0 : fmt(u.repC)) + ' Gold</small></button></div>';
  };
  D.act = function (a, order) {
    switch (a[1]) {
      case 'who': who = +a[2]; return true;
      case 'info': info = !info; return true;
      case 'tab': tab = a[2]; return true;
      case 'do': G.ui.infoAct(who, a.slice(2).join(':')); return false;
      case 'fly': { const q = G.ui.game.players[+a[2]]; if (q) { G.ui.infoAct(q.id, 'show'); } return false; }
      case 'morec': whoC = !whoC; return true;
      case 'sellm': sell = a[2] === '1'; return true;
      case 'good': good = a[2]; return true;
      case 'ask': order({ k: 'deal', p: +a[2], g: a[3], sell: +a[4], more: +a[5], say: 'Anfrage geschickt' }); return true;
      case 'spur': G.ui.closeModal(); if (!G.Spur.show) G.ui.spur(); return true;
      case 'spots': { const g = G.ui.game, l = g.chipSpots(); D.spotsT = performance.now() + 60000; G.ui.closeModal(); if (l.length) { const c = g.human.units.find(function (u) { return u.type === UT.CITY; }) || g.human.units[0] || l[0]; let b = null, bs = -1; for (const o of l) { const s = g.owner[o.t] === g.human.id ? 2 : 1 / (1 + Math.hypot(o.x - c.x, o.y - c.y)); if (s > bs) { bs = s; b = o; } } if (b && bs > 0) G.ui.view.flyTo(b.x, b.y, Math.max(1.4, Math.min(3, G.ui.view.cam.z))); } return true; }
      case 'chipT': order({ k: 'research', id: a[2], say: 'Wird erforscht' }); break;
      case 'send': order({ k: 'send', p: +a[2], g: a[3], r: +a[4], say: G.goodName(a[3]) + ' geschickt' }); break;
      case 'want': order({ k: 'want', p: +a[2], g: a[3], free: +a[4] }); break;
      case 'bitt': G.Bitte.send(G.ui.game.players[+a[2]], a[3], +a[4]); break;
      case 'top': order({ k: 'top', s: +a[2] }); break;
      case 'at': G.ui.closeModal(); G.ui.view.flyTo(+a[2], +a[3], Math.max(G.ui.view.cam.z, 3)); return true;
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
  // the best places for chips, for a minute after the button on the page «Chips»: a ring between steel and gold
  D.above = function (ctx, g, z, ox, oy, v) {
    if (!g.eco || !(D.spotsT > performance.now())) return; const R = Math.max(18, G.STUFEN.near * 0.8 * g.S * z);
    for (const o of g.chipSpots()) {
      const x = (o.x + 0.5) * z + ox, y = (o.y + 0.5) * z + oy; if (x < -R || y < -R || x > v.cw + R || y > v.ch + R) continue; const mine = g.owner[o.t] === g.human.id;
      if (G.Linien && G.Linien.on()) { G.Linien.ring(ctx, x, y, R, mine ? 'plain' : '160,146,206', { fill: 0.12 }); G.Welt.cargo(ctx, 'elek', x, y); continue; }
      ctx.save(); ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.fillStyle = 'rgba(122,92,214,.2)'; ctx.fill(); ctx.setLineDash([8, 6]); ctx.lineWidth = 2.5; ctx.strokeStyle = mine ? '#fff' : '#a08bf0'; ctx.stroke(); ctx.restore(); G.Welt.cargo(ctx, 'elek', x, y);
    }
  };
})(globalThis.G = globalThis.G || {});
