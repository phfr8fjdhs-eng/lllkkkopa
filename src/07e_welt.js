// «Rework»: economy and war on the screen (doku/welt.md; the rules are in src/04d_welt.js). The bar with the goods at
// the top, the window «Wirtschaft» with its five pages (money, goods, trade, army, equipment), the areas on the map.
// Reads the game (the mirror of the worker) and never changes it; orders go through G.ui.order.
(function (G) {
  'use strict';
  const $ = function (id) { return document.getElementById(id); }, UT = G.UT, PT = G.PT;
  const fmt = function (v) { return G.fmt(v); }, STOCK = ['oel', 'stahl', 'elek'];
  const FONT = '"Barlow Condensed", "Arial Narrow", "Roboto Condensed", sans-serif';
  const PAGES = [['fin', 'Finanzen', 'gold'], ['gut', 'Güter', 'factory'], ['handel', 'Handel', 'port'], ['armee', 'Armee', 'sword']];
  let page = 'fin', sign = 'oel';
  const mio = function (v) { return (v < 0 ? '−' : '+') + fmt(Math.abs(Math.round(v))); };
  const esc = function (s) { return G.ui.esc(s); };
  const order = function (c) { G.ui.order(c); };

  // ---------- the sign of a good (from src/03c_res.js) ----------
  // electronics has no sign there: a chip with its legs
  const CHIP = [['#4d3aa0', 'M8 2h2v4H8zM11 2h2v4h-2zM14 2h2v4h-2zM8 18h2v4H8zM11 18h2v4h-2zM14 18h2v4h-2zM2 8h4v2H2zM2 11h4v2H2zM2 14h4v2H2zM18 8h4v2h-4zM18 11h4v2h-4zM18 14h4v2h-4z'], ['#7a5cd6', 'M5 5h14v14H5z'], ['#e9e2ff', 'M9 9h6v6H9z']];
  const PICS = {   // the products of the factories
    auto: [['#8f3529', 'M2 13l2-1 3-5h9l3 5 3 1v4H2z'], ['#cfe6f2', 'M7.5 8.3h3.5V12H5.4zM12.2 8.3h3L17.5 12h-5.3z'], ['#1d232b', 'M6.5 14.8a2.4 2.4 0 1 0 .01 0zM17.5 14.8a2.4 2.4 0 1 0 .01 0z']],
    geraet: [['#1f2c3d', 'M7 2h10a1.5 1.5 0 0 1 1.500 1.500v17A1.500 1.500 0 0 1 17 22H7a1.500 1.500 0 0 1-1.500-1.500v-17A1.500 1.500 0 0 1 7 2z'], ['#6fb6f0', 'M7.300 4.500h9.400v13H7.300z'], ['#fff', 'M11 19h2v1.300h-2z']],
    plast: [['#2f8058', 'M9.500 2h5v3l2 3v12a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2V8l2-3z'], ['#d9f2e5', 'M8.500 11h7v6h-7z']],
    panzer: [['#4d5432', 'M2 14h20l-2 5H4z'], ['#6b7443', 'M6 9h9v2h7v1.600h-7V14H6z']],
    ware: [['#8a6231', 'M3 7h18v14H3z'], ['#d3a866', 'M3 7l3-4h12l3 4zM10.500 7h3v5h-3z']]
  };
  const signOf = function (good) { return PICS[good] || G.RES_ICON[G.GOOD[good].icon] || CHIP; };
  const icon = function (good, size) {
    return '<svg viewBox="0 0 24 24" width="' + size + '" height="' + size + '" aria-hidden="true">' + signOf(good).map(function (l) {
      return '<path d="' + l[1] + '" fill="' + l[0] + '" stroke="rgba(10,16,24,.55)" stroke-width="1" stroke-linejoin="round" paint-order="stroke"/>'; }).join('') + '</svg>';
  };
  const paths = new Map();
  const drawIcon = function (ctx, good, x, y, s) {
    let ps = paths.get(good);
    if (!ps) { ps = signOf(good).map(function (l) { return [l[0], new Path2D(l[1])]; }); paths.set(good, ps); }
    ctx.save(); ctx.translate(x - s / 2, y - s / 2); ctx.scale(s / 24, s / 24);
    for (const l of ps) { ctx.fillStyle = l[0]; ctx.fill(l[1]); }
    ctx.restore();
  };
  const css = function () {
    if ($('weCss')) return;
    const e = document.createElement('style'); e.id = 'weCss';
    e.textContent = '#weBar{position:absolute;left:50%;top:54px;transform:translateX(-50%);z-index:4;display:flex;gap:1px;padding:3px;max-width:calc(100% - 16px)}' +
      '@media(min-width:641px){body:has(#nwBar:not([hidden])) #weBar{left:auto;right:8px;transform:none;flex-wrap:wrap;justify-content:flex-end;max-width:calc(100% - 460px)}}' +   // (beside the text of a scene)
      '#weBar[hidden]{display:none}#weBar button{display:flex;align-items:center;gap:5px;height:32px;padding:0 8px 0 5px;border:0;border-radius:8px;background:none;color:var(--ink);font:700 14px var(--display);cursor:pointer}' +
      '#weBar button:hover{background:rgba(255,255,255,.08)}#weBar svg{flex:none}#weBar .gi{display:flex;padding:2px;border-radius:50%;background:#f6f1e4}#weBar small{color:var(--muted);font:600 11.5px var(--display)}#weBar .low b{color:var(--bad)}' +
      '#weBar .ask{background:rgba(244,183,64,.25)}' +
      '#modalCard:has(>#weCard){width:min(700px,calc(100vw - 24px));max-width:none}#weCard{position:relative}#weCard .wtabs{display:flex;gap:4px;margin:0 34px 12px 0;flex-wrap:wrap}#weCard .wtabs button{display:flex;align-items:center;gap:6px;height:38px;padding:0 12px;border:1px solid var(--line);border-radius:9px;background:none;color:var(--ink);font:600 14px var(--display);cursor:pointer}' +
      '#weCard .wtabs button[aria-pressed=true]{background:var(--accent);color:#1b1405;border-color:transparent}#weCard .wtabs svg{fill:currentColor}' +
      '#weCard .big{font:700 30px var(--display);color:var(--accent);margin:4px 0 8px}#weCard .big small{font-size:14px;color:var(--muted)}' +
      '#weCard h3{margin:14px 0 4px;font:600 13px var(--display);letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}' +
      '#weCard .wr{display:grid;grid-template-columns:1fr auto;gap:0 10px;align-items:center;padding:7px 0;border-bottom:1px solid var(--line)}#weCard .wr>span{display:flex;align-items:center;gap:8px}#weCard .wr b{font:700 16px var(--display)}' +
      '#weCard .wr small{grid-column:1/-1;color:var(--muted);font-size:12.5px}#weCard .pos{color:#63d391}#weCard .neg{color:#ff8a80}#weCard .wbtns{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}' +
      '#weCard .wb{display:inline-flex;align-items:center;gap:6px;min-height:36px;padding:4px 11px;border:1px solid var(--line);border-radius:9px;background:rgba(255,255,255,.05);color:var(--ink);font:600 13.5px var(--display);cursor:pointer}#weCard .wb:hover:not(:disabled){background:rgba(255,255,255,.12)}#weCard .wb:disabled{opacity:.45;cursor:default}' +
      '#weCard .wb small{color:var(--muted);font-size:12px}#weCard .wbox{padding:9px 11px;margin:8px 0;border:1px solid var(--line);border-radius:10px}#weCard .whd{display:flex;align-items:center;gap:8px;font:700 16px var(--display)}#weCard .whd small{color:var(--muted);font:600 13px var(--display)}' +
      '#weCard .wbar{height:7px;border-radius:4px;background:rgba(255,255,255,.12);overflow:hidden;margin:6px 0}#weCard .wbar i{display:block;height:100%;background:var(--accent)}#weCard .gi{display:inline-flex;padding:2px;border-radius:50%;background:#f6f1e4}' +
      '#weCard .up{padding:7px 0;border-top:1px solid var(--line);display:grid;grid-template-columns:1fr auto;gap:2px 10px;align-items:center}#weCard .up small{color:var(--muted)}#weCard .tx{position:absolute;right:0;top:0;width:32px;height:38px;border:0;background:none;color:var(--muted);cursor:pointer}' +
      '#peek .pkWill{display:flex;align-items:center;gap:8px;margin-top:4px;font-size:12px}#peek .pkWill i{flex:1;height:6px;border-radius:3px;background:rgba(255,255,255,.15);overflow:hidden}#peek .pkWill i b{display:block;height:100%;background:#ff7a5c}' +
      '#weCard .mpic{flex:none;image-rendering:pixelated;margin:-4px 0;border-radius:50%;background:radial-gradient(circle,rgba(150,186,214,.62) 30%,rgba(150,186,214,0) 70%)}#weCard .up:has(.mpic){grid-template-columns:56px minmax(150px,1fr) auto}#weCard .up:has(.mpic) .wbtns{justify-content:flex-end}#weCard .up .mpic{justify-self:center}' +
      '#weCard.wein{min-width:0}#weCard .wb[aria-pressed=true]{border-color:var(--accent);background:rgba(244,183,64,.16)}' +
      '#weCard .wpick{display:grid;grid-template-columns:repeat(auto-fill,minmax(158px,1fr));gap:7px}#weCard .wp{position:relative;display:grid;grid-template-columns:auto 1fr;gap:1px 8px;align-items:center;text-align:left;padding:8px 9px;border:1px solid var(--line);border-radius:10px;background:rgba(255,255,255,.05);color:var(--ink);cursor:pointer;font:600 13px var(--display)}' +
      '#weCard .wp .gi{grid-row:1/3}#weCard .wp b{font-size:15px}#weCard .wp em{font-style:normal;color:#63d391}#weCard .wp small{grid-column:1/-1;color:var(--muted);font-size:11.5px;line-height:1.25}#weCard .wp:hover:not(:disabled){background:rgba(255,255,255,.1)}#weCard .wp:disabled{opacity:.5}#weCard .wp[aria-pressed=true]{border-color:var(--accent);box-shadow:inset 0 0 0 1px var(--accent)}' +
      '#weCard .wp u{position:absolute;right:6px;top:-7px;padding:1px 6px;border-radius:6px;background:#35c46a;color:#06230f;font-size:10.5px;text-decoration:none}' +
      '#weCard.lb{margin-top:8px}.lbGroups{display:flex;gap:5px;flex-wrap:wrap}.lbGroups button{height:38px;padding:0 13px;border:1px solid var(--line);border-radius:9px;background:none;color:var(--ink);font:700 15px var(--display);cursor:pointer}.lbGroups button small{color:var(--muted)}.lbGroups button[aria-pressed=true]{background:var(--accent);color:#1b1405}.lbGroups button[aria-pressed=true] small{color:#5b430c}' +
      '.lbLine{margin-top:9px;padding:10px 12px;border:1px solid var(--line);border-radius:12px;background:rgba(255,255,255,.03);display:grid;grid-template-columns:150px 1fr auto;gap:6px 12px;align-items:center}.lbHead{display:flex;align-items:center;gap:8px;font:700 16px var(--display)}.lbHead svg{flex:none;fill:currentColor}.lbHead small{color:var(--muted);font-size:11px}' +
      '.lbSteps{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:5px;}.lbStep{position:relative;overflow:hidden;display:flex;align-items:center;gap:6px;min-height:34px;padding:3px 7px;border-radius:8px;border:1px solid var(--line);color:var(--muted);font:600 12.5px/1.1 var(--display)}.lbStep i{flex:none;width:18px;height:18px;border-radius:50%;background:rgba(255,255,255,.1);font:700 11px/18px var(--display);text-align:center}.lbStep b{font-weight:600}' +
      '.lbStep.ok{background:rgba(53,196,106,.18);border-color:rgba(53,196,106,.5);color:var(--ink)}.lbStep.ok i{background:#35c46a;color:#06230f}.lbStep.can{border-color:var(--accent);color:var(--ink)}.lbStep.run{border-color:#58b4ff;color:var(--ink)}.lbStep u{position:absolute;left:0;bottom:0;height:4px;background:#58b4ff}' +
      '.lbHead{grid-row:1/3}.lbGo{grid-column:3;grid-row:1/3;min-width:150px;display:grid}.lbGo .wb{justify-content:center}.lbWhat{font-size:13.5px;color:var(--muted)}.lbWhat b{color:var(--ink)}.lbWait{color:var(--muted);text-align:center}#weCard .wb.go{background:var(--accent);color:#1b1405;border-color:transparent}#weCard .wb.go small{color:#5b430c}#weCard .wb.go:disabled{opacity:.45}#weCard .wb.run{border-color:#58b4ff}' +
      '@media(max-width:640px){.lbLine{grid-template-columns:1fr}.lbStep{justify-content:center}.lbSteps b{display:none}.lbHead,.lbGo{grid-row:auto;grid-column:auto}.lbGroups button{padding:0 9px;font-size:13.5px}}' +
      '@media(max-width:640px){#weBar button{padding:0 4px 0 3px;font-size:12.5px}#weBar small,#weBar .wx{display:none}}';
    document.head.appendChild(e);
  };

  // ---------- the bar ----------
  const planes = function (h) { let n = 0; for (const u of h.units) if (u.air) { n += u.airOut | 0; for (const k of G.AIR_KINDS) n += u.air[k]; } return n; };
  function hud(g) {
    css();
    let el = $('weBar');
    if (!el) {
      el = document.createElement('div'); el.id = 'weBar'; el.className = 'panel'; $('mkBar').parentNode.insertBefore(el, $('mkBar'));
      el.addEventListener('click', function (e) { const b = e.target.closest('button'); if (b) open(b.dataset.we); });
    }
    const h = g.human;
    el.hidden = !g.eco || !h || !h.alive || g.phase !== 'play';
    if (el.hidden) return;
    const st = h.st || {}, fl = h.fl || {}, ask = h.dealAsk && h.dealAsk.length;
    let s = '<button type="button" data-we="fin" title="Wirtschaft: Einnahmen und Ausgaben">' + G.ui.svg('gold', 17) + '<b>' + fmt((h.income || 0) * 60) + '</b><small>pro min</small></button>';
    for (const k of STOCK) {
      const use = fl['u' + k] || 0, make = fl[k] || 0, low = k === 'oel' && g.dry(h);
      s += '<button type="button" data-we="gut" class="' + (low ? 'low' : '') + '" title="' + G.GOOD[k].name + ': ' + G.GOOD[k].what + '"><span class="gi">' + icon(k, 16) + '</span><b>' + fmt(st[k] || 0) + '</b><small>' + (make >= use ? '+' : '−') + fmt(Math.abs(make - use)) + '</small></button>';
    }
    s += '<button type="button" data-we="armee" title="Panzer und Flugzeuge">' + G.ui.svg('sword', 17) + '<b>' + Math.round(h.tank || 0) + '</b><small>Panzer</small><b>' + planes(h) + '</b><small>Flugz.</small></button>';
    s += '<button type="button" data-we="handel" class="' + (ask ? 'ask' : '') + '" title="Verträge">' + G.ui.svg('port', 17) + '<b>' + (ask ? '!' : g.deals.filter(function (d) { return d.a === h.id || d.b === h.id; }).length) + '</b><small>Verträge</small></button>';
    if (el.dataset.html !== s) { el.innerHTML = s; el.dataset.html = s; }
  }

  // ---------- the pages ----------
  const row = function (ic, name, v, hint) { return '<div class="wr"><span>' + ic + name + '</span><b class="' + (v < 0 ? 'neg' : 'pos') + '">' + mio(v) + '</b>' + (hint ? '<small>' + hint + '</small>' : '') + '</div>'; };
  const sv = function (n) { return G.ui.svg(n, 16); };
  const btn = function (act, text, off, tip) { return '<button type="button" class="wb" data-act="we:' + act + '"' + (off ? ' disabled' : '') + (tip ? ' title="' + esc(tip) + '"' : '') + '>' + text + '</button>'; };
  const count = function (h, t, cls) { let n = 0, l = 0; for (const u of h.units) if (u.type === t && (cls === undefined || (u.cls || 0) === cls)) { n++; l += u.level; } return [n, l]; };
  function fin(g, h) {
    const f = h.finM || {}, W = G.WELT, v = function (k) { return Math.round(f[k] || 0); }, air = count(h, UT.SILO, 1);
    let sites = 0, idle = 0; for (const u of h.units) { if (u.type === UT.FACTORY && u.site >= 0) sites++; if (u.still > g.ticks) idle++; }
    const inc = [['base', 'gold', 'Grundeinkommen', 'für alle gleich'],
      ['city', 'city', 'Städte (' + h.cityLv + ' Stufen)', 'Steuern: sicher, jede Stufe etwa ' + mio(W.city * g.ecoMul(h)) + ' pro Minute'],
      ['fab', 'factory', 'Fabriken (' + h.cnt[UT.FACTORY] + ' Stufen)', 'Züge zu Städten und Häfen. Ohne Schienen nur die Hälfte'],
      ['site', 'factory', 'Güter aus Gebieten (' + sites + ' Fabriken)', 'Nahrung und Luxusgüter bringen Geld, Öl, Stahl und Elektronik gehen ins Lager'],
      ['prod', 'factory', 'Produkte', 'Autos, Geräte und Kunststoff aus deinen Fabriken'],
      ['sea', 'port', 'Seehandel (' + h.cnt[UT.PORT] + ' Hafenstufen)', 'je weiter der Weg, desto mehr; Kriegsschiffe können ihn kapern'],
      ['air', 'airfield', 'Flugplätze (' + air[1] + ' Stufen)', 'Frachtflüge zu fremden Städten und Flugplätzen'],
      ['sale', 'gold', 'Verkauf auf dem Weltmarkt', 'was nicht mehr ins Lager passt'], ['deal', 'port', 'Verträge', 'was deine Partner dir zahlen'], ['loot', 'sword', 'Beute', 'eroberte Reiche, gekaperte Schiffe, verkaufte Flugzeuge']];
    const out = [['war', 'sword', 'Krieg', 'ein Anteil deines Einkommens, je mehr Truppen im Angriff'], ['build', 'hammer', 'Bauen und ausbauen', ''], ['arms', 'cruise', 'Waffen, Schiffe, Flugzeuge, Panzer', ''], ['buy', 'factory', 'Güter gekauft', 'vor allem Öl, das dir fehlt'], ['tech', 'flask', 'Forschung', '']];
    let a = 0, b = 0, s = '', t = '';
    for (const e of inc) { const n = v(e[0]); a += n; if (n > 500 || e[0] === 'base' || e[0] === 'city') s += row(sv(e[1]), e[2], n, e[3]); }
    for (const e of out) { const n = v(e[0]); b += n; if (n < -500) t += row(sv(e[1]), e[2], n, e[3]); }
    return '<p class="big">' + mio((h.income || 0) * 60) + ' <small>Einnahmen pro Minute</small></p>' + (idle ? '<p class="notes">' + idle + (idle === 1 ? ' erobertes Gebäude steht' : ' eroberte Gebäude stehen') + ' noch still.</p>' : '') +
      '<h3>Einnahmen</h3>' + s + '<h3>Ausgaben</h3>' + (t || '<p class="notes">Gerade keine.</p>') + '<p class="notes">Mittel der letzten Minute. Bleibt übrig: <b>' + mio(a + b) + '</b></p>' + tip(g, h);
  }
  // One line that says what would help most now
  function tip(g, h) {
    const T = [];
    if (!h.cnt[UT.CITY]) T.push('Baue zuerst eine Stadt: Fabriken verkaufen dorthin.');
    else if (!h.units.some(function (u) { return u.type === UT.FACTORY && u.site >= 0; })) T.push('Baue eine Fabrik in ein Gebiet (die runden Zeichen auf der Karte): sie bringt dort mehr als das Anderthalbfache.');
    else if (!h.cnt[UT.PORT]) T.push('Ein Hafen am Meer bringt am meisten, je weiter die Partner weg sind.');
    else if (h.gold > 8 * g.ecoLevel(h)) T.push('Du hast viel Gold liegen: baue Fabriken und Häfen aus.');
    return T.length ? '<p class="notes">Tipp: ' + T[0] + '</p>' : '';
  }
  function curve(list) {
    if (!list || list.length < 2) return '';
    let lo = 0.8, hi = 1.2; for (const v of list) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
    return '<svg viewBox="0 0 120 30" width="120" height="30" aria-hidden="true"><path d="M0 ' + (28 - 26 * (1 - lo) / (hi - lo)).toFixed(1) + 'H120" stroke="var(--line)" stroke-dasharray="3 3"/><polyline fill="none" stroke="var(--accent)" stroke-width="2" points="' +
      list.map(function (v, i) { return (i * 120 / (list.length - 1)).toFixed(1) + ',' + (28 - 26 * (v - lo) / (hi - lo)).toFixed(1); }).join(' ') + '"/></svg>';
  }
  function gut(g, h) {
    const st = h.st || {}, fl = h.fl || {}, by = {}; let s = '<p class="notes">Was über den Platz im Lager geht, wird von selbst verkauft; was fehlt, wird von selbst gekauft, aber teurer. Preis 100 % ist normal.</p>';
    for (const u of h.units) if (u.type === UT.FACTORY && u.site >= 0) { const k = g.map.sites[u.site].good; (by[k] || (by[k] = [0, 0]))[0]++; by[k][1] += u.level; }
    const free = {}; for (const x of g.map.sites) if (g.owner[x.t] === h.id && !(g.siteLv[x.id] > 0)) free[x.good] = (free[x.good] | 0) + 1;
    for (const k of G.GOODS) {
      const d = G.GOOD[k], stock = STOCK.indexOf(k) >= 0, cap = stock ? g.storeOfGood(h, k) : 0, n = by[k];
      s += '<div class="wbox"><div class="whd"><span class="gi">' + icon(k, 20) + '</span>' + d.name + ' <small>' + d.what + '</small></div>' +
        (stock ? '<div class="wbar"><i style="width:' + Math.min(100, 100 * (st[k] || 0) / cap).toFixed(0) + '%"></i></div><div class="wr"><span>Lager ' + fmt(st[k] || 0) + ' von ' + fmt(cap) + '</span><b>' + Math.round(100 * g.mkP[k]) + ' %</b></div>' +
          '<div class="wr"><span>Du machst ' + fmt(fl[k] || 0) + ', brauchst ' + fmt(fl['u' + k] || 0) + ' pro Minute</span>' + curve(g.mkH[k]) + '</div>' : '') +
        '<small class="notes">' + (n ? n[0] + (n[0] === 1 ? ' Fabrik' : ' Fabriken') + ' mit ' + n[1] + ' Stufen in Gebieten' : 'Keine Fabrik in einem solchen Gebiet') + (free[k] ? ' · ' + free[k] + (free[k] === 1 ? ' freies Gebiet' : ' freie Gebiete') + ' in deinem Land' : '') + '</small>' +
        (free[k] ? '<div class="wbtns">' + btn('see:' + k, 'Freies Gebiet zeigen') + '</div>' : '') + '</div>';
    }
    return s;
  }
  function handel(g, h) {
    let s = '<p class="notes">Handel läuft von selbst: Züge, Schiffe und Flugzeuge suchen sich ihre Ziele. Mit einem <b>Vertrag</b> verkaufst du Öl, Stahl oder Elektronik direkt an einen Partner (besser als der Weltmarkt) oder kaufst billiger ein. Krieg beendet ihn.</p>';
    if (h.dealAsk) for (const e of h.dealAsk) { const q = g.players[e.p]; if (q && q.alive) s += '<div class="wbox"><div class="whd"><span class="gi">' + icon(e.good, 18) + '</span>' + esc(q.name) + (e.sell ? ' will dir ' + G.GOOD[e.good].name + ' verkaufen' : ' will dein ' + G.GOOD[e.good].name + ' kaufen') + '</div><div class="wbtns">' + btn('yes:' + e.id, 'Annehmen') + btn('no:' + e.id, 'Ablehnen') + '</div></div>'; }
    const mine = g.deals.filter(function (d) { return d.a === h.id || d.b === h.id; });
    s += '<h3>Deine Verträge (' + mine.length + ' von 6)</h3>' + (mine.length ? '' : '<p class="notes">Noch keine.</p>');
    for (const d of mine) { const sell = d.a === h.id, q = g.players[sell ? d.b : d.a]; s += '<div class="wr"><span><span class="gi">' + icon(d.good, 16) + '</span>' + G.GOOD[d.good].name + (sell ? ' an ' : ' von ') + esc(q.name) + '</span>' + btn('end:' + d.id, 'Beenden') + '<small>' + fmt(d.rate) + ' pro Minute, bisher ' + fmt(d.sum) + '</small></div>'; }
    s += '<h3>Neuer Vertrag</h3><div class="wbtns">' + STOCK.map(function (k) { return btn('sign:' + k, '<span class="gi">' + icon(k, 16) + '</span>' + G.GOOD[k].name, sign === k); }).join('') + '</div>';
    for (const sell of [true, false]) {
      const l = []; let why = '';
      for (const q of g.players) if (q && q !== h && q.alive && q.type !== PT.BOT) { const w = g.dealWhy(h, q, sign, sell); if (!w) l.push(q); else if (!sell || w.indexOf(h.name) === 0 || w.indexOf('Höch') === 0) why = why || w; }
      const f = function (q) { const x = q.fl || {}; return sell ? (x['u' + sign] || 0) - (x[sign] || 0) : (x[sign] || 0); };
      l.sort(function (a, b) { return (h.allies.has(b.id) - h.allies.has(a.id)) || f(b) - f(a) || a.id - b.id; });
      s += '<small class="notes">' + G.GOOD[sign].name + (sell ? ' verkaufen an' : ' kaufen von') + '</small><div class="wbtns">' + (l.length ? l.slice(0, 8).map(function (q) { return btn((sell ? 'sell:' : 'get:') + q.id, esc(q.name) + (h.allies.has(q.id) ? ' <small>Verbündeter</small>' : '')); }).join('') : '<small class="notes">' + esc(sell && why ? why : 'Gerade niemand') + '</small>') + '</div>';
    }
    return s + '<p class="notes">Mit Shift + B siehst du deine Handelswege und was darauf fährt.</p>';
  }
  const PLN = {}; PLN[UT.FIGHTER] = ['recon', 'Holt Flugzeuge und Marschflugkörper herunter, hilft der Front']; PLN[UT.BOMBER] = ['bomber', 'Bomben auf Truppen und Gebäude']; PLN[UT.STEALTH] = ['stealth', 'Die Flugabwehr sieht ihn erst spät']; PLN[UT.RECON] = ['recon', 'Deckt ein Gebiet auf'];
  const NAME = {}; NAME[UT.FIGHTER] = 'Jäger'; NAME[UT.BOMBER] = 'Bomber'; NAME[UT.STEALTH] = 'Tarnbomber'; NAME[UT.RECON] = 'Aufklärer';
  function field(g, h, u, open) {
    const a = u.air || {}, n = g.airCount({ air: a[UT.FIGHTER] === undefined ? { 23: 0, 24: 0, 25: 0, 26: 0 } : a, airOut: u.airOut }), cap = g.airSlots(u), rich = g.opts.infiniteGold;
    let s = '<div class="wbox"><div class="whd">' + sv(u.type === UT.WARSHIP ? 'carrier' : 'airfield') + (u.type === UT.WARSHIP ? 'Flugzeugträger' : 'Flugplatz Stufe ' + u.level) + ' <small>' + n + ' von ' + cap + ' Plätzen' + (u.airOut ? ', ' + u.airOut + ' in der Luft' : '') + '</small></div>';
    for (const k of G.AIR_KINDS) {
      const why = g.planeWhy(h, k), c = g.ecoCost(h, k), have = a[k] | 0;
      const ln = G.modelLine(k), old = have && ln ? G.modelName(ln, g.fieldMk(u, k)) : '', neu = ln ? G.modelName(ln, g.bestMk(h, k)) : '';
      s += '<div class="up">' + (why ? '' : shot(ln, ln ? have ? g.fieldMk(u, k) : g.bestMk(h, k) : 0, h, k === UT.FIGHTER ? 44 : 56)) + '<span><b>' + have + ' × ' + (old || NAME[k]) + '</b>' + (old ? ' <small>' + NAME[k] + '</small>' : '') + '<br><small>' + (why || PLN[k][1]) + '</small></span><span class="wbtns">' + (why ? '' : refitBtn(g, h, u, k)) + btn('buy:' + u.id + ':' + k, (neu && !why ? neu + ' kaufen' : 'Kaufen') + ' <small>' + fmt(c) + '</small>', !!why || n >= cap || (!rich && h.gold < c), n >= cap ? 'Kein Platz: Flugplatz ausbauen' : '') +
        (have && open ? btn('move:' + u.id + ':' + k, 'Verlegen') + btn('drop:' + u.id + ':' + k, 'Verkaufen <small>' + fmt(G.WELT.plane[k] / 2) + '</small>') : '') + '</span></div>';
    }
    return s + '</div>';
  }
  let moving = null;   // [field, kind]: where to?
  function armee(g, h) {
    const T = G.WELT, tk = Math.round((h.tank || 0) * 10) / 10, room = g.tankRoom(h), c = g.ecoPrice(h, T.tank * G.mkCost(g.bestMk(h, 'tank'), 'tank'), 'stahl'), w = count(h, UT.WARSHIP)[0], rich = g.opts.infiniteGold;
    let s = '<div class="wbox"><div class="whd">' + sv('troops') + 'Panzer: ' + G.modelName('panzer', tk >= 1 ? g.tankMk(h) : g.bestMk(h, 'tank')) + ' <small>' + tk + ' von ' + room + '</small></div><small class="notes">Fahren in jedem Angriff mit: weniger Verluste, schneller vorwärts. Auch bei der Abwehr. Ein Panzer reicht für ' + G.fmtTroops(T.tankPer) + ' Truppen. Brauchen Öl.</small><div class="wbtns">' +
      [1, 5, 10].map(function (n) { return btn('tank:' + n, '+' + n + ' <small>' + fmt(c * n) + '</small>', !h.cnt[UT.FACTORY] || tk + 1 > room || (!rich && h.gold < c)); }).join('') + '</div>' + (tk >= 1 ? '<div class="wbtns">' + refitBtn(g, h, null, 'tank') + '</div>' : '') + (h.cnt[UT.FACTORY] ? '' : '<small class="notes">Dafür brauchst du eine Fabrik.</small>') + '</div>';
    s += '<div class="wbox"><div class="whd">' + sv('warship') + 'Flotte <small>' + w + ' Schiffe, ' + Math.max(0, g.berths(h)) + ' Liegeplätze frei</small></div><small class="notes">Jede Hafenstufe hat ' + T.berth + ' Liegeplätze.</small></div>' + dock(g, h, null);
    if (moving) {
      const from = h.units.find(function (u) { return u.id === moving[0]; }), l = [];
      if (!from || !from.air || !(from.air[moving[1]] > 0)) moving = null;
      else {
        for (const u of h.units) if (G.isField(u) && u !== from && g.airCount(Object.assign({}, u, { air: Object.assign({}, u.air || { 23: 0, 24: 0, 25: 0, 26: 0 }) })) < g.airSlots(u)) l.push(btn('to:' + u.id, (u.type === UT.WARSHIP ? 'Träger' : 'Flugplatz Stufe ' + u.level) + ' <small>' + Math.round(Math.hypot(u.x - from.x, u.y - from.y)) + ' Felder weg</small>'));
        for (const e of h.allies) { const q = g.players[e[0]]; if (q && q.alive) l.push(btn('give:' + q.id, esc(q.name) + ' <small>schenken</small>')); }
        s += '<div class="wbox"><div class="whd">' + NAME[moving[1]] + ' verlegen nach …</div><div class="wbtns">' + (l.join('') || '<small class="notes">Kein anderer Flugplatz mit Platz und kein Verbündeter</small>') + btn('stay', 'Abbrechen') + '</div></div>';
      }
    }
    const fs = h.units.filter(function (u) { return G.isField(u); }).sort(function (a, b) { return b.level - a.level || a.id - b.id; });
    s += '<h3>Flugplätze und Träger</h3>' + (fs.length ? fs.slice(0, 20).map(function (u) { return field(g, h, u, true); }).join('') : '<p class="notes">Du hast keinen Flugplatz. Flugzeuge gehören dir und stehen auf einem Flugplatz: ' + T.slots + ' Plätze pro Stufe.</p>');
    return s;
  }
  // ---------- research: lines of levels (src/04e_stufen.js), shown in the window «Forschung» ----------
  let group = 'Wirtschaft';
  const clk = function (n) { n = Math.max(0, Math.ceil(n)); return Math.floor(n / 60) + ':' + ('0' + n % 60).slice(-2); };
  function board(g, h) {
    css();
    const lab = h.lab || [], q = h.queue || [], T = g.ticks - g.playStart + (g.langEarly || 0), from = G.LANG.tierFrom, rich = g.opts.infiniteGold, unis = g.labCap(h), rates = g.labRates(h);
    const run = {}; lab.forEach(function (r, i) { run[r.id] = [r.pts, (rates[i] || 0) * 10]; });
    let s = '<div class="lbGroups">' + G.LINE_GROUPS.map(function (k) {
      let n = 0, all = 0; for (const l of G.LINES) if (l.br === k) { n += g.lineLv(h, l.id); all += l.steps.length; }
      return '<button type="button" data-act="we:lb:' + k + '" aria-pressed="' + (group === k) + '">' + (k === 'Raketen' ? 'Raketen und Abwehr' : k) + ' <small>' + n + '/' + all + '</small></button>'; }).join('') + '</div><div class="lbList">';
    for (const l of G.LINES) if (l.br === group) {
      const n = g.lineLv(h, l.id), t = l.steps[n], pts = l.steps.map(function (x, i) {
        const r = run[x.id], c = i < n ? 'ok' : r ? 'run' : i === n && T >= from[x.tier - 1] ? 'can' : '';
        return '<span class="lbStep ' + c + '" title="' + esc(x.name + ': ' + x.what) + '"><i>' + (i < n ? '✓' : i + 1) + '</i>' + shot(l.id, i + 1, h, l.id === 'jaeger' ? 30 : 38) + '<b>' + esc(x.name) + '</b>' + (r ? '<u style="width:' + Math.floor(100 * r[0] / g.techCost(x.id)) + '%"></u>' : '') + '</span>'; }).join('');
      let go = '', what = '';
      if (!t) what = 'Alles erforscht. ' + l.steps[n - 1].what;
      else {
        what = '<b>' + esc(t.name) + ':</b> ' + esc(t.what);
        const r = run[t.id], c = g.techGold(h, t.id), paid = rich || (h.techPaid && h.techPaid[t.id]), wait = from[t.tier - 1] - T, uni = unis ? g.uniRate() * 10 * (G.LANG.fundMul[h.fund | 0]) : 0, secs = uni ? clk((g.techCost(t.id) - (h.techPts && h.techPts[t.id] || 0)) / uni) : '';
        if (r) go = btn0('tstop:' + t.id, 'Läuft: noch ' + (r[1] > 0 ? clk((g.techCost(t.id) - r[0]) / r[1]) : '–') + ' <small>Stopp</small>', '', 'run');
        else if (q.indexOf(t.id) >= 0) go = btn0('tunq:' + t.id, (q.indexOf(t.id) + 1) + '. in der Schlange <small>raus</small>', '');
        else if (wait > 0) go = '<small class="lbWait">ab Minute ' + Math.round(from[t.tier - 1] / 600) + '</small>';
        else if (!unis) go = '<small class="lbWait">braucht eine Uni</small>';
        else if (lab.length >= unis) go = btn0('tqueue:' + t.id, 'Einreihen <small>' + (paid ? secs : fmt(c) + ' · ' + secs) + '</small>', '');
        else go = btn0('tech:' + t.id, 'Erforschen <small>' + (paid ? secs : fmt(c) + ' · ' + secs) + '</small>', !paid && h.gold < c, 'go');
      }
      s += '<div class="lbLine"><div class="lbHead">' + G.ui.svg(l.icon, 22) + '<b>' + l.name + '</b>' + (G.isModel(l.id) ? '<small>Modell</small>' : '') + '</div><div class="lbSteps">' + pts + '</div><div class="lbWhat">' + what + '</div><div class="lbGo">' + go + '</div></div>';
    }
    return '<div id="weCard" class="lb">' + s + '</div><p class="notes">Jede Linie geht Stufe um Stufe. Neue <b>Modelle</b> kaufst du danach am Flugplatz, im Hafen oder in der Fabrik; alte rüstest du dort um. Je mehr Reiche etwas schon haben, desto billiger wird es.</p></div>';
  }
  // the picture of a plane's model (src/06p_rework.js)
  const shot = function (line, mk, h, w) { return line && G.Rework && G.Rework.on && G.Rework.pic ? G.Rework.pic(line, mk, h, w) : ''; };
  const btn0 = function (act, text, off, cls) { return '<button type="button" class="wb ' + (cls || '') + '" data-act="' + act + '"' + (off ? ' disabled' : '') + '>' + text + '</button>'; };
  // refit: one button for all of a kind on this field, this ship or the tanks
  function refitBtn(g, h, u, type) {
    const a = g.refitAsk(h, u, type); if (!a) return '';
    return btn('fit:' + (u ? u.id : 0) + ':' + (type || 0), 'Auf ' + G.modelName(a.line, a.to) + ' umrüsten <small>' + fmt(a.cost) + '</small>', !g.opts.infiniteGold && h.gold < a.cost);
  }
  // ships of an older model near this port (or anywhere: port null)
  function dock(g, h, port) {
    const r = G.STUFEN.yard * g.S * (g.reach || 1); let s = '', n = 0, far = 0;
    for (const u of h.units) {
      if (u.type !== UT.WARSHIP || !g.refitAsk(h, u)) continue;
      if (port ? Math.hypot(u.x - port.x, u.y - port.y) > r : !g.nearYard(h, u)) { far++; continue; }
      if (++n > 8) continue;
      s += '<div class="up"><span><b>' + G.modelName(G.modelLine(UT.WARSHIP, u.cls), u.mk) + '</b><br><small>' + G.SHIP_CLASS[u.cls || 0].name + '</small></span><span class="wbtns">' + refitBtn(g, h, u) + '</span></div>';
    }
    if (!n && !far) return '';
    return '<div class="wbox"><div class="whd">' + sv('warship') + 'Schiffe umrüsten</div>' + (s || '') + (far ? '<small class="notes">' + far + (far === 1 ? ' altes Schiff ist' : ' alte Schiffe sind') + ' zu weit weg: schick sie zuerst zum Hafen.</small>' : '') + '</div>';
  }
  // the card of a factory: what it makes, and how
  function works(g, h, u) {
    const S = G.STUFEN, now = g.prodOf(u), list = (u.site >= 0 ? ['raw'] : []).concat(G.PRODS), val = {}; let best = '', bv = 0;
    for (const k of list) {
      if (k === 'raw') { const keep = u.prod; u.prod = 'raw'; val.raw = g.ecoGuess(h, UT.FACTORY, 0, u.tile, u.level, u) * 60 / (g.railTargets(u).length ? 1 : G.WELT.noRail); u.prod = keep; } else val[k] = g.prodNet(h, k, u.level, u.opt);
      if (k !== 'panzer' && val[k] > bv) { bv = val[k]; best = k; }
    }
    let s = '<h3>Was stellt diese Fabrik her?</h3><div class="wpick">';
    for (const k of list) {
      const raw = k === 'raw', d = raw ? G.GOOD[g.map.sites[u.site].good] : G.PROD[k], off = !raw && k !== 'ware' && u.level < S.prodLv, br = raw || k === 'ware' || k === 'panzer' ? 0 : g.brandOf(h, k);
      const pl = k === 'panzer' ? 'alle ' + clk(G.WELT.tank * G.mkCost(g.tankMk(h), 'tank') * 0.8 / Math.max(1, g.prodPlan(h, k, u.level, u.opt, g.fabMul(h) * g.railMul(h)).out) * 60) + ' einer' : '+' + fmt(val[k]) + '/min';
      s += '<button type="button" class="wp" data-act="we:prod:' + u.id + ':' + k + '" aria-pressed="' + (now === k) + '"' + (off ? ' disabled' : '') + '><span class="gi">' + icon(raw ? g.map.sites[u.site].good : k, 24) + '</span><b>' + (raw ? d.name : G.prodName(k, u.level)) + '</b><em>' + (off ? 'ab Stufe ' + S.prodLv : pl) + '</em><small>' +
        (raw ? 'aus dem Gebiet ' + '★'.repeat(g.map.sites[u.site].rich) : d.what) + (raw || !g.prP[k] ? '' : ' · Preis ' + Math.round(100 * g.prP[k]) + ' %') + (br ? ' · Marke ' + '★'.repeat(br) : '') + '</small>' + (best === k && !off ? '<u>lohnt sich</u>' : '') + '</button>';
    }
    s += '</div>';
    if (now !== 'raw') s += '<div class="wbtns">' + (u.level < S.opt ? '<small class="notes">Ab Stufe ' + S.opt + ' kannst du die Fabrik ausrichten: mehr herstellen oder Material sparen.</small>' :
      [['', 'Normal'], ['band', 'Fliessband <small>25 % mehr, auch mehr Material</small>'], ['spar', 'Sparsam <small>45 % weniger Material</small>']].map(function (o) { return btn('opt:' + u.id + ':' + o[0], o[1]).replace('<button', '<button aria-pressed="' + ((u.opt || '') === o[0]) + '"'); }).join('')) + '</div>';
    return s + '<small class="notes">Je mehr du von einem Produkt machst, desto bekannter wird deine Marke (bis +30 %). Machen alle dasselbe, fällt der Preis. Ab Stufe ' + S.fine[0] + ' und ' + S.fine[1] + ' kommen bessere Produkte.</small>';
  }
  const VIEW = { fin: fin, gut: gut, handel: handel, armee: armee };
  function html(g) {
    return '<div id="weCard"><button type="button" class="tx" data-act="close" aria-label="Schliessen">' + G.ui.svg('close', 18) + '</button><div class="wtabs">' + PAGES.map(function (p) {
      return '<button type="button" data-act="we:page:' + p[0] + '" aria-pressed="' + (page === p[0]) + '">' + G.ui.svg(p[2], 16) + p[1] + '</button>'; }).join('') + '</div>' + VIEW[page](g, g.human) + '</div>';
  }
  let shown = '';
  function open(p) { const g = G.ui.game; if (!g || !g.eco || !g.human.alive) return; css(); if (p) page = p; moving = null; shown = html(g); G.ui.openModal(shown, 'welt'); }
  function refresh(now) {
    const g = G.ui.game; if (G.ui.modalKind !== 'welt' || !g) return;
    const s = html(g); if (s === shown || (!now && down)) return;
    const el = $('modalCard'), top = el.scrollTop; shown = s; el.innerHTML = s; el.scrollTop = top;
  }
  let down = false;   // a finger or button is down: no redraw under it
  document.addEventListener('pointerdown', function () { down = true; }, true);
  for (const k of ['pointerup', 'pointercancel']) document.addEventListener(k, function () { setTimeout(function () { down = false; }, 60); }, true);
  const soon = function () { setTimeout(function () { refresh(true); }, 160); };
  function act(what) {
    const a = what.split(':'), g = G.ui.game; if (!g) return;
    switch (a[1]) {
      case 'page': page = a[2]; moving = null; refresh(true); $('modalCard').scrollTop = 0; return;
      case 'sign': sign = a[2]; refresh(true); return;
      case 'see': { const s = g.map.sites.find(function (x) { return x.good === a[2] && g.owner[x.t] === g.human.id && !(g.siteLv[x.id] > 0); }); if (s) { G.ui.closeModal(); G.ui.view.flyTo(s.x, s.y, Math.max(G.ui.view.cam.z, 3)); } return; }
      case 'yes': case 'no': order({ k: 'dealans', id: +a[2], y: a[1] === 'yes' ? 1 : 0 }); break;
      case 'end': order({ k: 'dealend', id: +a[2] }); break;
      case 'sell': case 'get': order({ k: 'deal', p: +a[2], g: sign, sell: a[1] === 'sell' ? 1 : 0 }); break;
      case 'buy': order({ k: 'pbuy', s: +a[2], u: +a[3] }); break;
      case 'drop': order({ k: 'pmove', s: +a[2], u: +a[3] }); break;
      case 'move': moving = [+a[2], +a[3]]; refresh(true); $('modalCard').scrollTop = 0; return;
      case 'to': if (moving) order({ k: 'pmove', s: moving[0], u: moving[1], to: +a[2] }); moving = null; break;
      case 'give': if (moving) order({ k: 'pmove', s: moving[0], u: moving[1], p: +a[2] }); moving = null; break;
      case 'stay': moving = null; refresh(true); return;
      case 'tank': order({ k: 'tank', n: +a[2] }); break;
      case 'lb': group = a[2]; G.ui.showTech(); return;
      case 'fit': order({ k: 'refit', s: +a[2], u: a[3] === 'tank' ? 'tank' : +a[3] }); break;
      case 'prod': order({ k: 'prod', s: +a[2], g: a[3] }); break;
      case 'opt': order({ k: 'prod', s: +a[2], g: '', o: a[3] }); break;
      case 'open': open(a[2]); return;
    }
    soon();
  }

  // ---------- the areas on the map ----------
  // Far out a small dot in the colour of the good, nearer a badge with its sign and stars, the ring of the area while a
  // factory is placed (or with the badge under the mouse). Under the names, over the land.
  const stars = function (ctx, x, y, n) { for (let i = 0; i < n; i++) { ctx.beginPath(); ctx.arc(x + (i - (n - 1) / 2) * 6, y, 2, 0, 6.2832); ctx.fillStyle = '#ffd75e'; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(12,21,32,.8)'; ctx.stroke(); } };
  function draw(ctx, g, z, ox, oy, v) {
    const L = g.map.sites, h = g.human, cw = v.cw, ch = v.ch; if (!g.eco || !L || g.phase !== 'play') return;
    const gh = v.ghost && v.ghost.type === UT.FACTORY ? v.ghost : null;
    const rings = !!gh;
    if (z < 0.9 && !rings) return;
    const big = z >= 1.6 || rings, r = big ? 11 : 6;
    ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const s of L) {
      const x = (s.x + 0.5) * z + ox, y = (s.y + 0.5) * z + oy, R = s.r * z;
      if (x < -R || y < -R || x > cw + R || y > ch + R) continue;
      const o = g.owner[s.t], mine = h && o === h.id, used = g.siteLv[s.id] | 0, d = G.GOOD[s.good];
      if (rings) {
        ctx.beginPath(); ctx.arc(x, y, R, 0, 6.2832); ctx.globalAlpha = mine ? 0.2 : 0.09; ctx.fillStyle = d.col; ctx.fill();
        ctx.globalAlpha = mine ? 0.95 : 0.45; ctx.setLineDash([7, 5]); ctx.lineWidth = mine ? 2.5 : 1.5; ctx.strokeStyle = mine ? '#fff' : d.col; ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
      }
      if (x < -20 || y < -20 || x > cw + 20 || y > ch + 20) continue;
      if (used && !rings) continue;      // a factory works here already: it carries the sign itself (tag)
      ctx.globalAlpha = mine || rings ? 1 : 0.82;
      ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fillStyle = big ? '#f6f1e4' : d.col; ctx.fill();
      ctx.lineWidth = mine ? 2.6 : 1.5; ctx.strokeStyle = mine ? '#35c46a' : big ? 'rgba(12,21,32,0.85)' : '#f6f1e4'; ctx.stroke();
      if (big) { drawIcon(ctx, s.good, x, y, 15); stars(ctx, x, y + r + 4, s.rich); }
      ctx.globalAlpha = 1;
    }
    // the sign of the good beside a factory that works on it
    if (z >= 1.6) for (const u of g.units) {
      if (u.type !== UT.FACTORY || !(u.site >= 0) || !u.active) continue;
      const k = Math.max(9, Math.min(26, 7 * z)), x = (u.x + 0.5) * z + ox + k, y = (u.y + 0.5) * z + oy - k;
      if (x < -20 || y < -20 || x > cw + 20 || y > ch + 20 || (G.fogHides && g.lang && G.fogHides(g, u))) continue;
      ctx.beginPath(); ctx.arc(x, y, 8, 0, 6.2832); ctx.fillStyle = '#f6f1e4'; ctx.fill(); ctx.lineWidth = 1.6; ctx.strokeStyle = u.owner.css || '#333'; ctx.stroke();
      drawIcon(ctx, g.map.sites[u.site].good, x, y, 11);
    }
    ctx.restore();
  }
  // what a factory at (x, y) would work on, for the preview and the panel at the mouse
  function siteLine(g, x, y) {
    const s = G.siteAt(g.map, x, y); if (!s) return '';
    const W = G.WELT, room = s.rich * W.siteLv - (g.siteLv[s.id] | 0);
    return G.GOOD[s.good].name + ' ' + '★'.repeat(s.rich) + ': Fabrik bringt hier ' + (Math.round((W.siteMul + W.siteRich * (s.rich - 1)) * 10) / 10).toLocaleString('de-CH') + '-mal so viel' + (room <= 0 ? ' (schon voll, nur die Hälfte)' : ' (Platz für ' + room + ' Stufen)');
  }
  // the good on the road (Shift + B, src/06k_spur.js): a small badge at (x, y)
  function cargo(ctx, good, x, y) {
    ctx.beginPath(); ctx.arc(x, y, 8, 0, 6.2832); ctx.fillStyle = '#f6f1e4'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(12,21,32,.85)'; ctx.stroke();
    if (good && G.GOOD[good]) drawIcon(ctx, good, x, y, 11); else drawIcon(ctx, 'lux', x, y, 11);
  }
  // the card of an own building in the build menu: what belongs to it
  function card(g, h, u) {
    if (G.isField(u)) return field(g, h, u, false) + '<div class="wbtns">' + btn('open:armee', 'Alle Flugzeuge: verlegen, verkaufen, verschenken') + '</div>';
    if (u.type === UT.FACTORY && u.built) return works(g, h, u) + ((h.tank || 0) >= 1 ? '<div class="wbtns">' + refitBtn(g, h, null, 'tank') + '</div>' : '');
    if (u.type === UT.PORT) return dock(g, h, u);
    return '';
  }
  G.Welt = { board: board, hud: hud, open: open, act: act, refresh: refresh, draw: draw, card: function (g, h, u) { css(); const s = card(g, h, u); return s ? '<div id="weCard" class="wein">' + s + '</div>' : ''; }, siteLine: siteLine, cargo: cargo, hide: function () { const e = $('weBar'); if (e) e.hidden = true; } };
})(globalThis.G = globalThis.G || {});
