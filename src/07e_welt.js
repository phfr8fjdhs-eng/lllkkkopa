// «Rework»: economy and war on the screen (doku/welt.md; the rules are in src/04d_welt.js). The bar with the goods at
// the top, the window «Wirtschaft» with its five pages (money, goods, trade, army, equipment), the areas on the map.
// Reads the game (the mirror of the worker) and never changes it; orders go through G.ui.order.
(function (G) {
  'use strict';
  const $ = function (id) { return document.getElementById(id); }, UT = G.UT, PT = G.PT;
  const fmt = function (v) { return G.fmt(v); }, STOCK = ['oel', 'stahl'];   // (chips have their own page, src/07h_handel.js, and stand nowhere else)
  const FONT = '"Barlow Condensed", "Arial Narrow", "Roboto Condensed", sans-serif';
  const PAGES = [['fin', 'Finanzen', 'gold'], ['gut', 'Güter', 'factory'], ['handel', 'Handel', 'port'], ['armee', 'Armee', 'troops'], ['hangar', 'Hangar', 'airfield'], ['krieg', 'Krieg', 'sword'], ['chips', 'Chips', 'radar']];
  const pagesOf = function (g) { return g.chips() ? PAGES : PAGES.slice(0, -1); };
  let page = 'fin';
  const mio = function (v) { return (v < 0 ? '−' : '+') + fmt(Math.abs(Math.round(v))); };
  const esc = function (s) { return G.ui.esc(s); };
  const order = function (c) { G.ui.order(c); };

  // ---------- the sign of a good (from src/03c_res.js) ----------
  // electronics has no sign there: a chip with its legs
  const CHIP = [['#4d3aa0', 'M8 2h2v4H8zM11 2h2v4h-2zM14 2h2v4h-2zM8 18h2v4H8zM11 18h2v4h-2zM14 18h2v4h-2zM2 8h4v2H2zM2 11h4v2H2zM2 14h4v2H2zM18 8h4v2h-4zM18 11h4v2h-4zM18 14h4v2h-4z'], ['#7a5cd6', 'M5 5h14v14H5z'], ['#e9e2ff', 'M9 9h6v6H9z']];
  const PICS = {   // the products of the factories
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
      '@media(min-width:641px){#weBar{left:auto;right:8px;top:calc(8px + 47px*var(--uiT,1));transform:none;flex-wrap:wrap;justify-content:flex-end;max-width:min(560px,calc(100% - 300px))}body:has(#nwBar:not([hidden])) #weBar{max-width:calc(100% - 460px)}}' +   // (27.12.2026: under the buttons at the upper right)
      '@media(min-width:1180px){body:not(:has(#nwBar:not([hidden]))) #weBar{left:50%;right:auto;top:6px;transform:translateX(-50%);flex-wrap:nowrap;max-width:none;gap:3px;padding:4px}}' +   // (30.12.2026, Lenno: something in the upper middle again, where there is room)
      '#weBar[hidden]{display:none}#weBar button{position:relative;display:flex;align-items:center;gap:5px;height:32px;padding:0 8px 0 5px;border:0;border-radius:8px;background:none;color:var(--ink);font:700 14px var(--display);cursor:pointer}' +
      '#weBar button:hover{background:rgba(255,255,255,.08)}#weBar svg{flex:none}#weBar .gi{display:flex;padding:2px;border-radius:50%;background:#f6f1e4}#weBar small{color:var(--muted);font:600 11.5px var(--display)}#weBar .low b{color:var(--bad)}' +
      '#weBar .lv{position:absolute;left:28px;right:8px;bottom:2px;height:3px;border-radius:2px;background:rgba(255,255,255,.14);overflow:hidden}#weBar .lv i{display:block;height:100%;background:var(--accent)}#weBar .low .lv i{background:#ff7a5c}' +
      '#weBar .ask{background:rgba(244,183,64,.25)}' +
      '#weShip{position:absolute;right:8px;top:var(--peekTop,104px);z-index:4;width:min(94vw,300px);padding:10px;max-height:calc(100% - var(--peekTop,104px) - 70px);overflow:auto}#weShip[hidden]{display:none}body.shipOn #peek{display:none}' +
      '#weShip .shHd{display:flex;align-items:center;gap:9px;padding-right:26px}#weShip .shHd b{display:block;font:700 17px var(--display)}#weShip small{color:var(--muted);font:500 12.5px var(--body,inherit)}#weShip .tx{position:absolute;right:4px;top:6px;width:30px;height:30px;border:0;background:none;color:var(--muted);cursor:pointer}' +
      '#weShip .mpic{flex:none;image-rendering:pixelated;border-radius:50%;background:radial-gradient(circle,rgba(150,186,214,.62) 30%,rgba(150,186,214,0) 70%)}#weShip .shT{margin:9px 0 5px;font:700 14px var(--display)}#weShip .shT small{display:block}#weShip .shGo{display:flex;gap:6px;align-items:center;margin:8px 0 0;padding:6px 8px;background:rgba(244,183,64,.16);font-size:13px}' +
      '#weShip .shF{display:flex;align-items:center;gap:9px;width:100%;margin-top:4px;padding:6px 9px;border:1px solid var(--line);background:rgba(255,255,255,.04);color:var(--ink);text-align:left;cursor:pointer}#weShip .shF span{flex:1}#weShip .shF b{display:block;font:700 14.5px var(--display)}#weShip .shF i{font:700 13px var(--display);color:var(--accent)}#weShip .shF:disabled{cursor:default;opacity:.55}#weShip .shF.on{opacity:1;border-color:var(--accent);background:rgba(244,183,64,.14)}#weShip .shF:hover:not(:disabled){background:rgba(255,255,255,.1)}' +
      '#weShip .shB{display:flex;gap:6px;margin-top:8px;flex-wrap:wrap}.shP{display:flex;flex-wrap:wrap;gap:5px;margin-top:8px}.shP small{flex:1 0 100%;font-size:12.5px;color:var(--muted)}.shP button{display:flex;align-items:center;gap:5px;min-height:32px;padding:4px 9px;border:1px solid var(--line);background:rgba(255,255,255,.04);color:var(--muted);font:600 13.5px var(--display);cursor:pointer}.shP button svg{fill:currentColor}#rmenu .shP button.on,.shP button.on{color:#1b1405;background:var(--accent);border-color:var(--accent)}#rmenu .shP button.off,.shP button.off{color:var(--muted)}#weShip .shB button{flex:1;display:flex;align-items:center;justify-content:center;gap:6px;min-height:36px;border:1px solid var(--line);background:rgba(255,255,255,.06);color:var(--ink);font:600 13.5px var(--display);cursor:pointer}#weShip .shB button:disabled{opacity:.5}' +
      '#modalCard:has(>#weCard){width:min(700px,calc(100vw - 24px));max-width:none}#weCard{position:relative}#weCard .wtabs{display:flex;gap:4px;margin:0 34px 12px 0;flex-wrap:wrap}#weCard .wtabs button{display:flex;align-items:center;gap:6px;height:38px;padding:0 12px;border:1px solid var(--line);border-radius:9px;background:none;color:var(--ink);font:600 14px var(--display);cursor:pointer}' +
      '#weCard .wtabs button[aria-pressed=true]{background:var(--accent);color:#1b1405;border-color:transparent}#weCard .wtabs svg{fill:currentColor}' +
      '#weCard .big{font:700 30px var(--display);color:var(--accent);margin:4px 0 8px}#weCard .big small{font-size:14px;color:var(--muted)}' +
      '#weCard h3{margin:14px 0 4px;font:600 13px var(--display);letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}' +
      '#weCard .wr{display:grid;grid-template-columns:1fr auto;gap:0 10px;align-items:center;padding:7px 0;border-bottom:1px solid var(--line)}#weCard .wr>span{display:flex;align-items:center;gap:8px}#weCard .wr b{font:700 16px var(--display)}' +
      '#weCard .wr small{grid-column:1/-1;color:var(--muted);font-size:12.5px}#weCard .pos{color:#63d391}#weCard .neg{color:#ff8a80}#weCard .wbtns{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}' +
      '#weCard .wb{display:inline-flex;align-items:center;gap:6px;min-height:36px;padding:4px 11px;border:1px solid var(--line);border-radius:9px;background:rgba(255,255,255,.05);color:var(--ink);font:600 13.5px var(--display);cursor:pointer}#weCard .wb:hover:not(:disabled){background:rgba(255,255,255,.12)}#weCard .wb:disabled{opacity:.45;cursor:default}' +
      '#weCard .wb small{color:var(--muted);font-size:12px}#weCard .wbox{padding:9px 11px;margin:8px 0;border:1px solid var(--line);border-radius:10px}#weCard .whd{display:flex;align-items:center;gap:8px;font:700 16px var(--display)}#weCard .whd small{color:var(--muted);font:600 13px var(--display)}' +
      '#weCard .wbar{height:7px;border-radius:4px;background:rgba(255,255,255,.12);overflow:hidden;margin:6px 0}#weCard .wbar i{display:block;height:100%;background:var(--accent)}#weCard .gi{display:inline-flex;padding:2px;border-radius:50%;background:#f6f1e4}' +
      '#weCard .mag{height:10px;border-radius:5px;background:rgba(255,255,255,.12);overflow:hidden;margin:6px 0}#weCard .mag i{display:block;height:100%;background:#7fd0ff}#weCard .mag.dry i{background:#ff6b5e}#weCard .odds{display:flex;flex-wrap:wrap;gap:4px;margin:6px 0}#weCard .odds span{border:1px solid var(--line);padding:3px 7px;font-size:13px}#weCard .odds .ok b{color:#7fd6a0}#weCard .odds .mid b{color:#ffd166}#weCard .odds .no b{color:#ff9a80}#weCard .mag+.notes{display:block;margin-bottom:10px}' +
      '#weCard .up{padding:7px 0;border-top:1px solid var(--line);display:grid;grid-template-columns:1fr auto;gap:2px 10px;align-items:center}#weCard .up small{color:var(--muted)}#weCard .tx{position:absolute;right:0;top:0;width:32px;height:38px;border:0;background:none;color:var(--muted);cursor:pointer}' +
      '#peek .pkWill{display:flex;align-items:center;gap:8px;margin-top:4px;font-size:12px}#peek .pkWill i{flex:1;height:6px;border-radius:3px;background:rgba(255,255,255,.15);overflow:hidden}#peek .pkWill i b{display:block;height:100%;background:#ff7a5c}' +
      '#weCard .mpic{flex:none;image-rendering:pixelated;margin:-4px 0;border-radius:50%;background:radial-gradient(circle,rgba(150,186,214,.62) 30%,rgba(150,186,214,0) 70%)}#weCard .up:has(.mpic){grid-template-columns:56px minmax(150px,1fr) auto}#weCard .up:has(.mpic) .wbtns{justify-content:flex-end}@media(max-width:640px){#weCard .up:has(.mpic){grid-template-columns:56px 1fr}#weCard .up:has(.mpic) .wbtns{grid-column:1/-1;justify-content:flex-start}}#weCard .up .mpic{justify-self:center}' +
      '#weCard.wein{min-width:0}#weCard .wb[aria-pressed=true]{border-color:var(--accent);background:rgba(244,183,64,.16)}' +
      '#weCard .wpick{display:grid;grid-template-columns:repeat(auto-fill,minmax(158px,1fr));gap:7px}#weCard .wp{position:relative;display:grid;grid-template-columns:auto 1fr;gap:1px 8px;align-items:center;text-align:left;padding:8px 9px;border:1px solid var(--line);border-radius:10px;background:rgba(255,255,255,.05);color:var(--ink);cursor:pointer;font:600 13px var(--display)}' +
      '#weCard .wp .gi{grid-row:1/3}#weCard .wp b{font-size:15px}#weCard .wp em{font-style:normal;color:#63d391}#weCard .wp small{grid-column:1/-1;color:var(--muted);font-size:11.5px;line-height:1.25}#weCard .wp:hover:not(:disabled){background:rgba(255,255,255,.1)}#weCard .wp:disabled{opacity:.5}#weCard .wp[aria-pressed=true]{border-color:var(--accent);box-shadow:inset 0 0 0 1px var(--accent)}' +
      '#weCard .wp u{position:absolute;right:6px;top:-7px;padding:1px 6px;border-radius:6px;background:#35c46a;color:#06230f;font-size:10.5px;text-decoration:none}' +
      '#weCard .gFlow{display:flex;align-items:center;gap:7px;flex-wrap:wrap;padding:9px 12px;border-radius:10px;background:rgba(244,183,64,.1);font:600 15px var(--display)}#weCard .gFlow i{font-style:normal;color:var(--accent);font-size:19px}#weCard .gUse{display:flex;gap:6px;flex-wrap:wrap;margin:5px 0}#weCard .gUse span{display:flex;align-items:center;gap:5px;padding:2px 9px 2px 6px;border-radius:7px;background:rgba(255,255,255,.07);font:600 13px var(--display)}#weCard .gUse svg{fill:currentColor;opacity:.8}#weCard .gMk{display:flex;align-items:center;gap:6px 14px;flex-wrap:wrap;margin:4px 0;font:600 13.5px var(--display)}#weCard .gMk .wbtns{margin:0 0 0 auto}' +
      '#weCard.lb{margin-top:8px}.lbGroups{display:flex;gap:5px;flex-wrap:wrap}.lbGroups button{height:38px;padding:0 13px;border:1px solid var(--line);border-radius:9px;background:none;color:var(--ink);font:700 15px var(--display);cursor:pointer}.lbGroups button small{color:var(--muted)}.lbGroups button[aria-pressed=true]{background:var(--accent);color:#1b1405}.lbGroups button[aria-pressed=true] small{color:#5b430c}' +
      '.lbLine{margin-top:9px;padding:10px 12px;border:1px solid var(--line);border-radius:12px;background:rgba(255,255,255,.03);display:grid;grid-template-columns:150px 1fr auto;gap:6px 12px;align-items:center}.lbHead{display:flex;align-items:center;gap:8px;font:700 16px var(--display)}.lbHead svg{flex:none;fill:currentColor}.lbHead small{color:var(--muted);font-size:11px}' +
      '.lbSteps{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:5px;}.lbStep{position:relative;overflow:hidden;display:flex;align-items:center;gap:6px;min-height:34px;padding:3px 7px;border-radius:8px;border:1px solid var(--line);color:var(--muted);font:600 12.5px/1.1 var(--display)}.lbStep i{flex:none;width:18px;height:18px;border-radius:50%;background:rgba(255,255,255,.1);font:700 11px/18px var(--display);text-align:center}.lbStep b{font-weight:600}' +
      '.lbStep.ok{background:rgba(53,196,106,.18);border-color:rgba(53,196,106,.5);color:var(--ink)}.lbStep.ok i{background:#35c46a;color:#06230f}.lbStep.can{border-color:var(--accent);color:var(--ink)}.lbStep.run{border-color:#58b4ff;color:var(--ink)}.lbStep u{position:absolute;left:0;bottom:0;height:4px;background:#58b4ff}' +
      '.lbHead{grid-row:1/3}.lbGo{grid-column:3;grid-row:1/3;min-width:150px;display:grid}.lbGo .wb{justify-content:center}.lbWhat{font-size:13.5px;color:var(--muted)}.lbWhat b{color:var(--ink)}.lbWait{color:var(--muted);text-align:center}#weCard .wb.go{background:var(--accent);color:#1b1405;border-color:transparent}#weCard .wb.go small{color:#5b430c}#weCard .wb.go:disabled{opacity:.45}#weCard .wb.run{border-color:#58b4ff}' +
      '#weCard .gNeed{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 5px}#weCard .gNeed span{flex:1 1 84px;padding:6px 9px;border:1px solid var(--line);border-radius:9px;color:var(--muted);font-size:12.5px;line-height:1.3}#weCard .gNeed b{display:block;font:700 16px var(--display);color:var(--ink)}#weCard .gNeed .yes b{color:#63d391}#weCard .gNeed .no b{color:#ff8a80}#weCard .gNeed .one{border-style:dashed}#weCard .gAuto{display:flex;align-items:center;gap:8px;margin:8px 0;font:600 14px var(--display);cursor:pointer}#weCard .gAuto small{color:var(--muted)}#weBar .well b{color:#63d391}' +
      '@media(max-width:640px){.lbLine{grid-template-columns:1fr}.lbStep{justify-content:center}.lbSteps b{display:none}.lbHead,.lbGo{grid-row:auto;grid-column:auto}.lbGroups button{padding:0 9px;font-size:13.5px}}' +
      '@media(max-width:640px){body.pix:has(#weBar:not([hidden])) #lb{top:calc((46px + 56px*var(--uiT,1))/var(--uiL,1))}#weBar button{padding:0 4px 0 3px;font-size:12.5px}#weBar small,#weBar .wx{display:none}}';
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
    G.Kurve.note(g, h);
    const st = h.st || {}, fl = h.fl || {}, ask = h.dealAsk && h.dealAsk.length, wait = (h.asks || []).filter(function (e) { return !e.ans; }).length;
    let s = '<button type="button" data-we="fin" title="Gold und Einnahmen pro Minute">' + G.ui.svg('gold', 17) + '<b>' + fmt(h.gold) + '</b><small>+' + fmt((h.income || 0) * 60) + '</small></button>';
    for (const k of STOCK) {
      const use = k === 'oel' ? g.oilNeed(h).all : fl['u' + k] || 0, make = fl[k] || 0, up = g.supOf(h, k);
      s += '<button type="button" data-we="handel" class="' + (up < 0 ? 'low' : up > 0 ? 'well' : '') + '" title="' + G.GOOD[k].name + (k === 'oel' ? ': ' + (up < 0 ? 'leer, Schiffe und Flugzeuge stehen still' : 'du brauchst ' + fmt(g.oilNeed(h).all) + ' pro Minute, dazu jeder Flug') : ': ' + G.GOOD[k].what) + '"><span class="gi">' + icon(k, 16) + '</span><b>' + fmt(st[k] || 0) + '</b><small>' + (make >= use ? '+' : '−') + fmt(Math.abs(make - use)) + '</small><i class="lv"><i style="width:' + Math.min(100, 100 * (st[k] || 0) / g.storeOfGood(h, k)).toFixed(0) + '%"></i></i></button>';
    }
    if (g.chips()) { const n = Math.floor((st.elek || 0) / G.WELT.chip); s += '<button type="button" data-we="chips" class="' + (n < 2 ? 'low' : '') + '" title="Chips: Vorrat, Handel, Herstellung"><span class="gi">' + icon('elek', 16) + '</span><b>' + n + '</b><small>Chips</small></button>'; }
    s += '<button type="button" data-we="armee" title="' + (G.WELT.tanks ? 'Panzer und Flugzeuge' : 'Flugzeuge') + '">' + G.ui.svg('sword', 17) + (G.WELT.tanks ? '<b>' + Math.round(h.tank || 0) + '</b><small>Panzer</small>' : '') + '<b>' + planes(h) + '</b><small>Jets</small></button>';
    s += '<button type="button" data-we="handel" class="' + (ask ? 'ask' : '') + '" title="Handel: Verträge und Anfragen' + (wait ? ', ' + wait + ' wartet auf Antwort' : '') + '">' + G.ui.svg('port', 17) + '<b>' + (ask ? '!' : g.deals.filter(function (d) { return d.a === h.id || d.b === h.id; }).length + (wait ? '…' : '')) + '</b><small>Verträge</small></button>';
    G.ui.put(el, s);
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
      ['site', 'factory', 'Gold aus Gebieten', sites + ' Fabriken in Gebieten. Öl und Stahl gehen ins Lager, Gold ist sofort Geld'],
      ['sea', 'port', 'Seehandel (' + h.cnt[UT.PORT] + ' Hafenstufen)', 'je weiter der Weg, desto mehr; Kriegsschiffe können ihn kapern'],
      ['air', 'airfield', 'Flugplätze (' + air[1] + ' Stufen)', 'Frachtflüge zu fremden Städten und Flugplätzen'],
      ['sale', 'gold', 'Verkauf auf dem Weltmarkt', 'was du verkaufst und was nicht mehr ins Lager passt'], ['deal', 'port', 'Verträge', 'was deine Partner dir zahlen'], ['loot', 'sword', 'Beute', 'eroberte Reiche, gekaperte Schiffe, verkaufte Flugzeuge']];
    const out = [['war', 'sword', 'Krieg', 'ein Anteil deines Einkommens, je mehr Truppen im Angriff'], ['mob', 'sword', 'Bereitschaft im Krieg', 'Sold und Nachschub, solange du mit einem Land im Krieg bist'], ['shot', 'sam', 'Schüsse der Abwehr', 'jede Abfangrakete kostet, das Geschütz am wenigsten'], ['build', 'hammer', 'Bauen und ausbauen', ''], ['arms', 'cruise', 'Waffen, Schiffe, Flugzeuge, Panzer', 'dazu der Unterhalt der Flugzeuge'], ['buy', 'factory', 'Güter gekauft', 'was dir gefehlt hat'], ['tech', 'flask', 'Forschung', ''], ['gift', 'gold', 'Verschickt', 'Geschenke an andere Länder'], ['deal', 'port', 'Abgaben', 'was du nach einem verlorenen Krieg zahlst']];
    let a = 0, b = 0, s = '', t = '';
    for (const e of inc) { const n = v(e[0]); a += n; if (n > 1e4 || e[0] === 'base' || e[0] === 'city') s += row(sv(e[1]), e[2], n, e[3]); }
    for (const e of out) { const n = v(e[0]); b += n; if (n < -1e4) t += row(sv(e[1]), e[2], n, e[3]); }
    return '<p class="big">' + mio((h.income || 0) * 60) + ' <small>Einnahmen pro Minute</small></p>' + (idle ? '<p class="notes">' + idle + (idle === 1 ? ' erobertes Gebäude steht' : ' eroberte Gebäude stehen') + ' noch still.</p>' : '') +
      (g.homeMul(h) < 0.97 ? '<p class="notes">Deine Städte zahlen nur ' + Math.round(100 * g.homeMul(h)) + ' %: ' + (h.kw ? 'Kriegswirtschaft' : '') + (h.kw && h.tireN > 4 ? ' und ' : '') + (h.tireN > 4 ? 'das Land ist kriegsmüde' : '') + ' (Seite «Krieg»).</p>' : '') + G.Kurve.curve(g) + '<h3>Einnahmen</h3>' + s + '<h3>Ausgaben</h3>' + (t || '<p class="notes">Gerade keine.</p>') + G.Kurve.people(g, h) + '<p class="notes">Mittel der letzten Minute. Bleibt übrig: <b>' + mio(a + b) + '</b></p>' + tip(g, h);
  }
  // One line that says what would help most now
  function tip(g, h) {
    const T = [];
    if (!h.cnt[UT.CITY]) T.push('Baue zuerst eine Stadt: Fabriken verkaufen dorthin.');
    else if (!h.units.some(function (u) { return u.type === UT.FACTORY && u.site >= 0; })) T.push('Baue eine Fabrik in ein Gebiet (die runden Zeichen auf der Karte): sie bringt dort mehr als das Anderthalbfache.');
    else if (!h.cnt[UT.PORT]) T.push('Ein Hafen am Meer bringt am meisten, je weiter die Partner weg sind.');
    else if (h.gold > 8 * g.ecoLevel(h)) T.push('Du hast viel Gold liegen: bau Städte und Fabriken aus oder erforsche Industrie, Handel und Städte.');
    return T.length ? '<p class="notes">Tipp: ' + T[0] + '</p>' : '';
  }
  function curve(list) {
    if (!list || list.length < 2) return '';
    let lo = 0.8, hi = 1.2; for (const v of list) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
    return '<svg viewBox="0 0 120 30" width="120" height="30" aria-hidden="true"><path d="M0 ' + (28 - 26 * (1 - lo) / (hi - lo)).toFixed(1) + 'H120" stroke="var(--line)" stroke-dasharray="3 3"/><polyline fill="none" stroke="var(--accent)" stroke-width="2" points="' +
      list.map(function (v, i) { return (i * 120 / (list.length - 1)).toFixed(1) + ',' + (28 - 26 * (v - lo) / (hi - lo)).toFixed(1); }).join(' ') + '"/></svg>';
  }
  const FROM = { oel: 'Fabrik in einem Öl-Gebiet', stahl: 'Fabrik in einem Stahl-Gebiet', lux: 'Fabrik in einem Gold-Gebiet' };
  // what is made with it, as examples for the page: [name, type, class]
  const MADE = { stahl: G.WELT.tanks ? [['Panzer', 'tank']] : [] };
  const needOf = function (g, h, type, cls) { return g.matNeed(h, type === 'tank' ? G.WELT.tank * G.mkCost(g.bestMk(h, 'tank'), 'tank', 0, g.late()) : g.ecoBase(h, type, cls), 'stahl'); };
  // the material a thing needs, for the build bar (src/07_ui.js): { k: good, n: how much, ok: is it in the store }. A plane that
  // stands ready needs only the oil for its flight
  function matNow(g, h, type, cls, fly) {
    if (fly) { const n = G.WELT.oilSortie; return { k: 'oel', n: n, ok: g.oilOk(h, n) }; }
    const k = g.matOf(type, cls); if (!k || k === 'elek') return null; const n = needOf(g, h, type, cls); return { k: k, n: n, ok: !!h.st && h.st[k] >= n - 1 };
  }
  // beside a price: how much material goes in
  const plusMat = function (g, h, base, k) { return g.opts.infiniteGold || !k || k === 'elek' ? '' : ' + ' + fmt(g.matNeed(h, base, k)) + ' ' + G.GOOD[k].name; };
  function gut(g, h) {
    const st = h.st || {}, fl = h.fl || {}, by = {}, rich = g.opts.infiniteGold;
    for (const u of h.units) if (u.type === UT.FACTORY && u.built) { const k = g.goodOf(u) || 'ware', e = by[k] || (by[k] = [0, 0]); e[0]++; e[1] += u.level; }
    const free = {}; for (const x of g.map.sites) if (g.owner[x.t] === h.id && !(g.siteLv[x.id] > 0)) free[x.good] = (free[x.good] | 0) + 1;
    let s = '<p class="notes"><b>Öl</b> ist selten und du brauchst es laufend, sonst bleibt alles stehen. <b>Stahl</b> gibt es häufiger, er steckt in vielem, was Fabriken herstellen. Du bekommst sie von Fabriken in Gebieten, aus Verträgen oder vom Weltmarkt.</p>';
    s += '<label class="gAuto"><input type="checkbox" data-auto="1"' + (h.autoB ? ' checked' : '') + '>Was fehlt, von selbst kaufen <small>aus: ohne Material kannst du nicht bauen</small></label>';
    for (const k of ['oel', 'stahl', 'lux', 'ware']) {
      const d = G.GOOD[k], stock = STOCK.indexOf(k) >= 0, n = by[k], x = '<small class="notes">' + (n ? n[0] + (n[0] === 1 ? ' Fabrik' : ' Fabriken') + ' mit ' + n[1] + ' Stufen' : k === 'ware' ? 'Keine Fabrik macht Güter' : 'Noch keine: ' + FROM[k]) + (free[k] ? ' · ' + free[k] + (free[k] === 1 ? ' freies Gebiet' : ' freie Gebiete') + ' in deinem Land' : '') + '</small>';
      s += '<div class="wbox"><div class="whd"><span class="gi">' + icon(k, 20) + '</span>' + d.name + ' <small>' + (k === 'ware' ? 'Macht jede Fabrik, die in keinem Gebiet steht. Bringt direkt Geld' : k === 'lux' ? d.what : '') + '</small></div>';
      if (stock) {
        const cap = g.storeOfGood(h, k), have = st[k] || 0, make = fl[k] || 0, use = k === 'oel' ? g.oilNeed(h).all : fl['u' + k] || 0, net = make - use, P = g.mkP[k], cost = function (r) { return Math.min(r * cap, cap - have) * P * g.buyAt(h); };
        const up = g.supOf(h, k), nd = k === 'oel' ? g.oilNeed(h) : null, run = nd ? nd.all : 0;
        const cell = function (n, v, why) { return '<span class="' + (why || '') + '"><b>' + fmt(v) + '</b>' + n + '</span>'; };
        s += '<div class="gNeed">' + (nd ? cell('Land', nd.base) + cell('Schiffe', nd.ship) + cell('Flugzeuge', nd.air) + (G.WELT.tanks ? cell('Panzer', nd.tank) : '') + cell('pro Flug', G.WELT.oilSortie, 'one') :
          MADE[k].filter(function (e) { return e[1] === 'tank' || !G.isPlane(e[1]) || !g.planeWhy(h, e[1]); }).map(function (e) { const n = needOf(g, h, e[1], e[2]); return cell(e[0], n, have >= n - 1 ? 'yes' : 'no'); }).join('')) + '</div>' +
          (nd ? '<small class="notes">Verbrauch pro Minute. Schiffe im Hafen brauchen fast nichts. Ohne Öl bleiben Schiffe liegen und Flugzeuge am Boden.</small>' : '<small class="notes">So viel ' + d.name + ' steckt in einem Stück. Grün: dein Lager reicht dafür.</small>') +
          '<div class="wbar"><i style="width:' + Math.min(100, 100 * have / cap).toFixed(0) + '%"></i></div>' +
          '<div class="wr"><span>Lager ' + fmt(have) + ' von ' + fmt(cap) + '</span><b class="' + (net < 0 ? 'neg' : 'pos') + '">' + mio(net) + '<small> pro min</small></b><small>' + (nd && up < 0 ? '<b class="neg">Leer: alles steht still</b>' : nd && run > make ? 'Reicht noch ' + clk(have / Math.max(1, run - make) * 60) + ' Minuten, ohne Flüge' : have > cap * 0.98 && make > 0 ? 'Voll: was dazukommt, wird von selbst verkauft' : 'Du machst ' + fmt(make) + ' und brauchst ' + fmt(use)) + '</small></div>' +
          '<div class="gMk"><span>Weltpreis <b class="' + (P > 1.1 ? 'neg' : P < 0.9 ? 'pos' : '') + '">' + Math.round(100 * P) + ' %</b></span>' + curve(g.mkH[k]) + '<span class="wbtns">' +
          [0.1, 0.5].map(function (r) { const c = cost(r); return btn('mkt:' + k + ':' + r, (r < 0.2 ? 'Kaufen' : 'Viel kaufen') + ' <small>' + fmt(rich ? 0 : c) + '</small>', cap - have < cap * 0.01 || (!rich && h.gold < c * 0.2), 'Sofort vom Weltmarkt ins Lager: ' + Math.round(100 * r) + ' % des Platzes'); }).join('') + btn('mkt:' + k + ':-0.5', 'Verkaufen <small>+' + fmt(Math.min(0.5 * cap, have) * P * g.sellAt(h)) + '</small>', have < cap * 0.01, 'Sofort auf dem Weltmarkt') + '</span></div>';
      }
      s += x + (free[k] ? '<div class="wbtns">' + btn('see:' + k, 'Freies Gebiet zeigen') + '</div>' : '') + '</div>';
    }
    return s;
  }
  const PLN = {}; PLN[UT.FIGHTER] = ['recon', 'Holt Flugzeuge herunter, trifft Ziele nahe der Küste und Grenze']; PLN[UT.BOMBER] = ['bomber', 'Bomben auch tief im Land, braucht freien Himmel']; PLN[UT.STEALTH] = ['stealth', 'Die Flugabwehr sieht ihn erst spät']; PLN[UT.CAS] = ['bomber', 'Zwei kreisen 45 Sekunden über der Stelle: treffen Truppen, Panzer und Gräben'];
  const NAME = {}; NAME[UT.FIGHTER] = 'Jäger'; NAME[UT.BOMBER] = 'Bomber'; NAME[UT.STEALTH] = 'Tarnflugzeug'; NAME[UT.CAS] = 'A-10 Warthog';
  // ---------- hangar (27.12.2026, Lenno: which jet stands where, which one flies, moving them) ----------
  const fieldsOf = function (h) { return h.units.filter(G.isField).sort(function (a, b) { return (a.type === UT.WARSHIP) - (b.type === UT.WARSHIP) || a.id - b.id; }); };
  const fieldName = function (h, u) { const sea = u.type === UT.WARSHIP; let n = 0; for (const v of fieldsOf(h)) if ((v.type === UT.WARSHIP) === sea) { n++; if (v === u) break; } return (sea ? 'Träger ' : 'Flugplatz ') + n; };
  const onIt = function (g, u) { let n = u.airOut | 0; if (u.air) for (const k of G.AIR_KINDS) n += u.air[k] | 0; return n; };   // (reads only: airCount would lay the hangar out)
  // one word for a model: «F-15», «B-1B»
  const shortModel = function (g, type, mk) { const l = G.modelLine(type); return l ? G.modelName(l, mk).split(' ')[0] : NAME[type]; };
  // the freight of an airfield (27.12.2026, Lenno: «tie the airfield to the economy, with range and rails»): what it earns,
  // whether the railway feeds it, whom it reaches. Looked up every three seconds only
  const FR = new Map();
  function freight(g, h, u) {
    let e = FR.get(u.id); if (!e || g.ticks < e.t || g.ticks - e.t > 30 || e.lv !== u.level) {
      const r = G.LANG.cargoR * g.S * (g.reach || 1), who = new Map();
      for (const v of g.structAt.values()) { if (!v.built || v.owner === h || !v.owner.alive || v.owner.type === G.PT.BOT || !((v.type === UT.SILO && v.cls === 1) || v.type === UT.CITY)) continue; if ((v.x - u.x) * (v.x - u.x) + (v.y - u.y) * (v.y - u.y) <= r * r && g.canTrade(h, v.owner)) who.set(v.owner.id, v.owner.name); }
      let rail = false; for (const q of g.railAdj ? g.railAdj.get(u.id) || [] : []) if (g.railOpen(h, q)) rail = true;
      FR.set(u.id, e = { t: g.ticks, lv: u.level, rail: rail, who: Array.from(who.values()), gold: 60 * g.goldGuess(h, UT.SILO, 1, u.tile, u.level, u) });
    }
    const n = e.who.length;
    return '<div class="wbox"><div class="whd">' + sv('airfield') + 'Fracht <small>ca. +' + fmt(e.gold) + '/min</small></div><div class="wr"><span>Bahn</span><b class="' + (e.rail ? 'pos' : 'neg') + '">' + (e.rail ? 'verbunden, bringt mehr Fracht' : 'nicht verbunden: bau eine Fabrik in der Nähe') + '</b></div>' +
      '<div class="wr"><span>Verträge möglich mit</span><b>' + (n ? esc(e.who.slice(0, 4).join(', ')) + (n > 4 ? ' und ' + (n - 4) + ' weiteren' : '') : 'niemandem, kein Land in Reichweite') + '</b></div></div>';
  }
  // what planes burn a minute, and what that oil costs today
  const keep = function (g, h, n) { return 'braucht ' + fmt(n) + ' Öl pro Minute (heute ' + fmt(g.oilGold(h, n)) + ' Gold)'; };
  // radar and stealth of a model (G.WAFFEN.eye), as numbers from 0 to 10
  const eye = function (k, m) { const e = G.planeEye(k, m); return e ? ' · Radar ' + e[0] + ' · Tarnung ' + e[1] : ''; };
  function field(g, h, u) {
    const n = onIt(g, u), cap = g.airSlots(u), rich = g.opts.infiniteGold; let rows = '', none = '';
    for (const k of G.AIR_KINDS) {
      const l = g.planesAt(u, k), ln = G.modelLine(k), best = g.bestMk(h, k);
      for (let m = 5; m > 0; m--) if (l[m]) {
        const id = u.id + ':' + k + ':' + m, a = m < best ? g.refitAsk(h, u, k, m) : null;
        rows += '<div class="up">' + shot(ln || (k === UT.CAS ? 'cas' : ''), m, h, k === UT.FIGHTER || k === UT.CAS ? 44 : 56) + '<span><b>' + l[m] + ' × ' + (ln ? G.modelName(ln, m) : NAME[k]) + '</b><br><small>' + (ln ? NAME[k] + ' · ' : '') + 'Reichweite ' + Math.round(g.modelReach(u, k, m)) + ' Felder' + eye(k, m) + ' · ' + keep(g, h, l[m] * g.keepOf(k, m)) + '</small></span><span class="wbtns">' +
          btn('aim:' + id, 'Losschicken', false, PLN[k][1]) + btn('move:' + id + ':1', 'Verlegen', false, 'Einen auf einen anderen Flugplatz') + (l[m] > 1 ? btn('move:' + id + ':' + l[m], 'Alle verlegen') : '') +
          (a ? btn('fit:' + u.id + ':' + k + ':' + m, 'Zu ' + shortModel(g, k, best) + ' machen <small>' + fmt(a.cost) + '</small>', !rich && h.gold < a.cost) : '') + btn('drop:' + id, 'Verkaufen <small>' + fmt(g.planeWorth(k, m)) + '</small>') + '</span></div>';
      }
      if (!g.deckWhy(u, k) && g.planeWhy(h, k)) none += (none ? ', ' : '') + NAME[k];
    }
    let s = '<div class="wbox"><div class="whd">' + sv(u.type === UT.WARSHIP ? 'carrier' : 'airfield') + fieldName(h, u) + ' <small>' + n + ' von ' + cap + ' Plätzen' + (u.airOut ? ', ' + u.airOut + ' in der Luft' : '') + '</small></div>' + (rows || '<small class="notes">Hier steht noch kein Flugzeug.</small>') +
      '<div class="wbtns">' + btn('shop:' + u.id, shop === u.id ? 'Kaufen schliessen' : 'Flugzeug kaufen', shop !== u.id && n >= cap, n >= cap ? 'Kein Platz: Flugplatz ausbauen oder verlegen' : 'Alle erforschten Modelle') + '</div>' + (n >= cap ? '<small class="notes">Voll: ' + (u.type === UT.WARSHIP ? '' : 'Flugplatz ausbauen oder ') + 'Flugzeuge verlegen.</small>' : '') + (shop === u.id ? buyList(g, h, u, n >= cap, none) : '');
    if (n) s += '<div class="wbtns">' + btn('show:' + u.id, 'Auf der Karte zeigen') + (u.airOut ? btn('back:' + u.id, 'Alle umkehren lassen') : '') + ((u.air && u.air[UT.FIGHTER] | 0) + (u.airOut | 0) > 0 ? (u.post >= 0 ? btn('post:' + u.id, 'Patrouille beenden') : '') + (!g.jagd ? '' : btn('calm:' + u.id + ':' + (u.calm ? 0 : 1), u.calm ? 'Abwehr: aus, alle bleiben am Boden' : 'Abwehr: höchstens 2 starten von selbst', false, 'Umschalten')) : '') + '</div>' +
      (u.post >= 0 ? '<small class="notes">' + (!g.jagd ? 'Ein Paar ist auf Patrouille: 1½ Minuten über dem Platz, dann kommt es zurück.' : g.inWar(h) ? 'Ein Paar kreist über dem gewählten Platz.' : 'Der Platz ist gewählt, im Frieden bleiben sie am Boden.') + '</small>' : '');
    return s + '</div>';
  }
  // every model that is researched, with what it costs, what it costs a minute and what it is good for: a cheap one can be the
  // better one (27.12.2026, Lenno)
  let shop = 0;
  const GOOD = {};
  GOOD[UT.FIGHTER] = G.JAGD ? ['Billig. Reicht gegen Bomber und Raketen', 'Billig und der wendigste im Luftkampf, fliegt nicht weit', 'Der Jagdbomber: fliegt weit, trägt am meisten Bomben, trifft auch tief im Land', 'Holt den Himmel leer, trägt wenig Bomben', 'Der beste in allem, sehr teuer'] :
    ['Billig: Schiffe und Ziele nahe der Grenze', 'Billig, fliegt etwas weiter', 'Der Jagdbomber: trägt am meisten, trifft auch tief im Land', 'Getarnt: die Flugabwehr sieht ihn erst nah, trägt wenig', 'Fliegt am weitesten, getarnt, das beste Radar, sehr teuer'];
  GOOD[UT.BOMBER] = ['Billige Bomben auf Truppen und Gebäude', 'Fliegt am weitesten', 'Schnell, trägt viel', 'Trägt am meisten, Störsender gegen Flugabwehr'];
  GOOD[UT.STEALTH] = ['Kleiner Tarnjet: wenige Bomben, kommt an der Flugabwehr vorbei', 'Für die tiefsten Ziele: weit, viele Bomben, fast unsichtbar', 'Wie der B-2, trägt auch eine Atombombe'];
  GOOD[UT.CAS] = ['Kreist über der Front: trifft Truppen, Panzer und Gräben. Kanonen holen ihn herunter'];
  function buyList(g, h, u, full, none) {
    let s = ''; const rich = g.opts.infiniteGold;
    for (const k of G.AIR_KINDS) {
      if (g.deckWhy(u, k) || g.planeWhy(h, k)) continue;
      const ln = G.modelLine(k); for (let m = ln ? g.bestMk(h, k) : 1; m > 0; m--) {
        const c = G.withModel(m, function () { return g.ecoCost(h, k); }), mt = G.withModel(m, function () { return plusMat(g, h, g.ecoBase(h, k), g.matOf(k)); });
        s += '<div class="up">' + shot(ln || (k === UT.CAS ? 'cas' : ''), m, h, k === UT.FIGHTER || k === UT.CAS ? 44 : 56) + '<span><b>' + (ln ? G.modelName(ln, m) : NAME[k]) + '</b><br><small>' + GOOD[k][m - 1] + '<br>Reichweite ' + Math.round(g.modelReach(u, k, m)) + eye(k, m) + ' · ' + keep(g, h, g.keepOf(k, m)) + '</small></span><span class="wbtns">' + btn('buy:' + u.id + ':' + k + ':' + m, 'Kaufen <small>' + fmt(c) + mt + '</small>', full || (!rich && h.gold < c), full ? 'Kein Platz' : '') + '</span></div>';
      }
    }
    return s + (u.type === UT.WARSHIP ? '<small class="notes">Bomber passen erst mit «Katapult» (Forschung «Trägerdeck») auf den Träger, die A-10 nie.</small>' : none ? '<small class="notes">Braucht noch Forschung: ' + none + '</small>' : '');
  }
  function hangar(g, h) {
    const fs = fieldsOf(h); let s = '';
    if (moving) {
      const from = fs.find(function (u) { return u.id === moving[0]; }), l = [];
      if (!from || !g.planesAt(from, moving[1])[moving[2]]) moving = null;
      else {
        for (const u of fs) if (u !== from) { const big = g.deckWhy(u, moving[1]), no = big || g.moveWhy(from, u, moving[1], moving[2]), free = no ? 0 : g.airSlots(u) - onIt(g, u); l.push(btn('to:' + u.id, fieldName(h, u) + ' <small>' + (big ? big : no ? 'zu weit weg' : free > 0 ? free + ' frei' : 'voll') + ', ' + Math.round(Math.hypot(u.x - from.x, u.y - from.y)) + ' Felder weg</small>', free <= 0)); }
        for (const id of new Set(Array.from(h.allies.keys()).concat(g.deals.filter(function (d) { return d.a === h.id || d.b === h.id; }).map(function (d) { return d.a === h.id ? d.b : d.a; })))) { const q = g.players[id]; if (q && !g.sendWhy(h, q)) l.push(btn('give:' + q.id, esc(q.name) + ' <small>schenken</small>')); }
        s += '<div class="wbox"><div class="whd">' + moving[3] + ' × ' + shortModel(g, moving[1], moving[2]) + ' von ' + fieldName(h, from) + ' verlegen nach …</div><div class="wbtns">' + (fs.length > 1 ? btn('mapto', 'Auf der Karte wählen') : '') + (l.join('') || '<small class="notes">Du hast keinen anderen Flugplatz und keinen Verbündeten.</small>') + btn('stay', 'Abbrechen') + '</div></div>';
      }
    }
    return s + '<small class="notes">Jedes Flugzeug steht auf einem Flugplatz, und seine Reichweite zählt ab dort. «Losschicken», dann das Ziel auf der Karte antippen.</small>' +
      (fs.length ? fs.slice(0, 30).map(function (u) { return field(g, h, u); }).join('') : '<p class="notes">Du hast noch keinen Flugplatz. Bau einen: Bauleiste, Gruppe «Flugzeuge». Er hat ' + G.WELT.slots + ' Plätze pro Stufe.</p>');
  }
  let moving = null;   // [field, kind, model, how many]: where to?
  function armee(g, h) {
    const T = G.WELT, tk = Math.round((h.tank || 0) * 10) / 10, room = g.tankRoom(h), c = g.ecoPrice(h, T.tank * G.mkCost(g.bestMk(h, 'tank'), 'tank', 0, g.late()), 'stahl'), w = count(h, UT.WARSHIP)[0], rich = g.opts.infiniteGold;
    let s = '';
    if (T.tanks) s += '<div class="wbox"><div class="whd">' + sv('troops') + 'Panzer: ' + G.modelName('panzer', tk >= 1 ? g.tankMk(h) : g.bestMk(h, 'tank')) + ' <small>' + tk + ' von ' + room + '</small></div><small class="notes">Fahren in jedem Angriff mit: weniger Verluste, schneller vorwärts. Auch bei der Abwehr. Ein Panzer reicht für ' + G.fmtTroops(T.tankPer) + ' Truppen. Brauchen Öl.</small><div class="wbtns">' +
      [1, 5, 10].map(function (n) { return btn('tank:' + n, '+' + n + ' <small>' + fmt(c * n) + plusMat(g, h, n * T.tank * G.mkCost(g.bestMk(h, 'tank'), 'tank', 0, g.late()), 'stahl') + '</small>', !h.cnt[UT.FACTORY] || tk + 1 > room || (!rich && h.gold < c)); }).join('') + '</div>' + (tk >= 1 ? '<div class="wbtns">' + refitBtn(g, h, null, 'tank') + '</div>' : '') + (h.cnt[UT.FACTORY] ? '' : '<small class="notes">Dafür brauchst du eine Fabrik.</small>') + '</div>';
    s += '<div class="wbox"><div class="whd">' + sv('warship') + 'Flotte <small>' + w + ' Schiffe, ' + Math.max(0, g.berths(h)) + ' Liegeplätze frei</small></div><small class="notes">Jede Hafenstufe hat ' + T.berth + ' Liegeplätze.</small></div>' + dock(g, h, null);
    s += '<div class="wbtns">' + btn('page:hangar', 'Flugzeuge: Hangar öffnen') + '</div>';
    return s;
  }
  const clk = function (n) { n = Math.max(0, Math.ceil(n)); return Math.floor(n / 60) + ':' + ('0' + n % 60).slice(-2); };
  // the picture of a plane's model (src/06p_rework.js)
  const shot = function (line, mk, h, w) { return line && G.Rework && G.Rework.on && G.Rework.pic ? G.Rework.pic(line, mk, h, w) : ''; };
  const btn0 = function (act, text, off, cls) { return '<button type="button" class="wb ' + (cls || '') + '" data-act="' + act + '"' + (off ? ' disabled' : '') + '>' + text + '</button>'; };
  // refit: one button for all of a kind on this field, this ship or the tanks
  function refitBtn(g, h, u, type) {
    const a = g.refitAsk(h, u, type); if (!a) return '';
    return btn('fit:' + (u ? u.id : 0) + ':' + (type || 0), G.refitName(a) + ' <small>' + fmt(a.cost) + plusMat(g, h, a.base, a.mat) + '</small>', !g.opts.infiniteGold && h.gold < a.cost);
  }
  // The own ships that could be better: newer model, or missiles for an old submarine. In the port at once, at sea it sails home
  function dock(g, h, port) {
    const r = G.STUFEN.yard * g.S * (g.reach || 1); let l = '', n = 0, more = 0, sum = 0;
    for (const u of h.units) {
      if (u.type !== UT.WARSHIP || u.cls > 3 || (port && Math.hypot(u.x - port.x, u.y - port.y) > r)) continue;
      const a = g.refitAsk(h, u); if (!a) continue;
      sum += a.cost; if (++n > 8) { more++; continue; }
      const cls = u.cls || 0, near = g.nearYard(h, u);
      l += '<div class="up">' + shot(G.modelLine(UT.WARSHIP, cls), u.mk, h, 40) + '<span><b>' + G.modelName(G.modelLine(UT.WARSHIP, cls), u.mk) + '</b><br><small>' + G.shipName(u) + (u.toFit !== undefined ? ', fährt zum Umrüsten heim' : near ? ', im Hafen' : ', auf See: fährt dafür heim') + '</small></span><span class="wbtns">' + (u.toFit !== undefined ? '' : refitBtn(g, h, u)) + '</span></div>';
    }
    if (!n) return '';
    return '<div class="wbox"><div class="whd">' + sv('warship') + (port ? 'Schiffe in diesem Hafen' : 'Schiffe umrüsten') + ' <small>' + n + (n === 1 ? ' Schiff geht' : ' Schiffe gehen') + ' besser</small></div>' + l + (more ? '<small class="notes">und ' + more + ' weitere</small>' : '') + (n > 1 && !port ? '<div class="wbtns">' + btn('fitall', 'Alle umrüsten <small>' + fmt(sum) + '</small>', !g.opts.infiniteGold && h.gold < sum) + '</div>' : '') + '</div>';
  }
  // The panel of a selected warship: what it is, what is on board, and what a visit to the port would bring
  const BOARD = { luft: 'Flugabwehr-Raketen', jagd: 'U-Jagd', land: 'Landziel-Raketen', cru: 'Marschflugkörper', atom: 'Atomraketen' };
  let shipOn = 0;
  // the nearest field that has a jet for carrier c and is in reach: [field, model]
  function loadFrom(g, h, c) {
    let best = null, bd = 1e9;
    for (const f of h.units) if (f !== c && G.isField(f) && f.type === UT.SILO) { const l = g.planesAt(f, UT.FIGHTER); for (let m = 5; m > 0; m--) if (l[m] && !g.moveWhy(f, c, UT.FIGHTER, m)) { const d = Math.hypot(f.x - c.x, f.y - c.y); if (d < bd) { bd = d; best = [f, m]; } break; } }
    return best;
  }
  // what a ship goes for by itself in war: a switch for each (src/04o_flotte.js)
  const PREY = [['boat', 'Transporter', 'boat'], ['war', 'Kriegsschiffe', 'warship'], ['trade', 'Handelsschiffe', 'gold'], ['coast', 'Küste', 'cruise']];
  function preyRow(g, u, act, B) {
    const can = g.preyCan(u), on = g.preyOn(u); if (!can) return '';
    return '<div class="shP"><small>Greift im Krieg von selbst an</small>' + PREY.filter(function (e) { return can & G.PREY[e[0]]; }).map(function (e) {
      const b = G.PREY[e[0]], y = on & b, t = G.ui.svg(e[2], 15) + e[1], tip = e[0] === 'coast' ? 'Beschiesst Gebäude in Reichweite, jeder Schuss kostet ' + fmt(G.WAFFEN.land.cost) : '';
      return B ? B(act + b + ':' + (y ? 0 : 1), t, { cls: y ? 'on' : 'off', tip: tip }) : '<button type="button" class="' + (y ? 'on' : 'off') + '" aria-pressed="' + !!y + '" title="' + tip + '" data-act="' + act + b + ':' + (y ? 0 : 1) + '">' + t + '</button>';
    }).join('') + '</div>';
  }
  // the card of a right click on an own ship (src/07k_menu.js)
  function shipMenu(g, h, u, B) {
    const cls = u.cls || 0, a = g.refitAsk(h, u), near = g.nearYard(h, u), hp = Math.round(100 * u.hp / g.shipFull(u)), f = function (n) { return Math.round(n); };
    let s = '<small class="rmNo">' + hp + ' % · ' + esc(G.ui.fleetDoing(u)) + '</small><div class="rmNum"><span>sieht <b>' + f(g.shipEye(u)) + '</b></span>' + (G.SHIP_CLASS[cls].range ? '<span>' + (cls === 2 ? 'Torpedos' : 'schiesst') + ' <b>' + f(g.gunR(u)) + '</b></span>' : '') + (g.fitHas(u, 'land') ? '<span>aufs Land <b>' + f(g.landR(u)) + '</b></span>' : '') + (cls === 2 ? '<span>gehört ab <b>' + f(g.heardR(u)) + '</b></span>' : '') + '</div>' + preyRow(g, u, 'prey:', B);
    s += '<div class="rmFoot">' + (u.toFit !== undefined ? '<small class="rmNo">Fährt zum Umrüsten in den Hafen</small>' : a ? B('refit', G.refitName(a) + ' · ' + fmt(a.cost) + (near ? '' : ' · fährt dafür heim'), { off: !g.opts.infiniteGold && h.gold < a.cost, cls: 'go' }) : '') + (cls === 3 ? B('eco:hangar', 'Flugzeuge') : '') + B('home', 'In den Hafen') + B('sel', 'Auswählen') + '</div>';
    return s;
  }
  function ship(g, view) {
    let el = $('weShip'); const h = g.human, id = g.eco && h && h.alive && g.phase === 'play' && view.shipSel >= 0 ? view.shipSel : -1; let u = null;
    if (id >= 0) for (const v of h.units) if (v.id === id && v.active) u = v;
    if (!u) { if (el && !el.hidden) { el.hidden = true; el.dataset.html = ''; } if (shipOn) { shipOn = 0; document.body.classList.remove('shipOn'); } return; }
    css();
    if (!el) {
      el = document.createElement('div'); el.id = 'weShip'; el.className = 'panel'; $('mkBar').parentNode.insertBefore(el, $('mkBar'));
      el.addEventListener('click', function (e) {
        const b = e.target.closest('button'); if (!b || b.disabled) return; const a = b.dataset.act.split(':'), me = G.ui.view.shipSel; G.ui.snd('tap');
        if (a[0] === 'mk') order({ k: 'refit', s: me, u: 0, say: a[1] ? 'Wird umgerüstet' : 'Fährt in den Hafen und rüstet um' });
        else if (a[0] === 'home') order({ k: 'dock', s: me, t: -1, say: 'Läuft in den Hafen ein' });
        else if (a[0] === 'deck') open('hangar');
        else if (a[0] === 'load') { const g2 = G.ui.game, c2 = g2.human.units.find(function (v) { return v.id === me; }), f = c2 && loadFrom(g2, g2.human, c2); if (f) order({ k: 'pmove', s: f[0].id, u: UT.FIGHTER, m: f[1], n: 1, to: me, say: G.modelName('jaeger', f[1]) + ' fliegt von ' + fieldName(g2.human, f[0]) + ' zum Träger' }); }
        else if (a[0] === 'prey') order({ k: 'prey', l: [me], b: +a[1], y: +a[2] });
        else if (a[0] === 'x') G.ui.view.shipSel = -1;
        setTimeout(function () { if (G.ui.game) ship(G.ui.game, G.ui.view); }, 200);
      });
    }
    const cls = u.cls || 0, ln = G.modelLine(UT.WARSHIP, cls), hp = Math.max(0, Math.min(100, Math.round(100 * u.hp / g.shipFull(u)))), near = g.nearYard(h, u), rich = g.opts.infiniteGold, C = G.SHIP_CLASS[cls];
    let s = '<div class="shHd">' + shot(ln, u.mk, h, 56) + '<span><b>' + (ln ? G.modelName(ln, u.mk) : C.name) + '</b><small>' + G.shipName(u) + ' · ' + hp + ' % · ' + esc(G.ui.fleetDoing(u)) + '</small></span><button type="button" class="tx" data-act="x" aria-label="Schliessen">' + G.ui.svg('close', 15) + '</button></div>';
    if (u.toFit !== undefined) s += '<p class="shGo">' + sv('port') + 'Fährt in den Hafen und wird dort umgerüstet</p>';
    if (cls < 3) {
      const has = Object.keys(BOARD).filter(function (k) { return g.fitHas(u, k); }).map(function (k) { return BOARD[k]; });
      s += '<p class="notes">An Bord: ' + [cls === 2 ? 'Torpedos' : u.fit === 'luft' ? 'Geschütz und Maschinengewehre' : 'Geschütze'].concat(has).join(', ') + '</p>';
      if (cls === 0 && u.fit !== 'luft' && has.length < 2) s += '<p class="notes"><small>Mehr mit Forschung: ' + (has.indexOf(BOARD.jagd) < 0 ? 'U-Jagd' : '') + (has.length ? '' : ', ') + (has.indexOf(BOARD.land) < 0 ? 'Angriff aufs Land' : '') + '</small></p>';
    }
    if (cls === 3) {   // what stands on its deck
      const on = []; for (const k of G.AIR_KINDS) { const l = g.planesAt(u, k), n2 = G.modelLine(k); for (let m = 5; m > 0; m--) if (l[m]) on.push(l[m] + ' × ' + (n2 ? G.modelName(n2, m) : NAME[k])); }
      s += '<p class="notes">Deck, ' + onIt(g, u) + ' von ' + g.airSlots(u) + ' Plätzen: ' + (on.join(', ') || 'noch leer') + (u.airOut ? ', ' + u.airOut + ' unterwegs' : '') + '</p>';
    }
    s += preyRow(g, u, 'prey:');
    const a = g.refitAsk(h, u); s += '<div class="shB">' + (cls === 3 ? '<button type="button" data-act="deck">' + G.ui.svg('airfield', 16) + 'Flugzeuge</button><button type="button" data-act="load"' + (onIt(g, u) >= g.airSlots(u) || !loadFrom(g, h, u) ? ' disabled' : '') + '>' + G.ui.svg('jet', 16) + 'Jet herholen</button>' : '') + (a && u.toFit === undefined ? '<button type="button" data-act="mk:' + (near ? '1' : '') + '"' + (!rich && h.gold < a.cost ? ' disabled' : '') + '>' + G.refitName(a) + ' <small>' + fmt(a.cost) + (near ? '' : ', fährt dafür heim') + '</small></button>' : '') + '<button type="button" data-act="home">' + G.ui.svg('port', 16) + 'In den Hafen</button></div>';
    G.ui.put(el, s);
    el.hidden = false; if (!shipOn) { shipOn = 1; document.body.classList.add('shipOn'); }
  }
  // the card of a factory: what it makes, and how
  function works(g, h, u) {
    const S = G.STUFEN, now = g.prodOf(u), list = (u.site >= 0 ? ['raw'] : []).concat(G.PRODS.filter(function (k) { return k !== 'elek'; })), val = {}, lk = 0; let best = '', bv = 0;
    for (const k of list) {
      if (k === 'raw') { const keep = u.prod; u.prod = 'raw'; val.raw = g.ecoGuess(h, UT.FACTORY, 0, u.tile, u.level, u) * 60 / (g.railTargets(u).length ? 1 : G.WELT.noRail); u.prod = keep; } else val[k] = g.prodNet(h, k, u.level, u.opt, lk);
      if (k !== 'panzer' && val[k] > bv) { bv = val[k]; best = k; }
    }
    let s = '<h3>Was stellt diese Fabrik her?</h3><div class="wpick">';
    for (const k of list) {
      const raw = k === 'raw', d = raw ? G.GOOD[g.map.sites[u.site].good] : G.PROD[k], off = !raw && k !== 'ware' && u.level < S.prodLv;
      const pl = k === 'panzer' ? 'alle ' + clk(G.WELT.tank * G.mkCost(g.tankMk(h), 'tank', 0, g.late()) * 0.8 / Math.max(1, g.prodPlan(h, k, u.level, u.opt, g.fabMul(h) * g.railMul(h)).out) * 60) + ' einer' : '+' + fmt(val[k]) + '/min';
      s += '<button type="button" class="wp" data-act="we:prod:' + u.id + ':' + k + '" aria-pressed="' + (now === k) + '"' + (off ? ' disabled' : '') + '><span class="gi">' + icon(raw ? g.map.sites[u.site].good : k, 24) + '</span><b>' + (raw ? d.name : G.GOOD[k].name) + '</b><em>' + (off ? 'ab Stufe ' + S.prodLv : pl) + '</em><small>' +
        (raw ? 'aus dem Gebiet ' + '★'.repeat(g.map.sites[u.site].rich) : d.what) + '</small>' + (best === k && !off ? '<u>lohnt sich</u>' : '') + '</button>';
    }
    s += '</div>';
    if (now !== 'raw') s += '<div class="wbtns">' + (u.level < S.opt ? '<small class="notes">Ab Stufe ' + S.opt + ' kannst du die Fabrik ausrichten: mehr herstellen oder Material sparen.</small>' :
      [['', 'Normal'], ['band', 'Fliessband <small>25 % mehr, auch mehr Material</small>'], ['spar', 'Sparsam <small>45 % weniger Material</small>']].map(function (o) { return btn('opt:' + u.id + ':' + o[0], o[1]).replace('<button', '<button aria-pressed="' + ((u.opt || '') === o[0]) + '"'); }).join('')) + '</div>';
    return s + '<small class="notes">Ab Stufe ' + S.fine[0] + ' und ' + S.fine[1] + ' arbeitet die Fabrik besser.</small>' + (now === 'elek' ? '<div class="wbtns">' + btn('open:chips', 'Arbeitet für die Seite «Chips»') + '</div>' : '');
  }
  const VIEW = { fin: fin, gut: gut, handel: function (g, h) { return G.Handel.page(g, h); }, armee: armee, hangar: hangar, krieg: function (g, h) { return G.Krieg.page(g, h); }, chips: function (g, h) { return G.Handel.chips(g, h); } };
  function html(g) {
    if (page === 'chips' && !g.chips()) page = 'fin';
    return '<div id="weCard"><button type="button" class="tx" data-act="close" aria-label="Schliessen">' + G.ui.svg('close', 18) + '</button><div class="wtabs">' + pagesOf(g).map(function (p) {
      return '<button type="button" data-act="we:page:' + p[0] + '" aria-pressed="' + (page === p[0]) + '">' + (p[0] === 'chips' ? '<span class="gi">' + icon('elek', 13) + '</span>' : G.ui.svg(p[2], 16)) + p[1] + '</button>'; }).join('') + '</div>' + VIEW[page](g, g.human) + '</div>';
  }
  let shown = '';
  const morph = function (a, b) { G.ui.morph(a, b); };
  function open(p) { const g = G.ui.game; if (!g || !g.eco || !g.human.alive) return; css(); if (p) page = p; moving = null; shown = html(g); G.ui.openModal(shown, 'welt'); }
  function refresh(now) {
    const g = G.ui.game; if (G.ui.modalKind !== 'welt' || !g) return;
    const s = html(g); if (s === shown) return;
    shown = s; const t = document.createElement('div'); t.innerHTML = s; morph($('modalCard'), t);
  }
  let down = false;   // a finger or button is down: no redraw under it
  document.addEventListener('pointerdown', function () { down = true; }, true);
  for (const k of ['pointerup', 'pointercancel']) document.addEventListener(k, function () { setTimeout(function () { down = false; }, 60); }, true);
  document.addEventListener('change', function (e) { if (e.target.dataset && e.target.dataset.auto) { order({ k: 'mkt', g: 'auto', r: e.target.checked ? 1 : 0, say: e.target.checked ? 'Was fehlt, wird gekauft' : 'Du kaufst selbst ein' }); soon(); } });
  const soon = function () { setTimeout(function () { refresh(true); }, 160); };
  function act(what) {
    const a = what.split(':'), g = G.ui.game; if (!g) return;
    if (G.Handel.act(a, order)) { refresh(true); return; }
    if (a[1] === 'mkt') { order({ k: 'mkt', g: a[2], r: +a[3], say: G.goodName(a[2]) + (+a[3] > 0 ? ' gekauft' : ' verkauft') }); soon(); return; }
    switch (a[1]) {
      case 'dig': G.ui.closeModal(); G.Krieg.tool(true); return;
      case 'line': order({ k: 'grl', q: +a[2], say: 'Die Grenze wird gesichert' }); break;
      case 'page': page = a[2]; moving = null; refresh(true); $('modalCard').scrollTop = 0; return;
      case 'see': { const s = g.map.sites.find(function (x) { return x.good === a[2] && g.owner[x.t] === g.human.id && !(g.siteLv[x.id] > 0); }); if (s) { G.ui.closeModal(); G.ui.view.flyTo(s.x, s.y, Math.max(G.ui.view.cam.z, 3)); } return; }
      case 'yes': case 'no': order({ k: 'dealans', id: +a[2], y: a[1] === 'yes' ? 1 : 0 }); break;
      case 'end': order({ k: 'dealend', id: +a[2] }); break;
      case 'buy': order({ k: 'pbuy', s: +a[2], u: +a[3], m: +a[4] || 0 }); break;
      case 'shop': shop = shop === +a[2] ? 0 : +a[2]; refresh(true); return;
      case 'drop': order({ k: 'pmove', s: +a[2], u: +a[3], m: +a[4] }); break;
      case 'show': { const u = g.human.units.find(function (v) { return v.id === +a[2]; }); if (u) { G.ui.closeModal(); if (G.ui.closeSheet) G.ui.closeSheet(); G.ui.view.flyTo(u.x, u.y, Math.max(G.ui.view.cam.z, 4)); } return; }
      case 'mapto': if (moving) { G.ui.pickField({ s: moving[0], u: moving[1], m: moving[2], n: moving[3] }); moving = null; } return;
      case 'move': { const m = [+a[2], +a[3], +a[4], +a[5]]; open('hangar'); moving = m; refresh(true); $('modalCard').scrollTop = 0; return; }
      case 'to': if (moving) order({ k: 'pmove', s: moving[0], u: moving[1], m: moving[2], n: moving[3], to: +a[2] }); moving = null; break;
      case 'give': if (moving) order({ k: 'pmove', s: moving[0], u: moving[1], m: moving[2], n: moving[3], p: +a[2] }); moving = null; break;
      case 'stay': moving = null; refresh(true); return;
      case 'tank': order({ k: 'tank', n: +a[2] }); break;
      case 'fitall': for (const u of g.human.units) if (u.type === UT.WARSHIP && u.toFit === undefined && g.refitAsk(g.human, u)) order({ k: 'refit', s: u.id, u: 0 }); break;
      case 'back': order({ k: 'back', s: +a[2], say: 'Alle kehren um' }); break;
      case 'post': order({ k: 'luft', s: +a[2], t: -1 }); break;
      case 'aim': G.ui.pickTool(+a[3], +a[2], +a[4]); return;
      case 'calm': order({ k: 'calm', s: +a[2], y: +a[3] }); break;
      case 'take': order({ k: 'take', s: +a[2], say: 'Kanone eingesammelt: stell sie neu auf' }); G.ui.closeModal(); if (G.ui.closeSheet) G.ui.closeSheet(); return;
      case 'fit': order({ k: 'refit', s: +a[2], u: a[3] === 'tank' ? 'tank' : +a[3], m: +a[4] || undefined }); break;
      case 'prod': order({ k: 'prod', s: +a[2], g: a[3] }); break;
      case 'opt': order({ k: 'prod', s: +a[2], g: '', o: a[3] }); break;
      case 'open': if (a[3]) G.Handel.pick(+a[3]); open(a[2]); return;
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
  // an air defence, a gun or a radar: what is in the magazine, and which planes it sees (src/04m_luft.js)
  function flak(g, h, u) {
    let s = ''; const c = u.cls || 0;
    if (c !== 2) {
      const m = g.magMax(u), a = Math.floor(g.ammo(u)), dry = g.isDry(u), ev = g.magEvery(u) / 10, w = c === 3 ? 'Feuerstösse' : 'Raketen';
      s += '<div class="whd">' + sv(c === 1 ? 'abm' : 'sam') + 'Magazin <small>' + a + ' von ' + m + ' ' + w + '</small></div><div class="mag' + (dry ? ' dry' : '') + '"><i style="width:' + Math.round(100 * a / Math.max(1, m)) + '%"></i></div><small class="notes">' +
        (dry ? 'Leer geschossen, wieder bereit in ' + Math.ceil((u.dryT - g.ticks) / 10) + ' s. ' : '') + (a < m ? 'Lädt alle ' + (Math.round(ev * 10) / 10).toLocaleString('de-CH') + ' s eine nach, voll in ' + Math.ceil((m - g.ammo(u)) * ev) + ' s.' : 'Voll geladen.') + '</small>';
    }
    // the die it rolls at everything that flies into its circle, once (hitOdds)
    const by = { rad: c === 2 ? 1 : u.rad, owner: h, level: c === 2 ? 10 : u.level, cls: c === 2 ? 0 : c }, l = [];
    if (c === 1) for (const t of [UT.ATOM, UT.HYDRO, UT.WARHEAD]) { if (g.samCan(u, t)) l.push([G.ui.plain(t), g.hitOdds(by, t, null)]); }
    else {
      l.push(['Marschflugkörper', g.hitOdds(by, UT.CRUISE, null)]);
      for (const k of G.AIR_KINDS) { const ln = G.modelLine(k); if (!ln) { const q = g.hitOdds(by, k, null); if (q) l.push([k === UT.CAS ? 'A-10' : G.ui.plain(k), q]); continue; } for (let i = 1; i < 6; i++) { const nm = G.modelName(ln, i), q = g.hitOdds(by, k, null, { mk: i }); if (q && nm && !l.some(function (e) { return e[0] === nm; })) l.push([nm, q]); } }
    }
    s += '<div class="whd">' + sv('target') + (c === 2 ? 'Flugabwehr Stufe 10 in diesem Kreis trifft' : 'Trifft, was in den Kreis fliegt') + '</div><div class="odds">' + l.map(function (e) { return '<span class="' + (e[1] >= 0.4 ? 'ok' : e[1] >= 0.15 ? 'mid' : 'no') + '">' + e[0] + ' <b>' + Math.round(100 * e[1]) + ' %</b></span>'; }).join('') + '</div><small class="notes">' + (c === 1 ? '' : (by.rad ? 'Mit Radar. ' : 'Kein Radar in der Nähe: stell eines daneben, dann trifft sie Tarnflugzeuge besser. ')) + 'Mehrere nebeneinander schützen einen Ort viel besser: jede bekommt einen Versuch.</small>';
    return '<div class="wbox">' + s + '</div>';
  }
  // how well this place is guarded now: the chance to stop one of each before it hits (Game.guardAt)
  function guarded(g, h, u) {
    const l = [['Marschflugkörper', UT.CRUISE, 1], ['Bomber', UT.BOMBER, 1], ['Tarnbomber', UT.STEALTH, 2], ['Atombombe', UT.ATOM, 1]].map(function (e) { const o = g.guardAt(h, u.x, u.y, e[1], null, e[2]); return '<span class="' + (o.stop >= 0.6 ? 'ok' : o.stop >= 0.3 ? 'mid' : 'no') + '">' + e[0] + ' <b>' + Math.round(100 * o.stop) + ' %</b></span>'; });
    return '<div class="wbox"><div class="whd">' + sv('sam') + 'Schutz hier</div><div class="odds">' + l.join('') + '</div></div>';
  }
  function card(g, h, u) { return card1(g, h, u) + (u.built && u.type !== UT.DEFENSE && !(u.type === UT.SAM && u.cls === 3) ? guarded(g, h, u) : ''); }
  function card1(g, h, u) {
    if (G.isField(u)) return (u.type === UT.SILO ? freight(g, h, u) : '') + field(g, h, u) + '<div class="wbtns">' + btn('open:hangar', 'Hangar: alle Flugplätze') + '</div>';
    if (u.type === UT.FACTORY && u.built) return works(g, h, u) + ((h.tank || 0) >= 1 ? '<div class="wbtns">' + refitBtn(g, h, null, 'tank') + '</div>' : '');
    if (u.type === UT.PORT) return dock(g, h, u);
    if (u.type === UT.SAM && u.built) return flak(g, h, u) + (u.cls === 3 ? '<div class="wbtns">' + btn('take:' + u.id, 'Einsammeln und woanders aufstellen') + '</div>' : '');
    if (u.type === UT.SAM && u.cls === 3) return '<div class="wbtns">' + btn('take:' + u.id, 'Einsammeln und woanders aufstellen', !u.built) + '</div>';
    return '';
  }
  G.Welt = { mat: matNow, ship: ship, shipMenu: shipMenu, icon: icon, hud: hud, open: open, act: act, refresh: refresh, draw: draw, card: function (g, h, u) { css(); const s = card(g, h, u); return s ? '<div id="weCard" class="wein">' + s + '</div>' : ''; }, siteLine: siteLine, cargo: cargo, hide: function () { const e = $('weBar'); if (e) e.hidden = true; } };
})(globalThis.G = globalThis.G || {});
