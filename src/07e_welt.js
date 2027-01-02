// «Rework»: economy and war on the screen (doku/welt.md; the rules are in src/04d_welt.js). The bar with the goods at
// the top, the window «Wirtschaft» with its five pages (money, goods, trade, army, equipment), the areas on the map.
// Reads the game (the mirror of the worker) and never changes it; orders go through G.ui.order.
(function (G) {
  'use strict';
  const $ = function (id) { return document.getElementById(id); }, UT = G.UT, PT = G.PT;
  const fmt = function (v) { return G.fmt(v); }, STOCK = ['oel', 'stahl'];   // (chips have their own page, src/07h_handel.js, and stand nowhere else)
  const FONT = '"Barlow Condensed", "Arial Narrow", "Roboto Condensed", sans-serif';
  // Two windows of the same size (1.1.2027, plan 11 package 5): the economy, opened by the bar at the top, and the army with
  // the people and the wars, opened by the troops at the lower left
  const PAGES = [['fin', 'Finanzen', 'gold'], ['gut', 'Güter', 'factory'], ['chips', 'Chips', 'radar'], ['handel', 'Handel', 'port'], ['land', 'Länder', 'ally'], ['krieg', 'Volk und Krieg', 'people', 1], ['armee', 'Flotte', 'warship', 1], ['hangar', 'Hangar', 'airfield', 1]];
  const pagesOf = function (g, p) { const mil = (PAGES.find(function (e) { return e[0] === p; }) || [])[3] || 0; return PAGES.filter(function (e) { return (e[3] || 0) === mil && (e[0] !== 'chips' || g.chips()); }); };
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
  // «Ernster Look»: on its dark plate a good has one light tone (G.Ernst.ink)
  const ink = function (good, col, i) { const c = ernst() && G.Ernst.ink[good]; return c ? c[Math.min(i, c.length - 1)] : col; };
  const icon = function (good, size) {
    return '<svg viewBox="0 0 24 24" width="' + size + '" height="' + size + '" aria-hidden="true">' + signOf(good).map(function (l, i) {
      return '<path d="' + l[1] + '" fill="' + ink(good, l[0], i) + '" stroke="rgba(10,16,24,.55)" stroke-width="1" stroke-linejoin="round" paint-order="stroke"/>'; }).join('') + '</svg>';
  };
  const paths = new Map();
  const drawIcon = function (ctx, good, x, y, s) {
    let ps = paths.get(good);
    if (!ps) { ps = signOf(good).map(function (l) { return [l[0], new Path2D(l[1])]; }); paths.set(good, ps); }
    ctx.save(); ctx.translate(x - s / 2, y - s / 2); ctx.scale(s / 24, s / 24);
    for (let i = 0; i < ps.length; i++) { ctx.fillStyle = ink(good, ps[i][0], i); ctx.fill(ps[i][1]); }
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
      '#weShip{position:absolute;right:8px;top:var(--peekTop,104px);z-index:4;width:min(94vw,330px);padding:10px;max-height:calc(100% - var(--peekTop,104px) - 70px);overflow:auto}#weShip[hidden]{display:none}body.shipOn #peek{display:none}' +
      '#weShip .shHd{display:flex;align-items:center;gap:9px;padding-right:26px}#weShip .shHd b{display:block;font:700 17px var(--display)}#weShip small{color:var(--muted);font:500 12.5px var(--body,inherit)}#weShip .tx{position:absolute;right:4px;top:6px;width:30px;height:30px;border:0;background:none;color:var(--muted);cursor:pointer}' +
      '#weShip .mpic{flex:none;image-rendering:pixelated;border-radius:50%;background:radial-gradient(circle,rgba(150,186,214,.62) 30%,rgba(150,186,214,0) 70%)}#weShip .shT{margin:9px 0 5px;font:700 14px var(--display)}#weShip .shT small{display:block}#weShip .shGo{display:flex;gap:6px;align-items:center;margin:8px 0 0;padding:6px 8px;background:rgba(244,183,64,.16);font-size:13px}' +
      '#weShip .shF{display:flex;align-items:center;gap:9px;width:100%;margin-top:4px;padding:6px 9px;border:1px solid var(--line);background:rgba(255,255,255,.04);color:var(--ink);text-align:left;cursor:pointer}#weShip .shF span{flex:1}#weShip .shF b{display:block;font:700 14.5px var(--display)}#weShip .shF i{font:700 13px var(--display);color:var(--accent)}#weShip .shF:disabled{cursor:default;opacity:.55}#weShip .shF.on{opacity:1;border-color:var(--accent);background:rgba(244,183,64,.14)}#weShip .shF:hover:not(:disabled){background:rgba(255,255,255,.1)}' +
      '.shKs{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:9px}.shK{display:grid;justify-items:center;gap:1px;min-height:74px;padding:6px 3px;border:1px solid var(--line);background:rgba(255,255,255,.05);color:var(--ink);cursor:pointer}.shK b{font:700 14px var(--display)}.shK svg{fill:currentColor}.shK.on{border-color:var(--accent);background:rgba(244,183,64,.2)}.shK:disabled{opacity:.45;cursor:default}' +
      '.shL{display:flex;align-items:center;gap:8px;margin-top:6px;padding:5px 8px;background:rgba(255,255,255,.05);font:500 13px var(--display);color:var(--muted)}.shL b{margin-left:auto;color:var(--ink);font-weight:700}.shL b+small{min-width:58px;text-align:right}.shL span+small{margin-left:auto}' +
      '.shN{display:flex;gap:6px;margin-top:8px}.shN span{flex:1;padding:4px 6px;background:rgba(255,255,255,.05);font:500 12px var(--display);color:var(--muted)}.shN b{display:block;font:700 15px var(--display);color:var(--ink)}.shPip{display:flex;gap:3px;margin:3px 0}.shPip i{width:12px;height:5px;background:rgba(255,255,255,.16)}.shPip i.on{background:#ffd257}' +
      '.shGs{display:grid;gap:4px;margin-top:8px}.shGs button{display:flex;align-items:center;gap:7px;min-height:32px;padding:4px 8px;border:1px solid var(--line);background:rgba(226,84,74,.1);color:var(--ink);text-align:left;cursor:pointer}.shGs b{flex:1;font:700 14px var(--display)}.shGs button.on{border-color:#ff8a78;background:rgba(226,84,74,.32)}.shU{margin-top:8px;border-top:1px solid var(--line)}' +
      '#weShip .shB .go{display:block;background:var(--accent);color:var(--accent-ink)}#weShip .shB .go small{display:block;color:inherit;opacity:.8}#weShip .shB .go:disabled{opacity:.45}#weShip .shB{display:flex;gap:6px;margin-top:8px;flex-wrap:wrap}.shP{display:flex;flex-wrap:wrap;gap:5px;margin-top:8px}.shP small{flex:1 0 100%;font-size:12.5px;color:var(--muted)}.shP button{display:flex;align-items:center;gap:5px;min-height:32px;padding:4px 9px;border:1px solid var(--line);background:rgba(255,255,255,.04);color:var(--muted);font:600 13.5px var(--display);cursor:pointer}.shP button svg{fill:currentColor}#rmenu .shP button.on,.shP button.on{color:#1b1405;background:var(--accent);border-color:var(--accent)}#rmenu .shP button.off,.shP button.off{color:var(--muted)}#weShip .shB button{flex:1;display:flex;align-items:center;justify-content:center;gap:6px;min-height:36px;border:1px solid var(--line);background:rgba(255,255,255,.06);color:var(--ink);font:600 13.5px var(--display);cursor:pointer}#weShip .shB button:disabled{opacity:.5}' +
      '#modalCard:has(>#weCard){width:min(780px,calc(100vw - 24px));max-width:none;height:min(660px,calc(100dvh - 28px));padding:0 16px 20px;scrollbar-gutter:stable}#weCard{position:relative}#weCard .wtabs{position:sticky;top:0;z-index:3;display:flex;gap:4px;margin:0 -16px 12px;padding:12px 52px 10px 16px;flex-wrap:wrap;background:#1a2436;border-bottom:1px solid var(--line)}#weCard .wtabs button{display:flex;align-items:center;gap:6px;height:38px;padding:0 12px;border:1px solid var(--line);border-radius:9px;background:none;color:var(--ink);font:600 14px var(--display);cursor:pointer}' +
      '#weCard .wtabs button[aria-pressed=true]{background:var(--accent);color:#1b1405;border-color:transparent}#weCard .wtabs svg{fill:currentColor}' +
      '#weCard .big{font:700 30px var(--display);color:var(--accent);margin:4px 0 8px}#weCard .big small{font-size:14px;color:var(--muted)}' +
      '#weCard h3{margin:14px 0 4px;font:600 13px var(--display);letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}' +
      '#weCard .wr{display:grid;grid-template-columns:1fr auto;gap:0 10px;align-items:center;padding:7px 0;border-bottom:1px solid var(--line)}#weCard .wr>span{display:flex;align-items:center;gap:8px}#weCard .wr b{font:700 16px var(--display)}' +
      '#weCard .wr small{grid-column:1/-1;color:var(--muted);font-size:12.5px}#weCard .pos{color:#63d391}#weCard .neg{color:#ff8a80}#weCard .wbtns{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}' +
      '#weCard .wb{display:inline-flex;align-items:center;gap:6px;min-height:36px;padding:4px 11px;border:1px solid var(--line);border-radius:9px;background:rgba(255,255,255,.05);color:var(--ink);font:600 13.5px var(--display);cursor:pointer}#weCard .wb:hover:not(:disabled){background:rgba(255,255,255,.12)}#weCard .wb:disabled{opacity:.45;cursor:default}' +
      '#weCard .wb small{color:var(--muted);font-size:12px}#weCard .wbox{padding:9px 11px;margin:8px 0;border:1px solid var(--line);border-radius:10px}#weCard .whd{display:flex;align-items:center;gap:8px;font:700 16px var(--display)}#weCard .whd small{color:var(--muted);font:600 13px var(--display)}' +
      '#weCard .wbar{height:7px;border-radius:4px;background:rgba(255,255,255,.12);overflow:hidden;margin:6px 0}#weCard .wbar i{display:block;height:100%;background:var(--accent)}#weCard .gi{display:inline-flex;padding:2px;border-radius:50%;background:#f6f1e4}' +
      '#weCard .mag{height:10px;border-radius:5px;background:rgba(255,255,255,.12);overflow:hidden;margin:6px 0}#weCard .mag i{display:block;height:100%;background:#7fd0ff}#weCard .mag.dry i{background:#ff6b5e}#weCard .odds{display:flex;flex-wrap:wrap;gap:4px;margin:6px 0}#weCard .odds span{border:1px solid var(--line);padding:3px 7px;font-size:13px}#weCard .odds .ok b{color:#7fd6a0}#weCard .odds .mid b{color:#ffd166}#weCard .odds .no b{color:#ff9a80}#weCard .mag+.notes{display:block;margin-bottom:10px}' +
      '#weCard .up{padding:7px 0;border-top:1px solid var(--line);display:grid;grid-template-columns:1fr auto;gap:2px 10px;align-items:center}#weCard .up small{color:var(--muted)}#weCard .tx{position:sticky;float:right;top:12px;z-index:4;width:32px;height:38px;margin:0 -6px -38px 0;border:0;background:none;color:var(--muted);cursor:pointer}' +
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
      '#weCard .gFour{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:8px 0 6px}#weCard .gFour span{padding:6px 10px;border:1px solid var(--line);border-radius:9px;line-height:1.25}#weCard .gFour small{display:block;color:var(--muted);font-size:12px}#weCard .gFour b{font:700 18px var(--display)}#weCard .gFour .pos b,#weCard .gFour .good b{color:#6fdc9c}#weCard .gFour .neg b{color:#f2b36b}#weCard .gFour .bad{border-color:#ff7a6b;background:rgba(255,90,70,.12)}#weCard .gFour .bad b{color:#ff9a8c}' +
      '#weCard .gLn{display:flex;flex-wrap:wrap;gap:2px 16px;margin:5px 0;font-size:13px;color:var(--muted)}#weCard .gOns{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}#weCard .gOn{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border:1px solid var(--accent);border-radius:99px;background:rgba(244,183,64,.1);color:var(--ink);font:600 13px var(--body)}#weCard .gOn small{color:var(--muted);font-weight:500}#weCard .gPr{white-space:nowrap}' +
      '#weCard .gOt{margin-top:8px;border-top:1px solid var(--line);padding-top:5px}#weCard .gOt>*{display:grid;grid-template-columns:1.5fr .6fr .6fr 1.5fr;gap:8px;width:100%;align-items:center;text-align:left;font-size:13px;padding:4px 6px}#weCard .gOt button{border:0;border-radius:7px;background:none;color:var(--ink);cursor:pointer}#weCard .gOt button:hover{background:rgba(255,255,255,.06)}#weCard .gOt span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#weCard .gOt .gOh{color:var(--muted);font-size:12px}#weCard .gOt i{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:7px}' +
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
    if (el.hidden) { G.Warum.hide(); return; }
    G.Kurve.note(g, h); G.Warum.note(g, h);
    const st = h.st || {}, fl = h.fl || {}, ask = h.dealAsk && h.dealAsk.length, wait = (h.asks || []).filter(function (e) { return !e.ans; }).length;
    let s = '<button type="button" data-we="fin" title="Gold, und was pro Minute übrig bleibt (ohne was du baust)">' + G.ui.svg('gold', 17) + '<b>' + fmt(h.gold) + '</b><small>' + G.Warum.mio(G.Warum.net(h)) + '</small></button>';
    for (const k of STOCK) {
      const use = k === 'oel' ? g.oilNeed(h).all : fl['u' + k] || 0, make = fl[k] || 0, up = g.supOf(h, k);
      s += '<button type="button" data-we="gut" class="' + (up < 0 ? 'low' : up > 0 ? 'well' : '') + '" title="' + G.GOOD[k].name + (k === 'oel' ? (up < 0 ? ': leer' : ': −' + fmt(g.oilNeed(h).all) + '/min, dazu jeder Flug') : '') + '"><span class="gi">' + icon(k, 16) + '</span><b>' + fmt(st[k] || 0) + '</b><small>' + (make >= use ? '+' : '−') + fmt(Math.abs(make - use)) + '</small><i class="lv"><i style="width:' + Math.min(100, 100 * (st[k] || 0) / g.storeOfGood(h, k)).toFixed(0) + '%"></i></i></button>';
    }
    if (g.chips()) { const n = Math.floor((st.elek || 0) / G.WELT.chip); s += '<button type="button" data-we="chips" class="' + (n < 2 ? 'low' : '') + '" title="Chips: Vorrat, Handel, Herstellung"><span class="gi">' + icon('elek', 16) + '</span><b>' + n + '</b><small>Chips</small></button>'; }
    if (ask || wait) s += '<button type="button" data-we="handel" class="' + (ask ? 'ask' : '') + '" title="' + (ask ? 'Jemand fragt dich' : 'Wartet auf Antwort') + '">' + G.ui.svg('port', 17) + '<b>' + (ask ? '!' : '…') + '</b></button>';
    G.ui.put(el, s); G.Warum.bar(g, h);
  }

  // ---------- the pages ----------
  const row = function (ic, name, v, hint) { return '<div class="wr"' + (hint ? ' title="' + esc(hint) + '"' : '') + '><span>' + ic + name + '</span><b class="' + (v < 0 ? 'neg' : 'pos') + '">' + mio(v) + '</b></div>'; };
  const sv = function (n) { return G.ui.svg(n, 16); };
  const btn = function (act, text, off, tip) { return '<button type="button" class="wb" data-act="we:' + act + '"' + (off ? ' disabled' : '') + (tip ? ' title="' + esc(tip) + '"' : '') + '>' + text + '</button>'; };
  const count = function (h, t, cls) { let n = 0, l = 0; for (const u of h.units) if (u.type === t && (cls === undefined || (u.cls || 0) === cls)) { n++; l += u.level; } return [n, l]; };
  const W_net = function (h) { return G.Warum.net(h); };
  function fin(g, h) {
    const f = h.finM || {}, W = G.WELT, v = function (k) { return Math.round(f[k] || 0); }, air = count(h, UT.SILO, 1);
    let sites = 0, idle = 0; for (const u of h.units) { if (u.type === UT.FACTORY && u.site >= 0) sites++; if (u.still > g.ticks) idle++; }
    const inc = [['base', 'gold', 'Grundeinkommen', 'für alle gleich'],
      ['city', 'city', 'Städte (' + h.cityLv + ' Stufen)', 'Steuern: sicher, jede Stufe etwa ' + mio(W.city * g.ecoMul(h)) + ' pro Minute'],
      ['fab', 'factory', 'Fabriken (' + h.cnt[UT.FACTORY] + ' Stufen)', 'Züge zu Städten und Häfen. Ohne Schienen nur die Hälfte'],
      ['site', 'factory', 'Gold aus Gebieten', sites + ' Fabriken in Gebieten. Öl und Stahl gehen ins Lager, Gold ist sofort Geld'],
      ['sea', 'port', 'Seehandel (' + h.cnt[UT.PORT] + ' Hafenstufen)', 'je weiter der Weg, desto mehr; Kriegsschiffe können ihn kapern'],
      ['air', 'airfield', 'Flugplätze (' + air[1] + ' Stufen)', 'Frachtflüge zu fremden Städten und Flugplätzen'],
      ['sale', 'gold', 'Verkauf auf dem Weltmarkt', 'was du verkaufst und was nicht mehr ins Lager passt'], ['deal', 'port', 'Verträge', 'was deine Partner dir zahlen'], ['rentI', 'port', 'Pacht von Verbündeten', 'für ihre Stützpunkte in deinem Land'], ['loot', 'sword', 'Beute', 'eroberte Reiche, gekaperte Schiffe, verkaufte Flugzeuge']];
    const out = [['rentO', 'port', 'Pacht für Stützpunkte', 'deine Flächen bei Verbündeten'], ['war', 'sword', 'Krieg', 'ein Anteil deines Einkommens, je mehr Truppen im Angriff'], ['mob', 'sword', 'Bereitschaft im Krieg', 'Sold und Nachschub, solange du mit einem Land im Krieg bist'], ['shot', 'sam', 'Schüsse der Abwehr', 'jede Abfangrakete kostet, das Geschütz am wenigsten'], ['build', 'hammer', 'Bauen und ausbauen', ''], ['arms', 'cruise', 'Waffen, Schiffe, Flugzeuge, Panzer', 'dazu der Unterhalt der Flugzeuge'], ['buy', 'factory', 'Güter gekauft', 'was dir gefehlt hat'], ['tech', 'flask', 'Forschung', ''], ['gift', 'gold', 'Verschickt', 'Geschenke an andere Länder'], ['deal', 'port', 'Abgaben', 'was du nach einem verlorenen Krieg zahlst']];
    let a = 0, b = 0, s = '', t = '';
    for (const e of inc) { const n = v(e[0]); a += n; if (n > 1e4 || e[0] === 'base' || e[0] === 'city') s += row(sv(e[1]), e[2], n, e[3]); }
    for (const e of out) { const n = v(e[0]); b += n; if (n < -1e4) t += row(sv(e[1]), e[2], n, e[3]); }
    return '<p class="big">' + mio((h.income || 0) * 60) + ' <small>Einnahmen pro Minute, davon bleiben ' + fmt(Math.round(W_net(h))) + '</small></p>' + G.Warum.html(g, h) + (idle ? '<p class="notes">' + idle + (idle === 1 ? ' erobertes Gebäude steht still' : ' eroberte Gebäude stehen still') + '</p>' : '') +
      (g.homeMul(h) < 0.97 ? '<p class="notes">Städte zahlen ' + Math.round(100 * g.homeMul(h)) + ' % · ' + [h.kw ? 'Kriegswirtschaft' : '', h.tireN > 4 ? 'kriegsmüde' : ''].filter(Boolean).join(', ') + '</p>' : '') + G.Kurve.curve(g) + '<h3>Einnahmen</h3>' + s + '<h3>Ausgaben</h3>' + (t || '<div class="wr"><span>keine</span></div>') + '<div class="wr sum"><span>Bleibt übrig</span><b class="' + (a + b < 0 ? 'neg' : 'pos') + '">' + mio(a + b) + '</b></div>';
  }
  function curve(list) {
    if (!list || list.length < 2) return '';
    let lo = 0.8, hi = 1.2; for (const v of list) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
    return '<svg viewBox="0 0 120 30" width="120" height="30" aria-hidden="true"><path d="M0 ' + (28 - 26 * (1 - lo) / (hi - lo)).toFixed(1) + 'H120" stroke="var(--line)" stroke-dasharray="3 3"/><polyline fill="none" stroke="var(--accent)" stroke-width="2" points="' +
      list.map(function (v, i) { return (i * 120 / (list.length - 1)).toFixed(1) + ',' + (28 - 26 * (v - lo) / (hi - lo)).toFixed(1); }).join(' ') + '"/></svg>';
  }
  const needOf = function (g, h, type, cls) { return g.matNeed(h, type === 'tank' ? G.WELT.tank * G.mkCost(g.bestMk(h, 'tank'), 'tank', 0, g.late()) : g.ecoBase(h, type, cls), 'stahl'); };
  // the material a thing needs, for the build bar (src/07_ui.js): { k: good, n: how much, ok: is it in the store }. A plane that
  // stands ready needs only the oil for its flight
  function matNow(g, h, type, cls, fly) {
    if (fly) { const n = g.oilFlight(type, 0); return { k: 'oel', n: n, ok: g.oilOk(h, n) }; }
    const k = g.matOf(type, cls); if (!k || k === 'elek') return null; const n = needOf(g, h, type, cls); return { k: k, n: n, ok: !!h.st && h.st[k] >= n - 1 };
  }
  // beside a price: how much material goes in
  const plusMat = function (g, h, base, k) { return g.opts.infiniteGold || !k || k === 'elek' ? '' : ' + ' + fmt(g.matNeed(h, base, k)) + ' ' + G.GOOD[k].name; };
  // ---------- goods (1.1.2027, plan 11: «Man sieht klar: was ich habe, was ich verbrauche, was fehlt und woher andere es beziehen») ----------
  const N = function (k, v) { return G.goodT(k, v); }, flagOf = function (q) { return q.flag ? G.flagOf(q.flag) + ' ' : ''; };
  const useOf = function (g, q, k) { return k === 'oel' ? g.oilNeed(q).all : (q.fl && q.fl['u' + k]) || 0; };
  // the world price, 1 = usual, and its curve
  const priceOf = function (g, k) { return g.mkP[k] / G.WELT.level[k]; };
  const priceHtml = function (g, k) { const P = priceOf(g, k); return '<span class="gPr">Weltpreis <b class="' + (P > 1.1 ? 'neg' : P < 0.9 ? 'pos' : '') + '">' + Math.round(100 * P) + ' %</b></span>' + curve(g.mkH[k].map(function (v) { return v / G.WELT.level[k]; })); };
  // where q gets k from: itself, its contracts, the world market
  const fromOf = function (g, q, k) {
    const l = [], use = useOf(g, q, k), make = (q.fl && q.fl[k]) || 0; let n = make;
    for (const d of g.deals) if (d.b === q.id && d.good === k && d.way) { const a = g.players[d.a]; l.push((q === g.human ? '' : flagOf(a)) + esc(a === g.human ? 'dir' : a.name)); n += d.rate || 0; }
    if (make > 1e5 && l.length < 3) l.unshift('selbst'); if (n < use * 0.95 && use > 1e5) l.push('Weltmarkt');
    return l;
  };
  // what is on its way to h, with the time left
  const eta = function (g, u) { const sp = g.hafen ? G.HAFEN.ships[u.kind || 0].speed : 1, v = g.paceTrade * sp; return u.path && v > 0 ? Math.max(1, Math.round((u.path.length - 1 - (u.pi || 0)) / v / 10)) : 0; };
  function onWay(g, h, k) {
    let s = ''; const T = g.ticks;
    for (const o of h.ord || []) if (o.k === k) s += '<span class="gOn">' + sv('port') + N(k, o.n) + '<small>' + (o.by === 'land' ? 'über Land ' + clk((G.LIEFER.land - (T - o.at)) / 10) : 'wird geladen') + '</small></span>';
    for (const u of g.sent(h)) if (u.good === k) s += '<button type="button" class="gOn" data-act="we:ship:' + u.id + '" title="Auf der Karte zeigen">' + sv('port') + N(k, u.load) + '<small>' + esc(u.owner.name) + ' ' + clk(eta(g, u)) + '</small></button>';
    return s ? '<div class="gOns">' + s + '</div>' : '';
  }
  // the largest users and makers in the world, and where each gets it from
  function others(g, h, k) {
    const l = []; for (const q of g.players) if (q && q.alive && q !== h && q.type !== G.PT.BOT && q.st) { const m = (q.fl && q.fl[k]) || 0, u = useOf(g, q, k); if (m + u > 1e5) l.push([q, m, u]); }
    l.sort(function (a, b) { return b[1] + b[2] - a[1] - a[2] || a[0].id - b[0].id; }); if (!l.length) return '';
    return '<div class="gOt"><div class="gOh"><span>Andere Länder</span><span>macht</span><span>braucht</span><span>woher</span></div>' + l.slice(0, 5).map(function (e) {
      return '<button type="button" data-act="we:land:' + e[0].id + '"><span><i style="background:' + e[0].css + '"></i>' + flagOf(e[0]) + esc(e[0].name) + '</span><span class="pos">' + N(k, e[1]) + '</span><span class="neg">' + N(k, e[2]) + '</span><span>' + (fromOf(g, e[0], k).slice(0, 3).join(', ') || '–') + '</span></button>';
    }).join('') + '</div>';
  }
  function goodBox(g, h, k, more) {
    const st = h.st || {}, fl = h.fl || {}, rich = g.opts.infiniteGold, cap = g.storeOfGood(h, k), have = st[k] || 0, make = fl[k] || 0, use = useOf(g, h, k), P = g.mkP[k], R = g.coming(h, k);
    let got = 0; for (const d of g.deals) if (d.good === k) got += d.b === h.id ? d.rate || 0 : d.a === h.id ? -(d.rate || 0) : 0;
    const net = make + got - use, miss = Math.max(0, -net), cell = function (n, v, c) { return '<span class="' + (c || '') + '"><small>' + n + '</small><b>' + v + '</b></span>'; };
    const part = function (r) { return k === 'elek' ? r * G.WELT.chip * 50 : r * cap; }, room = cap - have - R, cost = function (r) { return Math.min(part(r), Math.max(0, room)) * P * g.buyAt(h); };
    const src = fromOf(g, h, k), nd = k === 'oel' ? g.oilNeed(h) : null;
    let s = '<div class="gFour">' + cell('Habe', N(k, have)) + cell('Mache /min', N(k, make), 'pos') + cell('Brauche /min', N(k, use), 'neg') + cell(miss > 1e4 ? 'Fehlt /min' : 'Übrig /min', N(k, Math.abs(net)), miss > 1e4 ? 'bad' : 'good') + '</div>' +
      '<div class="wbar"><i style="width:' + Math.min(100, 100 * have / cap).toFixed(0) + '%"></i></div><div class="gLn"><span>' + (nd && g.supOf(h, k) < 0 ? '<b class="neg">Leer: Schiffe und Flugzeuge stehen, Gebäude bringen die Hälfte</b>' : miss > 1e4 ? 'Reicht ' + clk(have / miss * 60) : 'Lager ' + Math.round(100 * have / cap) + ' %') + '</span>' +
      (nd ? '<span>Land ' + fmt(nd.base) + ' · Schiffe ' + fmt(nd.ship) + ' · Flugzeuge ' + fmt(nd.air) + '</span>' : '') + (src.length ? '<span>Von: ' + src.join(', ') + '</span>' : '') + '</div>' + onWay(g, h, k) +
      '<div class="gMk">' + priceHtml(g, k) + '<span class="wbtns">' + [0.1, 0.5].map(function (r) { const c = cost(r), n = k === 'elek' ? Math.round(r * 50) : r; return btn('mkt:' + k + ':' + n, '+' + N(k, part(r)) + ' <small>' + (rich ? 0 : '−' + fmt(c)) + '</small>', room < cap * 0.01 || (!rich && h.gold < c * 0.2), 'Auf dem Weltmarkt kaufen, kommt mit dem Schiff'); }).join('') +
      btn('mkt:' + k + ':' + (k === 'elek' ? -5 : -0.5), 'Verkaufen <small>+' + fmt(Math.min(k === 'elek' ? 5 * G.WELT.chip : 0.5 * cap, have) * P * g.sellAt(h)) + '</small>', have < cap * 0.005) + (k === 'elek' ? '' : btn('ask2:' + k, 'Vertrag')) + '</span></div>';
    return s + (more === false ? '' : others(g, h, k));
  }
  function gut(g, h) {
    const by = {}; for (const u of h.units) if (u.type === UT.FACTORY && u.built) { const k = g.goodOf(u) || 'ware', e = by[k] || (by[k] = [0, 0]); e[0]++; e[1] += u.level; }
    const free = {}; for (const x of g.map.sites) if (g.owner[x.t] === h.id && !(g.siteLv[x.id] > 0)) free[x.good] = (free[x.good] | 0) + 1;
    let s = '<label class="gAuto"><input type="checkbox" data-auto="1"' + (h.autoB ? ' checked' : '') + '>Was fehlt, von selbst kaufen</label>', gold = '';
    for (const k of ['oel', 'stahl', 'lux', 'ware']) {   // (chips have their own page)
      const n = by[k], f = free[k] ? btn('see:' + k, free[k] + (free[k] === 1 ? ' freies Gebiet' : ' freie Gebiete')) : '', hd = '<div class="whd"><span class="gi">' + icon(k, 20) + '</span>' + G.GOOD[k].name + '<small>' + (n ? n[0] + (n[0] === 1 ? ' Fabrik' : ' Fabriken') + ' · Stufe ' + n[1] : 'keine Fabrik') + '</small>' + (f ? '<span class="wbtns">' + f + '</span>' : '') + '</div>';
      if (STOCK.indexOf(k) >= 0) s += '<div class="wbox">' + hd + goodBox(g, h, k) + '</div>'; else gold += '<div class="wbox">' + hd + '</div>';
    }
    return s + gold;
  }
  const PLN = {}; PLN[UT.FIGHTER] = ['recon', 'Holt Flugzeuge herunter, trifft Ziele nahe der Küste und Grenze']; PLN[UT.BOMBER] = ['bomber', 'Bomben auch tief im Land, braucht freien Himmel']; PLN[UT.STEALTH] = ['stealth', 'Die Flugabwehr sieht ihn erst spät']; PLN[UT.CAS] = ['bomber', 'Zwei kreisen 45 Sekunden über der Stelle: treffen Truppen, Panzer und Gräben'];
  const NAME = {}; NAME[UT.FIGHTER] = 'Jäger'; NAME[UT.BOMBER] = 'Bomber'; NAME[UT.STEALTH] = 'Tarnflugzeug'; NAME[UT.CAS] = 'A-10 Warthog';
  // ---------- hangar (27.12.2026, Lenno: which jet stands where, which one flies, moving them) ----------
  const fieldName = function (h, u) { return G.Hangar.fieldName(h, u); }, onIt = function (g, u) { return G.Hangar.onIt(u); };
  function armee(g, h) {
    const T = G.WELT, tk = Math.round((h.tank || 0) * 10) / 10, room = g.tankRoom(h), c = g.ecoPrice(h, T.tank * G.mkCost(g.bestMk(h, 'tank'), 'tank', 0, g.late()), 'stahl'), w = count(h, UT.WARSHIP)[0], rich = g.opts.infiniteGold;
    let s = '';
    if (T.tanks) s += '<div class="wbox"><div class="whd">' + sv('troops') + 'Panzer: ' + G.modelName('panzer', tk >= 1 ? g.tankMk(h) : g.bestMk(h, 'tank')) + ' <small>' + tk + ' von ' + room + '</small></div><div class="wbtns">' +
      [1, 5, 10].map(function (n) { return btn('tank:' + n, '+' + n + ' <small>' + fmt(c * n) + plusMat(g, h, n * T.tank * G.mkCost(g.bestMk(h, 'tank'), 'tank', 0, g.late()), 'stahl') + '</small>', !h.cnt[UT.FACTORY] || tk + 1 > room || (!rich && h.gold < c)); }).join('') + '</div>' + (tk >= 1 ? '<div class="wbtns">' + refitBtn(g, h, null, 'tank') + '</div>' : '') + (h.cnt[UT.FACTORY] ? '' : '<small class="notes">Fabrik fehlt</small>') + '</div>';
    s += '<div class="wbox"><div class="whd">' + sv('warship') + 'Flotte <small>' + w + ' Schiffe · ' + Math.max(0, g.berths(h)) + ' Plätze frei</small></div></div>' + dock(g, h, null);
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
      l += '<div class="up">' + shot(G.modelLine(UT.WARSHIP, cls), u.mk, h, 40) + '<span><b>' + G.modelName(G.modelLine(UT.WARSHIP, cls), u.mk) + '</b><br><small>' + G.shipName(u) + (u.toFit !== undefined ? ' · fährt heim' : near ? ' · im Hafen' : ' · auf See') + '</small></span><span class="wbtns">' + (u.toFit !== undefined ? '' : refitBtn(g, h, u)) + '</span></div>';
    }
    if (!n) return '';
    return '<div class="wbox"><div class="whd">' + sv('warship') + (port ? 'Schiffe in diesem Hafen' : 'Schiffe umrüsten') + ' <small>' + n + (n === 1 ? ' Schiff' : ' Schiffe') + '</small></div>' + l + (more ? '<small class="notes">und ' + more + ' weitere</small>' : '') + (n > 1 && !port ? '<div class="wbtns">' + btn('fitall', 'Alle umrüsten <small>' + fmt(sum) + '</small>', !g.opts.infiniteGold && h.gold < sum) + '</div>' : '') + '</div>';
  }
  let shipOn = 0;
  // A destroyer's or battleship's shot at the land: what it takes, what it costs (2.1.2027: a newer ship takes more and pays more)
  function land(g, h, u) {
    const c = u.cls || 0; if (c > 1 || u.fit === 'luft') return ''; const l = g.fitHas(u, 'land') && G.landShot(g, h, c, u.mk || 1);
    return '<div class="shL">' + G.ui.svg('target', 15) + '<span>Schuss auf Gebäude</span>' + (l ? '<b>−' + l[0] + ' Stufen</b><small>' + fmt(l[1]) + ' Gold</small>' : '<small>Forschung «Angriff aufs Land»</small>') + '</div>';
  }
  // the enemy ships near ship u that it may go for, the nearest first: [ship, distance]
  function shipGoals(g, h, u) {
    const r = Math.max(g.shipEye(u), g.gunR(u)) * 1.5, l = []; if (!G.SHIP_CLASS[u.cls || 0].range) return l;
    for (const q of g.warsOf(h)) for (const v of q.units) {
      if (!v.active || v.docked || !(v.type === UT.WARSHIP || v.type === UT.TRANSPORT || (v.type === UT.TRADE && u.cls !== 1 && !v.captured)) || g.map.wcomp[v.tile] !== g.map.wcomp[u.tile]) continue;
      const d = Math.hypot(v.x - u.x, v.y - u.y); if (d > r || (v.cls === 2 && v.type === UT.WARSHIP && !g.subSeen(v, h)) || (G.fogHides && G.fogHides(g, v))) continue; l.push([v, d]);
    }
    return l.sort(function (a, b) { return a[1] - b[1]; }).slice(0, 4);
  }
  // A ship's own menu (1.1.2027, plan 11 package 4): a carrier's planes are in the bar at the bottom (src/07p_einsatz.js); a submarine: boarding, torpedoes,
  // missiles; whatever fires: the enemy ships near it. The orders are handled in ship() below
  function deeds(g, h, u) {
    const cls = u.cls || 0, T = function (act, pic, name, sub, o) { o = o || {}; return '<button type="button" class="shK' + (o.on ? ' on' : '') + '" data-act="' + act + '"' + (o.off ? ' disabled' : '') + (o.tip ? ' title="' + o.tip + '"' : '') + '>' + pic + '<b>' + name + '</b><small>' + sub + '</small></button>'; }, ic = function (n) { return G.ui.svg(n, 26); }; let s = '';
    if (cls === 2) {
      const on = g.preyOn(u), can = g.preyCan(u), P = G.PREY, w = (can & (P.war | P.boat)), c = g.subCan(h, UT.CRUISE, u), a = g.subCan(h, UT.ATOM, u), n = u.ready ? u.ready.filter(function (t) { return t <= g.ticks; }).length : 0;
      s += T('prey:' + P.trade + ':' + (on & P.trade ? 0 : 1), ic('gold'), 'Kapern', 'Handelsschiffe', { on: on & P.trade, tip: 'Taucht dafür auf' }) + T('preys:' + w + ':' + (on & w ? 0 : 1), ic('sub'), 'Torpedo', can & P.war ? 'Kriegsschiffe' : 'Transporter', { on: on & w }) +
        T('fly:' + UT.CRUISE + ':0', ic('cruise'), 'Raketen', c ? n + ' bereit' : 'nicht an Bord', { off: !c || !n }) + (a ? T('fly:' + UT.ATOM + ':0', ic('atom'), 'Atom', n + ' bereit', { off: !n }) : '');
      if (can & P.coast) s += T('prey:' + P.coast + ':' + (on & P.coast ? 0 : 1), ic('target'), 'Küste', 'von selbst', { on: on & P.coast, tip: 'Jeder Schuss kostet ' + fmt(g.landCost(u)) });
    }
    if (s) s = '<div class="shKs">' + s + '</div>';
    const l = shipGoals(g, h, u); if (l.length) s += '<div class="shGs">' + l.map(function (e) { const v = e[0], on = u.jag && u.jag[1] === v.id; return '<button type="button" class="' + (on ? 'on' : '') + '" data-act="jag:' + v.owner.id + ':' + v.id + '">' + sv(v.type === UT.TRADE ? 'gold' : v.type === UT.TRANSPORT ? 'boat' : v.cls === 2 ? 'sub' : 'warship') + '<b>' + (v.type === UT.TRADE ? 'Handelsschiff' : v.type === UT.TRANSPORT ? 'Transporter' : G.modelLine(UT.WARSHIP, v.cls || 0) ? G.modelName(G.modelLine(UT.WARSHIP, v.cls || 0), v.mk || 1) : G.shipName(v)) + '</b><small>' + esc(v.owner.name) + ' · ' + Math.round(e[1] / g.perKm() / 10) * 10 + ' km</small></button>'; }).join('') + '</div>';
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
        else if (a[0] === 'fly') { G.ui.view.shipSel = -1; G.ui.pickTool(+a[1], me, +a[2]); }
        else if (a[0] === 'jag') order({ k: 'jag', s: me, q: +a[1], u: +a[2], say: 'Nimmt die Verfolgung auf' });
        else if (a[0] === 'preys') for (const b2 of [1, 4]) { if (+a[1] & b2) order({ k: 'prey', l: [me], b: b2, y: +a[2] }); }
        else if (a[0] === 'prey') order({ k: 'prey', l: [me], b: +a[1], y: +a[2] });
        else if (a[0] === 'x') G.ui.view.shipSel = -1;
        setTimeout(function () { if (G.ui.game) ship(G.ui.game, G.ui.view); }, 200);
      });
    }
    const cls = u.cls || 0, ln = G.modelLine(UT.WARSHIP, cls), hp = Math.max(0, Math.min(100, Math.round(100 * u.hp / g.shipFull(u)))), near = g.nearYard(h, u), rich = g.opts.infiniteGold, C = G.SHIP_CLASS[cls];
    const top = ln ? G.LINE[ln].steps.length : 0, K = function (v) { return Math.round(v / g.perKm() / 10) * 10; }; let pips = ''; for (let i = 1; i <= top; i++) pips += '<i' + (i <= (u.mk || 1) ? ' class="on"' : '') + '></i>';
    let s = '<div class="shHd">' + shot(ln, u.mk, h, 56) + '<span><b>' + (ln ? G.modelName(ln, u.mk) : C.name) + '</b>' + (top ? '<em class="shPip" title="Stufe ' + (u.mk || 1) + ' von ' + top + '">' + pips + '</em>' : '') + '<small>' + hp + ' % · ' + esc(G.ui.fleetDoing(u)) + '</small></span><button type="button" class="tx" data-act="x" aria-label="Schliessen">' + G.ui.svg('close', 15) + '</button></div>';
    const num = [['Sicht', g.shipEye(u)]]; if (C.range) num.push([cls === 2 ? 'Torpedo' : 'Geschütz', g.gunR(u)]); if (g.fitHas(u, 'land')) num.push(['Raketen', g.landR(u)]); if (u.fit === 'luft') num.push(['Abwehr', g.flakOf(u)]); if (cls === 2) num.push(['Hörbar ab', g.heardR(u)]);
    s += '<div class="shN">' + num.map(function (e) { return '<span>' + e[0] + '<b>' + K(e[1]) + ' km</b></span>'; }).join('') + '</div>' + land(g, h, u) + deeds(g, h, u);
    const a = g.refitAsk(h, u); if (a && a.to > a.from && u.toFit === undefined && G.Vorher) s += '<div class="shU">' + G.Vorher.html(g, h, u) + '</div>';
    s += '<div class="shB">' + (u.toFit !== undefined ? '<button type="button" disabled>' + sv('port') + 'Fährt zum Umrüsten</button>' : a ? '<button type="button" class="go" data-act="mk:' + (near ? '1' : '') + '"' + (!rich && h.gold < a.cost ? ' disabled' : '') + '>' + (a.to > a.from ? G.modelName(a.line, a.to) : G.refitName(a)) + ' <small>' + fmt(a.cost) + (near ? '' : ' · im Hafen') + '</small></button>' : '') + '<button type="button" data-act="home">' + G.ui.svg('port', 16) + 'In den Hafen</button></div>';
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
    let s = '<h3>Herstellen</h3><div class="wpick">';
    for (const k of list) {
      const raw = k === 'raw', d = raw ? G.GOOD[g.map.sites[u.site].good] : G.PROD[k], off = !raw && k !== 'ware' && u.level < S.prodLv;
      const pl = k === 'panzer' ? 'alle ' + clk(G.WELT.tank * G.mkCost(g.tankMk(h), 'tank', 0, g.late()) * 0.8 / Math.max(1, g.prodPlan(h, k, u.level, u.opt, g.fabMul(h) * g.railMul(h)).out) * 60) + ' einer' : '+' + fmt(val[k]) + '/min';
      s += '<button type="button" class="wp" data-act="we:prod:' + u.id + ':' + k + '" aria-pressed="' + (now === k) + '"' + (off ? ' disabled' : '') + '><span class="gi">' + icon(raw ? g.map.sites[u.site].good : k, 24) + '</span><b>' + (raw ? d.name : G.GOOD[k].name) + '</b><em>' + (off ? 'ab Stufe ' + S.prodLv : pl) + '</em><small' + (raw ? '' : ' hidden') + '>' +
        (raw ? '★'.repeat(g.map.sites[u.site].rich) : d.what) + '</small>' + (best === k && !off ? '<u>lohnt sich</u>' : '') + '</button>';
    }
    s += '</div>';
    if (now !== 'raw') s += '<div class="wbtns">' + (u.level < S.opt ? '' :
      [['', 'Normal'], ['band', 'Fliessband <small>+25 %, mehr Material</small>'], ['spar', 'Sparsam <small>−45 % Material</small>']].map(function (o) { return btn('opt:' + u.id + ':' + o[0], o[1]).replace('<button', '<button aria-pressed="' + ((u.opt || '') === o[0]) + '"'); }).join('')) + '</div>';
    return s + (now === 'elek' ? '<div class="wbtns">' + btn('open:chips', 'Chips') + '</div>' + G.Bitte.top(g, h, u, btn) : '');
  }
  const VIEW = { fin: fin, gut: gut, handel: function (g, h) { return G.Handel.page(g, h); }, land: function (g, h) { return G.Handel.lands(g, h); }, armee: armee, hangar: function (g, h) { return G.Hangar.page(g, h); }, krieg: function (g, h) { return G.Krieg.page(g, h); }, chips: function (g, h) { return G.Handel.chips(g, h); } };
  function html(g) {
    if (page === 'chips' && !g.chips()) page = 'fin';
    return '<div id="weCard"><button type="button" class="tx" data-act="close" aria-label="Schliessen">' + G.ui.svg('close', 18) + '</button><div class="wtabs">' + pagesOf(g, page).map(function (p) {
      return '<button type="button" data-act="we:page:' + p[0] + '" aria-pressed="' + (page === p[0]) + '">' + (p[0] === 'chips' ? '<span class="gi">' + icon('elek', 13) + '</span>' : G.ui.svg(p[2], 16)) + p[1] + '</button>'; }).join('') + '</div>' + VIEW[page](g, g.human) + '</div>';
  }
  let shown = '';
  const morph = function (a, b) { G.ui.morph(a, b); };
  function open(p) { const g = G.ui.game; if (!g || !g.eco || !g.human.alive) return; css(); if (p) page = p; G.Hangar.reset(); shown = html(g); G.ui.openModal(shown, 'welt'); }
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
    if (a[1] === 'who') $('modalCard').scrollTop = 0;
    if (G.Handel.act(a, order)) { refresh(true); return; }
    if (G.Hangar.act(a, order, function (now) { if (now) refresh(true); else soon(); })) return;
    if (a[1] === 'mkt') { order({ k: 'mkt', g: a[2], r: +a[3], say: G.goodName(a[2]) + (+a[3] > 0 ? ' bestellt' : ' verkauft') }); soon(); return; }
    switch (a[1]) {
      case 'why': G.Warum.go(a.slice(2).join(':')); return;
      case 'dig': G.ui.closeModal(); G.Krieg.tool(true); return;
      case 'line': order({ k: 'grl', q: +a[2], say: 'Die Grenze wird gesichert' }); break;
      case 'page': page = a[2]; G.Hangar.reset(); refresh(true); $('modalCard').scrollTop = 0; return;
      case 'see': { const s = g.map.sites.find(function (x) { return x.good === a[2] && g.owner[x.t] === g.human.id && !(g.siteLv[x.id] > 0); }); if (s) { G.ui.closeModal(); G.ui.view.flyTo(s.x, s.y, Math.max(G.ui.view.cam.z, 3)); } return; }
      case 'land': page = 'land'; G.Handel.act(['we', 'who', a[2]], order); refresh(true); $('modalCard').scrollTop = 0; return;
      case 'ask2': if (a[2] !== 'elek') { G.Handel.act(['we', 'good', a[2]], order); page = 'handel'; $('modalCard').scrollTop = 0; } refresh(true); return;
      case 'ship': { const u = g.units.find(function (v) { return v.id === +a[2]; }); if (u) { G.ui.closeModal(); G.ui.view.flyTo(u.x, u.y, Math.max(G.ui.view.cam.z, 3)); } return; }
      case 'yes': case 'no': order({ k: 'dealans', id: +a[2], y: a[1] === 'yes' ? 1 : 0 }); break;
      case 'end': order({ k: 'dealend', id: +a[2] }); break;
      case 'tank': order({ k: 'tank', n: +a[2] }); break;
      case 'fitall': for (const u of g.human.units) if (u.type === UT.WARSHIP && u.toFit === undefined && g.refitAsk(g.human, u)) order({ k: 'refit', s: u.id, u: 0 }); break;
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
  const ernst = function () { return !!G.Ernst && G.Ernst.on; };   // «Ernster Look» (src/06z_ernst.js)
  const stars = function (ctx, x, y, n) {
    if (ernst()) { for (let i = 0; i < n; i++) { ctx.fillStyle = 'rgba(14,18,20,.85)'; ctx.fillRect(x + (i - n / 2) * 6, y - 2, 6, 4); ctx.fillStyle = '#d0ab55'; ctx.fillRect(x + (i - n / 2) * 6 + 1, y - 1, 4, 2); } return; }
    for (let i = 0; i < n; i++) { ctx.beginPath(); ctx.arc(x + (i - (n - 1) / 2) * 6, y, 2, 0, 6.2832); ctx.fillStyle = '#ffd75e'; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(12,21,32,.8)'; ctx.stroke(); } };
  // ---------- deliveries on the map (1.1.2027): the way still ahead of every merchant that brings something to me, or that an
  // enemy waits for. A few thin lines, the sign of the good on the ship
  // (2.1.2027: `line` true: only the lines, drawn under the ships; false: only the signs, over them)
  function routes(ctx, g, z, ox, oy, v, line) {
    const h = g.human, W = g.W, cw = v.cw, ch = v.ch; if (!h || z < 0.5) return; let n = 0;
    for (const u of g.units) {
      if (u.type !== UT.TRADE || !u.active || !(u.load > 0) || !u.path) continue;
      const q = u.tid ? g.players[u.tid] : null, mine = u.captured ? u.owner === h : q === h || u.owner === h, foe = !mine && !u.captured && q && g.atWar(h, q);
      if ((!mine && !foe) || (foe && G.fogHides && g.lang && G.fogHides(g, u)) || ++n > 14) continue;
      const F = G.Fahrt, s = F && F.seen(u), p = u.path, e = p.length - 1, a = u.pi || 0, st = Math.max(1, Math.ceil((e - a) / 60)), X = ((s ? s.x : u.x) + 0.5) * z + ox, Y = ((s ? s.y : u.y) + 0.5) * z + oy;
      if (!line) { if (X > -20 && Y > -20 && X < cw + 20 && Y < ch + 20) { ctx.globalAlpha = 1; cargo(ctx, u.good, X, Y - 15); } continue; }
      if (F) {   // (along the way the ship is shown on, no longer over the corners of the fields)
        ctx.save(); ctx.beginPath(); let first = true; F.ahead(g, u, Math.max(0.8, 5 / z), function (x, y) { x = (x + 0.5) * z + ox; y = (y + 0.5) * z + oy; if (first) { ctx.moveTo(x, y); first = false; } else ctx.lineTo(x, y); });
        if (ernst()) { G.Linien.rim(ctx, foe ? 'foe' : 'gold', 0.6, 1.2); ctx.restore(); continue; }
        ctx.lineJoin = ctx.lineCap = 'round'; ctx.setLineDash([6, 8]); ctx.globalAlpha = 0.35; ctx.lineWidth = 4; ctx.strokeStyle = '#0c1520'; ctx.stroke(); ctx.globalAlpha = 0.85; ctx.lineWidth = 2; ctx.strokeStyle = foe ? '#ff6b57' : '#f4d58a'; ctx.stroke(); ctx.restore(); continue;
      }
      ctx.save(); ctx.beginPath(); ctx.moveTo(X, Y);
      for (let i = a + st; i < e; i += st) ctx.lineTo((p[i] % W + 0.5) * z + ox, (((p[i] / W) | 0) + 0.5) * z + oy);
      ctx.lineTo((p[e] % W + 0.5) * z + ox, (((p[e] / W) | 0) + 0.5) * z + oy);
      ctx.setLineDash([7, 6]); ctx.lineWidth = 2; ctx.globalAlpha = 0.75; ctx.strokeStyle = foe ? '#ff6b57' : '#f4d58a'; ctx.stroke(); ctx.restore();
    }
  }
  function draw(ctx, g, z, ox, oy, v) {
    if (g.eco && g.phase === 'play') routes(ctx, g, z, ox, oy, v, false);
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
      if (big && ernst()) G.Ernst.plate(ctx, x, y, r, mine ? '#6fa67a' : 'rgba(14,18,20,.85)', mine ? 2 : 1.3);
      else {
        ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fillStyle = big ? '#f6f1e4' : d.col; ctx.fill();
        ctx.lineWidth = mine ? 2.6 : 1.5; ctx.strokeStyle = mine ? '#35c46a' : big ? 'rgba(12,21,32,0.85)' : '#f6f1e4'; ctx.stroke();
      }
      if (big) { drawIcon(ctx, s.good, x, y, 15); stars(ctx, x, y + r + 4, s.rich); }
      ctx.globalAlpha = 1;
    }
    // the sign of the good beside a factory that works on it
    if (z >= 1.6) for (const u of g.units) {
      if (u.type !== UT.FACTORY || !(u.site >= 0) || !u.active) continue;
      const k = Math.max(9, Math.min(26, 7 * z)), x = (u.x + 0.5) * z + ox + k, y = (u.y + 0.5) * z + oy - k;
      if (x < -20 || y < -20 || x > cw + 20 || y > ch + 20 || (G.fogHides && g.lang && G.fogHides(g, u))) continue;
      if (ernst()) G.Ernst.plate(ctx, x, y, 8, u.owner.css || '#333', 1.4); else { ctx.beginPath(); ctx.arc(x, y, 8, 0, 6.2832); ctx.fillStyle = '#f6f1e4'; ctx.fill(); ctx.lineWidth = 1.6; ctx.strokeStyle = u.owner.css || '#333'; ctx.stroke(); }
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
    if (ernst()) G.Ernst.plate(ctx, x, y, 8, 'rgba(14,18,20,.85)', 1.2); else { ctx.beginPath(); ctx.arc(x, y, 8, 0, 6.2832); ctx.fillStyle = '#f6f1e4'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(12,21,32,.85)'; ctx.stroke(); }
    if (good && G.GOOD[good]) drawIcon(ctx, good, x, y, 11); else drawIcon(ctx, 'lux', x, y, 11);
  }
  // the card of an own building in the build menu: what belongs to it
  // an air defence, a gun or a radar: what is in the magazine, and which planes it sees (src/04m_luft.js)
  function flak(g, h, u) {
    let s = ''; const c = u.cls || 0;
    if (c !== 2) {
      const m = g.magMax(u), a = Math.floor(g.ammo(u)), dry = g.isDry(u), ev = g.magEvery(u) / 10, w = c === 3 ? 'Feuerstösse' : 'Raketen';
      s += '<div class="whd">' + sv(c === 1 ? 'abm' : 'sam') + 'Magazin <small>' + a + ' von ' + m + ' ' + w + '</small></div><div class="mag' + (dry ? ' dry' : '') + '"><i style="width:' + Math.round(100 * a / Math.max(1, m)) + '%"></i></div><small class="notes">' +
        (dry ? 'leer, bereit in ' + Math.ceil((u.dryT - g.ticks) / 10) + ' s' : a < m ? '+1 alle ' + (Math.round(ev * 10) / 10).toLocaleString('de-CH') + ' s · voll in ' + Math.ceil((m - g.ammo(u)) * ev) + ' s' : 'voll') + '</small>';
    }
    // the die it rolls at everything that flies into its circle, once (hitOdds)
    const by = { rad: c === 2 ? 1 : u.rad, owner: h, level: c === 2 ? 10 : u.level, cls: c === 2 ? 0 : c }, l = [];
    if (c === 1) for (const t of [UT.ATOM, UT.HYDRO, UT.WARHEAD]) { if (g.samCan(u, t)) l.push([G.ui.plain(t), g.hitOdds(by, t, null)]); }
    else {
      l.push(['Marschflugkörper', g.hitOdds(by, UT.CRUISE, null)]);
      for (const k of G.AIR_KINDS) { const ln = G.modelLine(k); if (!ln) { const q = g.hitOdds(by, k, null); if (q) l.push([k === UT.CAS ? 'A-10' : G.ui.plain(k), q]); continue; } for (let i = 1; i < 6; i++) { const nm = G.modelName(ln, i), q = g.hitOdds(by, k, null, { mk: i }); if (q && nm && !l.some(function (e) { return e[0] === nm; })) l.push([nm, q]); } }
    }
    s += '<div class="whd">' + sv('target') + 'Trefferchance' + (c === 2 ? ' <small>einer Flugabwehr Stufe 10</small>' : c === 1 ? '' : ' <small>' + (by.rad ? 'mit Radar' : 'ohne Radar') + '</small>') + '</div><div class="odds">' + l.map(function (e) { return '<span class="' + (e[1] >= 0.4 ? 'ok' : e[1] >= 0.15 ? 'mid' : 'no') + '">' + e[0] + ' <b>' + Math.round(100 * e[1]) + ' %</b></span>'; }).join('') + '</div>';
    return '<div class="wbox">' + s + '</div>';
  }
  // how well this place is guarded now: the chance to stop one of each before it hits (Game.guardAt)
  function guarded(g, h, u) {
    const l = [['Marschflugkörper', UT.CRUISE, 1], ['Bomber', UT.BOMBER, 1], ['Tarnbomber', UT.STEALTH, 2], ['Atombombe', UT.ATOM, 1]].map(function (e) { const o = g.guardAt(h, u.x, u.y, e[1], null, e[2]); return '<span class="' + (o.stop >= 0.6 ? 'ok' : o.stop >= 0.3 ? 'mid' : 'no') + '">' + e[0] + ' <b>' + Math.round(100 * o.stop) + ' %</b></span>'; });
    return '<div class="wbox"><div class="whd">' + sv('sam') + 'Schutz hier</div><div class="odds">' + l.join('') + '</div></div>';
  }
  function card(g, h, u) { return card1(g, h, u) + (u.built && u.type !== UT.DEFENSE && !(u.type === UT.SAM && u.cls === 3) ? guarded(g, h, u) : ''); }
  function card1(g, h, u) {
    if (G.isField(u)) return G.Hangar.card(g, h, u) + '<div class="wbtns">' + btn('open:hangar', 'Alle Flugplätze') + '</div>';
    if (u.type === UT.FACTORY && u.built) return works(g, h, u) + ((h.tank || 0) >= 1 ? '<div class="wbtns">' + refitBtn(g, h, null, 'tank') + '</div>' : '');
    if (u.type === UT.PORT) return G.Hangar.port(g, h, u);
    if (u.type === UT.SAM && u.built) return flak(g, h, u) + (u.cls === 3 ? '<div class="wbtns">' + btn('take:' + u.id, 'Einsammeln und woanders aufstellen') + '</div>' : '');
    if (u.type === UT.SAM && u.cls === 3) return '<div class="wbtns">' + btn('take:' + u.id, 'Einsammeln und woanders aufstellen', !u.built) + '</div>';
    return '';
  }
  G.Welt = { lines: function (ctx, g, z, ox, oy, v) { if (g.eco && g.phase === 'play') routes(ctx, g, z, ox, oy, v, true); }, good: goodBox, price: priceOf, mat: matNow, ship: ship, icon: icon, hud: hud, open: open, act: act, refresh: refresh, draw: draw, card: function (g, h, u) { css(); const s = card(g, h, u); return s ? '<div id="weCard" class="wein">' + s + '</div>' : ''; }, siteLine: siteLine, cargo: cargo, hide: function () { const e = $('weBar'); if (e) e.hidden = true; G.Warum.hide(); } };
})(globalThis.G = globalThis.G || {});
