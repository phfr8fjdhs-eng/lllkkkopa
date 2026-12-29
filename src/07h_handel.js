// «Rework», plan 8 step 4 on the screen (src/04h_handel.js, doku/welt.md, «Handel, Druck und Preis des Krieges»): the page
// «Handel» (partner first, then what: trade, send, press), the box «Zu Hause» on the page «Krieg», the chain before a
// blockaded port and the hole in a bombed track. Reads the game, never changes it.
(function (G) {
  'use strict';
  const D = G.Handel = {}, UT = G.UT, PT = G.PT, STOCK = ['oel', 'stahl', 'elek'], TAU = Math.PI * 2;
  const $ = function (id) { return document.getElementById(id); }, esc = function (s) { return G.ui.esc(s); }, fmt = function (v) { return G.fmt(Math.round(v)); };
  let who = 0, tab = 'deal', all = false;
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
      '#weCard .hdL{display:grid;grid-template-columns:1fr auto;gap:2px 12px;font-size:13.5px;margin:4px 0 8px}#weCard .hdL b{font:700 14px var(--display);text-align:right}@media(max-width:560px){#weCard .hdG{grid-template-columns:auto 1fr}#weCard .hdG .wbtns{grid-column:1/-1;justify-content:flex-start}}';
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
  D.pick = function (id) { who = id; tab = 'deal'; };
  D.page = function (g, h) {
    css();
    let s = '';
    if (h.dealAsk) for (const e of h.dealAsk) {
      const q = g.players[e.p]; if (!q || !q.alive) continue;
      s += '<div class="wbox"><div class="whd">' + pic(e.good, 18) + esc(q.name) + (e.want ? ' verlangt ' + G.goodName(e.good) + (e.free ? ', umsonst' : ' von dir') : e.sell ? ' will dir ' + G.goodName(e.good) + ' verkaufen' : ' will dein ' + G.goodName(e.good) + ' kaufen') + '</div>' + (e.want ? '<small class="notes">Sagst du ja, ist der Krieg vorbei.</small>' : '') +
        '<div class="wbtns">' + btn('yes:' + e.id, 'Annehmen') + btn('no:' + e.id, 'Ablehnen') + '</div></div>';
    }
    const mine = g.deals.filter(function (d) { return d.a === h.id || d.b === h.id; });
    if (h.shutK > 0) s += '<div class="kwTip">Blockade: ' + Math.round(100 * h.shutK) + ' % deiner Häfen sind zu. ' + (h.shutK >= 1 ? 'Nur Nachbarn liefern noch, und der Weltmarkt ist ' + Math.round(100 * G.HANDEL.dear) + ' % teurer.' : 'Diese Häfen verdienen nichts.') + ' Schick Kriegsschiffe hin.</div>';
    if (h.sanK > 0.02) s += '<div class="kwTip">Sanktionen: ' + Math.round(100 * h.sanK) + ' % der Weltwirtschaft handeln nicht mit dir. Du kaufst ' + Math.round(100 * G.HANDEL.sank.buy * h.sanK) + ' % teurer ein. Frieden, Geschenke und Verbündete helfen.</div>';
    if (mine.length) s += '<h3>Deine Verträge (' + mine.length + ' von 6)</h3>';
    for (const d of mine) {
      const sell = d.a === h.id, q = g.players[sell ? d.b : d.a];
      s += '<div class="wr"><span>' + pic(d.good, 16) + G.goodName(d.good) + (sell ? ' an ' : ' von ') + esc(q.name) + (d.free ? ' (umsonst)' : '') + '</span>' + btn('end:' + d.id, 'Beenden') + '<small>' + (d.way === '' ? '<span class="neg">Steht still: ' + esc(g.noWay(h, q)) + '</span>' : (G.WAYS[d.way] ? 'Mit ' + G.WAYS[d.way][1] + ': ' : '') + fmt(d.rate) + ' pro Minute, bisher ' + fmt(d.sum) + (d.free ? ', noch ' + Math.ceil((d.until - g.ticks) / 600) + ' min' : '')) + '</small></div>';
    }
    const near = g.neighbors(h).ids, c = chosen(g, h, near), q = c[0], l = c[1]; if (!q) return s + '<p class="notes">Kein anderes Land mehr da.</p>';
    ways(g, h, l);
    const rank = function (o) { return (o === q ? 1e6 : 0) + (h.allies.has(o.id) ? 4000 : 0) + (g.atWar(h, o) ? 3000 : 0) + (mine.some(function (d) { return d.a === o.id || d.b === o.id; }) ? 2000 : 0) + (way.get(o.id) ? 1500 : 0) + (near.has(o.id) ? 1000 : 0) + 900 * o.tiles / g.map.landTiles; };
    const r = new Map(l.map(function (o) { return [o, rank(o)]; })); l.sort(function (a, b) { return r.get(b) - r.get(a) || a.id - b.id; });
    const show = all ? 60 : 9;
    s += '<h3>1. Mit wem?</h3><p class="notes">Ein Vertrag braucht eine Verbindung: ' + G.ui.svg('port', 14) + ' Häfen in Reichweite, ' + G.ui.svg('factory', 14) + ' Fabriken nahe der gemeinsamen Grenze oder ' + G.ui.svg('airfield', 14) + ' einen Flugplatz, von dem ein Flugzeug das Land erreicht (halbe Menge). ' + linked(l) + '</p><div class="hdWho">' + l.slice(0, show).map(function (o) { const t = state(g, h, o); return '<button type="button" class="hdP" data-act="we:who:' + o.id + '" aria-pressed="' + (o === q) + '"><i style="background:' + o.css + '"></i><b>' + (o.flag ? G.flagOf(o.flag) + ' ' : '') + esc(o.name) + (way.get(o.id) ? '<span class="hdW" title="Verbindung: ' + G.WAYS[way.get(o.id)][1] + '">' + G.ui.svg(G.WAYS[way.get(o.id)][0], 14) + '</span>' : '') + '</b><small class="' + t[1] + '">' + t[0] + (near.has(o.id) && !t[1] ? ', Nachbar' : '') + '</small></button>'; }).join('') + '</div>' +
      (l.length > 9 ? '<div class="wbtns">' + btn('more', all ? 'Weniger zeigen' : 'Alle ' + l.length + ' Länder zeigen') + '</div>' : '');
    s += '<h3>2. Was willst du von ' + esc(q.name) + '?</h3><div class="hdTabs">' + [['deal', 'Handeln'], ['send', 'Schicken'], ['press', 'Druck machen']].map(function (t) { return '<button type="button" data-act="we:tab:' + t[0] + '" aria-pressed="' + (tab === t[0]) + '">' + t[1] + '</button>'; }).join('') + '</div>';
    return s + (tab === 'deal' ? deal : tab === 'send' ? send : press)(g, h, q);
  };
  const line = function (k, name, small, buttons) { return '<div class="hdG">' + pic(k, 22) + '<span><b>' + name + '</b><small>' + small + '</small></span><span class="wbtns">' + buttons + '</span></div>'; };
  function deal(g, h, q) {
    const w = way.get(q.id); let s = w ? '<p class="notes">Verbindung: ' + G.ui.svg(G.WAYS[w][0], 15) + ' ' + G.WAYS[w][1] + '</p>' : '<div class="kwTip">' + esc(g.noWay(h, q)) + '.</div>'; const f = q.fl || {}, m = h.fl || {};
    for (const k of STOCK) {
      const over = Math.round((f[k] || 0) - (f['u' + k] || 0)), own = Math.round((m[k] || 0) - (m['u' + k] || 0)), a = g.dealWhy(h, q, k, false), b = g.dealWhy(h, q, k, true);
      const why = a && b ? a : '';
      s += line(k, G.GOOD[k].name + ' <small style="display:inline">Preis ' + Math.round(100 * g.mkP[k]) + ' %</small>', 'Er hat ' + (over >= 0 ? fmt(over) + ' übrig' : fmt(-over) + ' zu wenig') + ', du ' + (own >= 0 ? fmt(own) + ' übrig' : fmt(-own) + ' zu wenig') + (why ? '<br>' + esc(why) : ''),
        btn('get:' + q.id + ':' + k, 'Kaufen', !!a, a, own < 0 && !a ? 'go' : '') + btn('sell:' + q.id + ':' + k, 'Verkaufen', !!b, b, own > 0 && over < 0 && !b ? 'go' : ''));
    }
    return s + '<p class="notes">Ein Vertrag läuft, bis ihn jemand beendet. Er ist günstiger als der Weltmarkt. Einmal sofort kaufen: Seite «Güter». Zahlen: pro Minute.</p>';
  }
  function send(g, h, q) {
    const no = g.sendWhy(h, q), st = h.st || {}; let s = no ? '<div class="kwTip">' + esc(no) + (g.atWar(h, q) ? ': zuerst Frieden.' : '') + '</div>' : '';
    const part = function (k, have) { return [10, 25, 50].map(function (n) { return btn('send:' + q.id + ':' + k + ':' + n / 100, n + ' % <small>' + fmt(have * n / 100) + '</small>', !!no || have < 10); }).join(''); };
    s += line('gold', 'Gold', 'Du hast ' + fmt(h.gold), part('gold', h.gold));
    for (const k of STOCK) s += line(k, G.GOOD[k].name, 'In deinem Lager ' + fmt(st[k] || 0) + ', bei ihm ' + fmt(q.st ? q.st[k] : 0), part(k, st[k] || 0));
    const n = Math.floor(h.tank || 0), c = Math.floor(h.cas || 0);
    s += line('panzer', 'Panzer', 'Du hast ' + n, [1, 5].map(function (i) { return btn('send:' + q.id + ':tank:' + i, i + '', !!no || n < i); }).join(''));
    if (c) s += line('panzer', 'A-10', 'Du hast ' + c, [1, 5].map(function (i) { return btn('send:' + q.id + ':cas:' + i, i + '', !!no || c < i); }).join(''));
    return s + '<p class="notes">Geschenke machen Freunde: wer dich mag, handelt mit dir und sagt eher ja zu einer Allianz. Seine Feinde merken es sich. Jäger und Bomber verschickst du im Fenster «Armee» mit «Verlegen».</p>';
  }
  function press(g, h, q) {
    if (g.friendly(h, q)) return '<p class="notes">' + esc(q.name) + ' ist dein Verbündeter.</p>';
    const H = G.HANDEL.press, p = g.pressOf(h, q), f = q.fl || {}, man = q.type === PT.HUMAN;
    let s = '<div class="hdBar"><i style="width:' + p[0] + '%"></i><span class="' + (p[0] >= H.trade ? 'ok' : '') + '" style="left:' + H.trade + '%">verkauft wieder</span><span class="' + (p[0] >= H.free ? 'ok' : '') + '" style="left:' + H.free + '%">liefert umsonst</span></div>' +
      '<div class="hdL">' + p[1].map(function (e) { return '<span>' + e[0] + '</span><b>' + (e[1] ? '+' + e[1] : '0') + '</b>'; }).join('') + '</div>';
    const out = g.players.length && h.embargo.has(q.id);
    s += '<div class="wbtns">' + btn('block:' + q.id, G.ui.svg('warship', 16) + 'Häfen blockieren', false, 'Schickt deine nächsten freien Kriegsschiffe vor seine Häfen') + btn('hunt:' + q.id, G.ui.svg('sub', 16) + 'Seewege sperren', !g.atWar(h, q), g.atWar(h, q) ? 'Zerstörer und U-Boote kapern die Frachter auf seinen Handelswegen. Die Ladung gehört dir.' : 'Geht nur im Krieg') + btn('emb:' + q.id + ':' + (out ? 0 : 1), out ? 'Handel wieder erlauben' : 'Handel stoppen') + '</div>';
    { const no = g.sanctionWhy(h, q); let n = 0, k = 0, all = 0; for (const o of g.players) if (o && o.alive && o.type !== PT.BOT && o !== q) { all += o.income || 0; if (g.sanctionJoin(o, h, q) || o === h) { n += o === h ? 0 : 1; k += o.income || 0; } }
      s += line('gold', 'Sanktionen der Welt', (q.sanK > 0.02 ? 'Schon ' + Math.round(100 * q.sanK) + ' % der Weltwirtschaft handeln nicht mit ihm. ' : '') + 'Mitmachen würden jetzt ' + n + (n === 1 ? ' Land' : ' Länder') + ', zusammen mit dir ' + Math.round(100 * k / Math.max(1, all)) + ' % der Weltwirtschaft. Er verliert Handelspartner, kauft teurer und verkauft billiger.', btn('sank:' + q.id, 'Ausrufen', !!no, no, n && !no ? 'go' : '')); }
    for (const k of STOCK) {
      const a = g.wantWhy(h, q, k, false), made = f[k] || 0;
      s += line(k, G.GOOD[k].name, a && a !== 'Läuft schon' ? esc(a) : 'Er macht ' + fmt(made) + ' pro Minute' + (a ? ' · läuft schon' : ''),
        a ? '' : btn('want:' + q.id + ':' + k + ':0', 'Soll verkaufen', !man && p[0] < H.trade, 'Braucht ' + H.trade + ' Druck') + btn('want:' + q.id + ':' + k + ':1', 'Umsonst', !man && p[0] < H.free, 'Braucht ' + H.free + ' Druck'));
    }
    const a = g.wantWhy(h, q, 'gold', true);
    s += line('gold', 'Gold', a ? esc(a) : Math.round(100 * G.HANDEL.tribute) + ' % seiner Einnahmen, etwa ' + fmt((q.income || 0) * 60 * G.HANDEL.tribute) + ' pro Minute', a ? '' : btn('want:' + q.id + ':gold:1', 'Soll zahlen', !man && p[0] < H.free, 'Braucht ' + H.free + ' Druck'));
    return s + '<p class="notes">Gibt er nach, ist der Krieg vorbei und er liefert zehn Minuten lang. Bomben wirken schnell, werden aber vergessen.</p>';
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
      case 'sell': case 'get': order({ k: 'deal', p: +a[2], g: a[3], sell: a[1] === 'sell' ? 1 : 0 }); break;
      case 'send': order({ k: 'send', p: +a[2], g: a[3], r: +a[4], say: G.goodName(a[3]) + ' geschickt' }); break;
      case 'want': order({ k: 'want', p: +a[2], g: a[3], free: +a[4] }); break;
      case 'block': order({ k: 'block', p: +a[2] }); break;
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
  // a blockaded port: a red ring with an anchor crossed out, for both sides
  D.above = function (ctx, g, z, ox, oy, v) {
    if (!g.eco || z < 0.6) return; const h = g.human;
    for (const p of g.players) {
      if (!p || !(p.shutK > 0)) continue;
      for (const u of p.units) {
        if (u.type !== UT.PORT || !g.isShut(u) || (p !== h && u.shutBy !== h.id && !h.allies.has(p.id))) continue;
        const x = (u.x + 0.5) * z + ox, y = (u.y + 0.5) * z + oy - Math.max(16, z * 4.5); if (x < -30 || y < -30 || x > v.cw + 30 || y > v.ch + 30) continue;
        const r = z < 2 ? 8 : 12; ctx.save(); ctx.translate(x, y); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fillStyle = '#f6f1e4'; ctx.fill(); ctx.lineWidth = r * 0.26; ctx.strokeStyle = '#c4302b'; ctx.stroke();
        ctx.lineWidth = r * 0.17; ctx.strokeStyle = '#1d2b3c'; ctx.beginPath(); ctx.moveTo(0, -r * 0.32); ctx.lineTo(0, r * 0.52); ctx.moveTo(-r * 0.28, -r * 0.12); ctx.lineTo(r * 0.28, -r * 0.12); ctx.moveTo(-r * 0.48, r * 0.12); ctx.quadraticCurveTo(-r * 0.4, r * 0.52, 0, r * 0.52); ctx.quadraticCurveTo(r * 0.4, r * 0.52, r * 0.48, r * 0.12); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, -r * 0.46, r * 0.13, 0, TAU); ctx.stroke();
        ctx.lineWidth = r * 0.22; ctx.strokeStyle = '#c4302b'; ctx.beginPath(); ctx.moveTo(-r * 0.66, -r * 0.66); ctx.lineTo(r * 0.66, r * 0.66); ctx.stroke(); ctx.restore();
      }
    }
  };
})(globalThis.G = globalThis.G || {});
