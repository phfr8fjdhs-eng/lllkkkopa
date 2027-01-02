// Pixel version, «Rework»: the option «Ernster Look» (2.1.2027, Lenno: «everything a little more serious, like a military
// simulation, but still with some of the arcade»; doku/stil.md). The pictures of units, buildings and explosions stay.
// On: the ground, the sea and the realms calmer and darker, the signs on the map plain, the controls flat and all alike.
// Off: the look as before. Only for the eye: nothing here touches the game.
//
// The calm colours of the map cost no shader and no second pass: one plain see-through sheet lies between the map's canvas
// and the one with everything that moves (a colour mixed in takes strength, light and contrast at once).
(function (G) {
  'use strict';
  const E = G.Ernst = { want: false, on: false };
  E.VEIL = [30, 37, 40, 0.24];                                      // the sheet: its colour and how much of it
  E.LOOK = { pale: 0.06, dull: 0.1, ownSat: 1, coastA: 0.42, foeA: 0.42 };     // instead of the numbers in LOOK (src/06p_rework.js)
  let el = null;
  // want: the option (cfg.ernst); it holds only together with «Rework»
  E.set = function (want) { E.want = !!want; E.tune(); };
  E.tune = function () {
    const on = E.want && !!(G.Rework && G.Rework.on); if (on === E.on) return false;
    E.on = on; css(); if (G.PIXMAP) E.sea(G.PIXMAP, on); document.body.classList.toggle('ernst', on); if (el) el.hidden = !on;
    G.Rework.look(); return true;
  };
  // the sheet under the canvas `cv` (everything that moves), over the map
  E.sheet = function (cv) {
    if (el || !cv || !cv.parentNode) return; const v = E.VEIL;
    el = document.createElement('div'); el.id = 'ernstTuch'; el.hidden = !E.on; el.setAttribute('aria-hidden', 'true');
    el.style.cssText = 'position:absolute;inset:0;pointer-events:none;background:rgba(' + v.join(',') + ')'; cv.parentNode.insertBefore(el, cv);
  };
  // without a canvas of its own for the map (no graphics card): the same sheet painted on it
  E.paint = function (ctx, w, h) { const v = E.VEIL; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = 'rgba(' + v.join(',') + ')'; ctx.fillRect(0, 0, w, h); };
  // a sign of a building: a dark body with a hint of the owner, a thin rim in his colour
  E.sign = function (p) {
    if (p.erK === p.css) return p; const f = function (k, a) { return 'rgb(' + [p.r, p.g, p.b].map(function (v) { return Math.round(v * k + a); }) + ')'; };
    p.erK = p.css; p.erI = f(0.3, 16); p.erR = f(0.72, 40); return p;
  };
  // the plate under a good on the map
  E.plate = function (ctx, x, y, r, rim, w) {
    const q = r * 0.92; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x - q, y - q, 2 * q, 2 * q, 2.5); else ctx.rect(x - q, y - q, 2 * q, 2 * q);
    ctx.fillStyle = '#22292c'; ctx.fill(); ctx.lineWidth = w; ctx.strokeStyle = rim; ctx.stroke();
  };
  // the goods on the map and in the bar: one light tone each on the dark plate
  E.ink = { oel: ['#e2e5e1', '#8f9997'], stahl: ['#b9c3c6', '#838e92'], lux: ['#d0ab55', '#ecd48f'], elek: ['#8272b8', '#a99bd2', '#22292c'] };
  // the shallow water, near by: two steps of the sea itself instead of turquoise (colours of the map's palette, G.PIXMAP.water)
  E.sea = function (P, on) { if (!P.shallow0) P.shallow0 = P.shallowC; P.shallowC = on ? [P.water[1], P.water[2]] : P.shallow0; };
  // The controls (2.1.2027, second round, Lenno: «it looks like a browser game for children, more worth»): steel plates with a
  // light edge and short gold marks in two corners, words in small capitals, thin numbers, one accent. What is chosen gets a
  // gold edge, not a gold slab; only the one thing to do next is filled.
  const CSS = `
    &{--display:"Barlow Condensed","Arial Narrow",sans-serif;--panel:rgba(19,24,27,.95);--panel-solid:#161b1e;--line:rgba(198,208,206,.13);--ink:#e4e8e4;--muted:#8f9a97;--accent:#cfab5b;--accent-ink:#17130a;--good:#86b892;--bad:#d2695b;
      --plate:linear-gradient(180deg,#2b3236,#21272a);--plateUp:linear-gradient(180deg,#353e42,#293034);--edge:rgba(200,212,208,.17);--gold:linear-gradient(180deg,#d8b76c,#b8933f);--pick:rgba(207,171,91,.13);
      --fr:linear-gradient(#cfab5b,#cfab5b) 0 0/14px 1px no-repeat,linear-gradient(#cfab5b,#cfab5b) 0 0/1px 14px no-repeat,linear-gradient(#cfab5b,#cfab5b) 100% 100%/14px 1px no-repeat,linear-gradient(#cfab5b,#cfab5b) 100% 100%/1px 14px no-repeat;}
    & :focus-visible{outline:1px solid var(--accent);outline-offset:1px;}
    & .panel{background:var(--fr),linear-gradient(180deg,rgba(29,35,38,.96),rgba(18,22,25,.96))!important;border:1px solid rgba(198,208,206,.16)!important;border-radius:0!important;box-shadow:0 0 0 1px rgba(6,9,10,.55),0 6px 18px rgba(0,0,0,.35)!important;}
    &(#modalCard|.sheetCard){background:var(--fr),linear-gradient(180deg,#1d2326,#14181b)!important;border:1px solid rgba(198,208,206,.18)!important;border-radius:0!important;box-shadow:0 0 0 1px #07090a,0 18px 60px rgba(0,0,0,.6)!important;padding-bottom:20px;}
    & #modal:not(:has(.bmPage)){background:rgba(8,11,12,.62)!important;}
    & #modalCard>h2,& .sheetHead h2{font:600 19px/1.2 var(--display);letter-spacing:.11em;text-transform:uppercase;color:#eef0ec;}
    & #modalCard>h2{padding-bottom:10px;margin-bottom:10px;border-bottom:1px solid var(--line);}
    & #modalCard h1{font-weight:600;letter-spacing:.09em;text-transform:uppercase;font-size:32px;}
    &(#modalCard h4|#modalCard .h3|#sheetBody h3|.field>label|.lab){font:600 11.5px var(--display);letter-spacing:.15em;text-transform:uppercase;color:var(--muted);}
    & #modalCard h4{display:flex;align-items:center;gap:10px;margin:16px 0 8px;}& #modalCard h4::after{content:"";flex:1;height:1px;background:var(--line);}
    &(.btn|.tbtn|.upbtn|#techFab|.br|.msg.ask button|#weCard .wb|.lbGroups button|#ctrl button|.bmB|#hov .wb|#rmenu .wb|#evac button|#thrustCard button|#digCard button|.keyb|.chipb){border:1px solid var(--edge)!important;border-radius:2px!important;background:var(--plate)!important;color:var(--ink)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.06),0 1px 2px rgba(0,0,0,.35)!important;text-shadow:none!important;font-weight:600!important;letter-spacing:.055em;transition:background .1s,border-color .1s,color .1s;}
    &(.btn|.tbtn|.br|.msg.ask button|#techFab|#ctrl button){text-transform:uppercase;}
    & .btn{font-size:14px;padding-top:9px;padding-bottom:9px;}& #modalCard .btn:not(.ghost){min-height:42px;}
    &(.btn|.tbtn|.upbtn|#techFab|.br|.msg.ask button|#weCard .wb|.lbGroups button|#ctrl button|.bmB|#hov .wb|#rmenu .wb|.keyb|.chipb):hover:not(:disabled){background:var(--plateUp)!important;border-color:rgba(207,171,91,.6)!important;filter:none!important;}
    &(.btn|.tbtn|.upbtn|#techFab|.br|#weCard .wb|#ctrl button|.bmB):active:not(:disabled){background:#1a1f22!important;box-shadow:inset 0 1px 3px rgba(0,0,0,.5)!important;transform:none!important;}
    &(.btn:not(.ghost):not(.alt):not(.danger)|.tbtn|.upbtn|.msg.ask .yes|#weCard .wb.go|.bmB.go|.go.main){background:var(--gold)!important;border-color:#8d7132!important;color:var(--accent-ink)!important;box-shadow:inset 0 1px 0 rgba(255,246,214,.45),0 1px 2px rgba(0,0,0,.4)!important;}
    &(.btn:not(.ghost):not(.alt):not(.danger)|.tbtn|.upbtn|.msg.ask .yes|#weCard .wb.go|.bmB.go):hover:not(:disabled){background:linear-gradient(180deg,#e4c67f,#c49f4a)!important;border-color:#a5863f!important;}
    &(.upbtn .price|.upbtn small|#weCard .wb.go small|.bmB.go small){color:#3a2e10!important;}
    &(.btn.danger|#evac button){background:linear-gradient(180deg,#5a2a24,#43201b)!important;border-color:rgba(210,105,91,.55)!important;color:#f0bdb4!important;}
    &(#weCard .wb|.lbGroups button|#ctrl button|.chipb)[aria-pressed=true]{background:linear-gradient(0deg,var(--pick),var(--pick)),var(--plate)!important;border-color:var(--accent)!important;color:#ecd49a!important;}
    & .seg:not(button){border:1px solid var(--edge);border-radius:0!important;background:#14191b;gap:0;}& .seg:not(button) button{background:none;text-transform:uppercase;font:600 13px var(--display);letter-spacing:.05em;color:var(--muted);border-color:var(--line);}
    & .seg:not(button) button:hover{color:var(--ink);background:rgba(198,208,206,.05);}& .seg:not(button) button[aria-pressed=true]{background:linear-gradient(0deg,var(--accent) 2px,var(--pick) 2px)!important;color:#ecd49a;}
    & #modalCard:has(#mErnst)>.btn.ghost{display:flex;justify-content:space-between;align-items:center;padding:10px 14px;margin-top:5px;text-align:left;}& #modalCard:has(#mErnst)>.btn.ghost::after{content:"";width:6px;height:6px;border:solid var(--muted);border-width:1.5px 1.5px 0 0;transform:rotate(45deg);}& #modalCard:has(#mErnst)>.btn.ghost:hover::after{border-color:var(--accent);}
    & #modalCard input[type=text]{background:#12171a;border:1px solid var(--edge);border-radius:0;}
    & input[type=checkbox]{-webkit-appearance:none;appearance:none;flex:none;position:relative;width:30px;height:16px;margin:0;border:1px solid rgba(200,212,208,.3);border-radius:0!important;background:#12171a;cursor:pointer;transition:background .12s,border-color .12s;}
    & input[type=checkbox]::after{content:"";position:absolute;left:2px;top:2px;width:10px;height:10px;background:#7d8886;transition:transform .12s;}& input[type=checkbox]:checked{border-color:var(--accent);background:rgba(207,171,91,.22);}& input[type=checkbox]:checked::after{transform:translateX(14px);background:#dcbb70;}
    & .check{gap:11px;}
    & input[type=range]:not(#ratio){-webkit-appearance:none;appearance:none;height:22px;background:repeating-linear-gradient(90deg,rgba(200,212,208,.28) 0 1px,transparent 1px 10%) 0 15px/100% 4px no-repeat,linear-gradient(rgba(200,212,208,.28),rgba(200,212,208,.28)) 0 50%/100% 2px no-repeat;}
    & input[type=range]:not(#ratio)::-webkit-slider-runnable-track{background:none;}
    & input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:8px;height:16px;border:1px solid #6f5a29;border-radius:0;background:var(--gold);box-shadow:0 1px 3px rgba(0,0,0,.6);}& #ratio::-webkit-slider-runnable-track{height:3px;border-radius:0;}& #ratio::-webkit-slider-thumb{width:8px;height:16px;border:1px solid #6f5a29;border-radius:0;background:var(--gold);margin-top:-6.5px;}& #ratio::-moz-range-thumb{width:7px;height:15px;border:1px solid #6f5a29;border-radius:0;background:#cfab5b;}
    & input[type=range]::-moz-range-thumb{width:7px;height:15px;border:1px solid #6f5a29;border-radius:0;background:#cfab5b;box-shadow:none;}
    & .setv b{font:600 13px var(--display);color:var(--ink);}& .sw{border-radius:0!important;border:1px solid rgba(0,0,0,.5);}& .sw[aria-pressed=true]{border-color:#0c0f10;box-shadow:0 0 0 1px #0c0f10,0 0 0 2.5px var(--accent);}
    & kbd,&.showKeys [data-key]::after{border-radius:1px!important;border:1px solid rgba(200,212,208,.22)!important;background:#14191b!important;color:#aab4b1!important;font-weight:600;}
    & #tools{padding:2px;}& .tb{width:34px;height:34px;color:#b9c2bf;}& .tb+.tb{border-left:1px solid var(--line);}& .tb:hover{background:rgba(207,171,91,.1);color:#ecd49a;}& .tb svg{width:18px;height:18px;}& #clock{font-weight:600;font-size:16px;letter-spacing:.05em;color:#eef0ec;padding:0 10px 0 9px;}& #bMenu{color:var(--accent);}
    & .stat b{font-size:20px;font-weight:600;text-shadow:none;letter-spacing:.02em;}& .stat>span{width:30px;height:30px;background:none;border:1px solid var(--line);box-shadow:none;border-radius:0!important;}& .stat+.stat{border-left:1px solid var(--line);padding-left:14px;}& .stats{gap:12px;}
    & #statTech b{color:#ecd49a;font-size:17px;}& .stat small,& #atkBox small{letter-spacing:.02em;}
    & #atkBox{background:none;border-top:1px solid var(--line);border-bottom:1px solid var(--line);border-radius:0;padding:8px 0 7px;}& #atkBox b{font-size:23px;font-weight:600;}& #atkBox>div+div{border-left:1px solid var(--line);padding-left:12px;}
    & #popBar{height:5px;border-radius:0;background:repeating-linear-gradient(90deg,transparent 0 calc(10% - 1px),#14191b calc(10% - 1px) 10%),rgba(200,212,208,.12);}& #popHome{background:#7fa9bb;}& #popOut{background:#cf9250;}& #popBar.full #popHome{background:#86b892;}
    & #popBar::after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(90deg,transparent 0 calc(10% - 1px),rgba(16,20,22,.85) calc(10% - 1px) 10%);}
    &(.popRow|.ratio|#lbHead){letter-spacing:.13em;}& .ratio b{font-weight:600;}& #commit:empty{display:none;}& .modes{background:#14191b;border-radius:0;padding:2px;}& .modes button.on{background:var(--pick)!important;}
    & #lbHead{border-bottom:1px solid rgba(207,171,91,.35);padding:8px 10px 7px;color:#b9c2bf;}& .lbrow{padding:5px 10px;border-top-color:rgba(198,208,206,.07);}& .lbrow:hover{background:rgba(198,208,206,.06);}& .lbrow.me{background:linear-gradient(90deg,rgba(207,171,91,.2),rgba(207,171,91,.03));box-shadow:inset 2px 0 0 var(--accent);}& .lbrow i{font:600 12px var(--display);}& .lbrow b{font-weight:600;letter-spacing:.02em;}
    &(.dot|.ldOwn i){border-radius:0;border-color:rgba(8,11,12,.8);}& img.flg{border-radius:0;box-shadow:0 0 0 1px rgba(200,212,208,.18);}
    & #techFab{background:var(--plate)!important;border-color:rgba(207,171,91,.5)!important;height:40px;font-size:14px;}& #techFab svg{color:var(--accent);}
    &(#hotbar button|#hotbar .hb|#einsatz button|#schlag button){background:var(--plate);border:1px solid rgba(200,212,208,.13);box-shadow:inset 0 1px 0 rgba(255,255,255,.05);border-radius:0!important;}&(#hotbar button|#einsatz button|#schlag button):hover:not(:disabled){background:var(--plateUp);border-color:rgba(207,171,91,.6);}
    &(#hotbar button|#einsatz button|#schlag button)[aria-pressed=true],& .gtab[aria-selected=true],& .stab[aria-selected=true]{border-color:var(--accent)!important;background:linear-gradient(0deg,var(--accent) 2px,var(--pick) 2px),var(--plate)!important;}
    & .hkrow{gap:3px;}& #hotbar .hk .hn{letter-spacing:.025em;font-weight:600;}& .hk kbd{left:0;top:0;border-width:0 1px 1px 0!important;min-width:15px;background:rgba(12,16,18,.7)!important;}& .hk span{font-weight:600;color:#d3b26a;}& .hk svg{opacity:.9;}
    &(.hk .own|.own){border-radius:0!important;background:none;color:#aab4b1;}&(.hk .own.ammo|.own.ammo){background:var(--accent);color:var(--accent-ink);}&(.hk .own.ammo.empty|.own.ammo.empty){background:#8a352a;color:#f6dcd6;}
    & .gtabs{align-self:stretch;gap:0;border-bottom:1px solid var(--line);}& #hotbar .gtab{flex:1;padding:5px 10px 6px;background:none!important;border:0!important;box-shadow:none!important;text-transform:uppercase;letter-spacing:.08em;font-size:12px;color:var(--muted);}& #hotbar .gtab:hover:not(:disabled){color:var(--ink);}& #hotbar .gtab[aria-selected=true]{color:#ecd49a;background:linear-gradient(0deg,var(--accent) 2px,var(--pick) 2px)!important;}
    & .msg{border-radius:0;border-left-width:2px;background:rgba(17,22,24,.92);}& .msg.chip button{border-radius:0;}& #toast{border-radius:0!important;border:1px solid var(--edge);border-left:2px solid var(--accent);background:rgba(17,22,24,.95);color:var(--ink);}
    &(#weCard .gi|.hk .mat i|.upMat i|#weBar .gi|.ldRow svg){border-radius:0!important;background:none!important;}& #weBar{padding:2px;}& #weBar .gi{opacity:.95;}
    &(#weShip .mpic|#weCard .mpic){border-radius:0;background:radial-gradient(circle,rgba(200,212,208,.14) .8px,transparent 1.2px) 0 0/10px 10px,linear-gradient(180deg,#465357,#2a3235);border:1px solid var(--line);}
    & #rmenu .rb{border-radius:0;}& #weCard .wtabs{background:#14191b!important;border-radius:0!important;border-bottom:1px solid var(--line);}& #weCard .wtabs button{border-radius:0!important;}
    &(.ic|.item|.scard|.price|#purse|.lvbar|.lvbar i|.pips i|.bar|.hub|.ldRow|.ldX|.ldDig|.sheetCard .item|#weCard .wbox|#weCard .wp|.lbLine|.lbStep|#weCard .hdInf|.modeRow|.segs|.rtSum div|#weCard .pw){border-radius:0!important;}& .hub{border-radius:50%!important;}
    & .item{background:var(--plate);box-shadow:inset 0 1px 0 rgba(255,255,255,.05);border-color:var(--edge);}& .ic{background:#171c1f;border:1px solid var(--line);color:#cdd6d3;}& .scard{background:rgba(207,171,91,.05);border-color:rgba(207,171,91,.35);}&(.item .price|#purse){background:none;}& .sinfo b{font-weight:600;letter-spacing:.03em;}
    & .mapc{border-radius:0!important;border:1px solid var(--edge);background:var(--plate);}& .mapc canvas{filter:saturate(.55) brightness(.82);}& .mapc[aria-pressed=true]{border-color:var(--accent);background:linear-gradient(0deg,var(--accent) 2px,#2c2a20 2px);}& .mapc[aria-pressed=true] b{color:#ecd49a;}
    & .seg.seg:is(button){background:#1d2326;border-radius:0!important;}& .seg:is(button):hover:not(:disabled){background:#2d363a;}& .hub.off{background:#22292c;}
    &(.setsel select|#weCard select){background:#12171a;border:1px solid var(--edge);border-radius:0;}& #weCard .pos,& #weCard .gFour .pos b,& #weCard .gFour .good b{color:#8cc29a;}
    & #modal:has(.bmPage){background:#101416;}
    & #modalCard:has(>.bmPage){border:0!important;padding:0!important;background:radial-gradient(circle,rgba(200,212,208,.07) .8px,transparent 1.2px) 0 0/22px 22px,linear-gradient(180deg,#1a2023,#111517)!important;}
    & .bmPage,& .bmTabs button{--ac:#9dbb9f!important;}& .bmTop{height:52px;background:linear-gradient(180deg,#22292c,#181d20);border-bottom:1px solid #060809;box-shadow:0 1px 0 var(--line);}& .bmH{font-weight:600;font-size:18px;letter-spacing:.13em;text-transform:uppercase;padding-right:10px;}
    & .bmTabs{gap:0;}& .bmTabs button{font-size:14px;letter-spacing:.07em;text-transform:uppercase;border-bottom:0;border-left:1px solid var(--line);}& .bmTabs small{font-size:12px;letter-spacing:0;}& .bmTabs button:hover{color:var(--ink);}& .bmTabs button[aria-pressed=true]{color:#f0dcaa;background:linear-gradient(0deg,var(--accent) 2px,var(--pick) 2px);}& .bmTabs button[aria-pressed=true] svg{fill:var(--accent);}& .bmTabs .dot{border:0;border-radius:0;width:6px;height:6px;background:var(--accent);}
    & .bmGold b{font-weight:600;font-size:18px;}& #techCard .bmX{background:none!important;border:0!important;box-shadow:none!important;top:6px;}
    & .bmEra{background:none;border-left:1px solid rgba(198,208,206,.08);}& .bmEra.on{background:linear-gradient(180deg,rgba(207,171,91,.045),transparent 60%);}& .bmEra span{font-size:11.5px;letter-spacing:.15em;text-transform:uppercase;padding:5px 10px;border-bottom:1px solid var(--line);}& .bmEra.on span{color:#cbb47c;}
    & .bmWires path{stroke:rgba(198,208,206,.26);stroke-width:1.25;}& .bmWires path.can{stroke:rgba(207,171,91,.8);}& .bmWires path.ok{stroke:#9dbb9f;stroke-width:1.75;}
    &(.bmN|.bmW){border:1px solid rgba(198,208,206,.15)!important;border-left:2px solid rgba(198,208,206,.28)!important;border-radius:0!important;background:linear-gradient(180deg,#262d30,#1d2326)!important;box-shadow:0 2px 6px rgba(0,0,0,.3);}& .bmN{max-height:66px;gap:10px;padding-right:8px;}&(.bmN|.bmW):hover{border-color:rgba(207,171,91,.6)!important;}
    &(.bmN|.bmW).ok{border-left-color:#9dbb9f!important;background:linear-gradient(90deg,rgba(157,187,159,.17),rgba(157,187,159,.04)),#1f2628!important;}&(.bmN|.bmW).can{border-color:rgba(207,171,91,.5)!important;border-left-color:var(--accent)!important;background:linear-gradient(90deg,rgba(207,171,91,.16),rgba(207,171,91,.03)),#212729!important;}& .bmN.run{border-left-color:#7fa9bb!important;background:linear-gradient(90deg,rgba(127,169,187,.2),rgba(127,169,187,.04)),#1f2628!important;}
    &(.bmN.lock|.bmN.time){color:#8f9a97;box-shadow:none;}& .bmF{width:40px;height:40px;border-radius:0!important;background:#14191b;border:1px solid var(--line);}& .bmT b{font-size:15px;letter-spacing:.015em;overflow-wrap:break-word;hyphens:auto;}& .bmT em{font-size:10.5px;letter-spacing:.1em;text-transform:uppercase;color:#9aa5a2;}& .bmT small{font-size:12.5px;}
    &(.bmN|.bmW).sel{outline:1px solid #ecd49a;outline-offset:2px;}&(.bmOk|.bmQ|.bmHelp){border-radius:0;}& .bmOk{right:-1px;top:-1px;width:15px;height:15px;font-size:11px;line-height:15px;background:#9dbb9f;}& .bmQ{right:-1px;top:-1px;background:#7fa9bb;}& .bmN u{border-radius:0;height:2px;background:#7fa9bb;}
    & .bmSide{background:rgba(10,13,14,.5);}& .bmBox{border-radius:0!important;border:1px solid var(--line);background:linear-gradient(180deg,rgba(40,47,50,.6),rgba(26,31,33,.6));}& .bmIdle,& .bmNone{border-radius:0!important;}& .bmBig{font-weight:600;letter-spacing:.03em;}&(.bmPic|.model .bmF){border-radius:0!important;background:radial-gradient(circle,rgba(200,212,208,.16) .8px,transparent 1.2px) 0 0/12px 12px,radial-gradient(circle,#4d5a5e,#262e31);}&(.bmQu button|.bmFoes button|.bmVs button|.bmFund button|.inT){border-radius:0;}& .bmRun u{border-radius:0;height:3px;}& .bmRun u i{background:#7fa9bb;}
    &(#techCard .tuni|#techCard .tunirow|.tunibox){border-radius:0!important;}& .toprow,& #ctrl .forces{border-radius:0;}
    &(#weCard *|#modalCard .opt|#rmenu *|#hov *|.msg *|#weShip *|#digBar button|#pacBar button|#weBar button):not(i):not(svg):not(em){border-radius:0!important;}
    & #weCard .wtabs{padding:0 48px 0 0;gap:0;background:linear-gradient(180deg,#22292c,#181d20)!important;border-bottom:1px solid var(--line);}& #weCard .wtabs button{height:42px;padding:0 15px;background:none!important;border:0!important;border-right:1px solid var(--line)!important;box-shadow:none!important;color:var(--muted)!important;text-transform:uppercase;letter-spacing:.07em;}& #weCard .wtabs button:hover{color:var(--ink)!important;}& #weCard .wtabs button[aria-pressed=true]{color:#f0dcaa!important;background:linear-gradient(0deg,var(--accent) 2px,var(--pick) 2px)!important;}
    & #alarm{box-shadow:inset 0 0 0 2px rgba(210,105,91,.75),inset 0 0 46px rgba(170,50,38,.32)!important;background:none!important;}
    & .msg.chip .go{background:none!important;border:0!important;box-shadow:none!important;padding:0 4px;}& .msg.chip button{background:var(--plate);border:1px solid var(--edge);}
  `;
  let made = false;
  function css() {
    if (made) return; made = true;
    const st = document.createElement('style'); st.id = 'ernstCss';
    // «&» stands for body.ernst; «&(a|b)» for the same rule on several things
    let out = '', i = 0; for (let k; (k = CSS.indexOf('&(', i)) >= 0;) {
      let e = k + 2, d = 1; while (d) { const c = CSS[e++]; d += c === '(' ? 1 : c === ')' ? -1 : 0; }
      const rest = CSS.slice(e).match(/^[^,{]*/)[0]; out += CSS.slice(i, k) + CSS.slice(k + 2, e - 1).split('|').map(function (x) { return '& ' + x + rest; }).join(','); i = e + rest.length;
    }
    st.textContent = (out + CSS.slice(i)).replace(/&/g, 'body.ernst').replace(/\n\s*/g, '');
    document.head.appendChild(st);
  }
})(globalThis.G = globalThis.G || {});
