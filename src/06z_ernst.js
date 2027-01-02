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
  let made = false;
  function css() {
    if (made) return; made = true;
    const B = 'body.ernst', st = document.createElement('style'), BT = [' .btn', ' .tbtn', ' .upbtn', ' #techFab', ' .br', ' .msg.ask button', ' #weCard .wb', ' .lbGroups button', ' #ctrl button'].map(function (s) { return B + s; }).join(',');
    st.id = 'ernstCss';
    st.textContent =
      // one font, also for the numbers; graphite, thin lines, one accent
      B + '{--display:"Barlow Condensed","Arial Narrow",sans-serif;--panel:rgba(20,25,28,.94);--panel-solid:#171c1f;--line:rgba(198,208,206,.15);--ink:#e6e9e6;--muted:#98a29f;--accent:#d0ab55;--accent-ink:#191509;--good:#7fb98a;--bad:#d9695c;}' +
      B + ' .panel{border:1px solid rgba(198,208,206,.2)!important;border-radius:3px!important;box-shadow:0 2px 10px rgba(0,0,0,.35)!important;}' +
      B + ' #modalCard,' + B + ' .sheetCard{background:#171c1f!important;border:1px solid rgba(198,208,206,.2)!important;border-radius:4px!important;box-shadow:0 10px 40px rgba(0,0,0,.5)!important;}' +
      B + ' .stat b{text-shadow:none;letter-spacing:.01em;}' + B + ' .stat>span{background:rgba(198,208,206,.07);box-shadow:none;border-radius:3px!important;}' +
      // the buttons: flat, one height of corner, one border; the main one in the accent
      BT + '{border:1px solid rgba(198,208,206,.2)!important;border-radius:3px!important;background:#262d31!important;color:var(--ink)!important;box-shadow:none!important;text-shadow:none!important;letter-spacing:.02em;transition:background .1s,border-color .1s;}' +
      BT.replace(/,|$/g, function (m) { return ':hover:not(:disabled)' + m; }) + '{background:#323b40!important;border-color:rgba(198,208,206,.38)!important;filter:none!important;}' +
      BT.replace(/,|$/g, function (m) { return ':active:not(:disabled)' + m; }) + '{background:#1d2326!important;transform:none!important;}' +
      [' .btn:not(.ghost):not(.alt):not(.danger)', ' .tbtn', ' .upbtn', ' .msg.ask .yes', ' #weCard .wb.go', ' .lbGroups button[aria-pressed=true]'].map(function (s) { return B + s; }).join(',') + '{background:var(--accent)!important;border-color:var(--accent)!important;color:var(--accent-ink)!important;}' +
      [' .btn:not(.ghost):not(.alt):not(.danger)', ' .tbtn', ' .upbtn', ' .msg.ask .yes', ' #weCard .wb.go'].map(function (s) { return B + s + ':hover:not(:disabled)'; }).join(',') + '{background:#ddbb69!important;}' +
      B + ' .btn.danger{border-color:rgba(217,105,92,.6)!important;color:#eb9a90!important;}' + B + ' #weCard .wb[aria-pressed=true],' + B + ' #ctrl button[aria-pressed=true]{border-color:var(--accent)!important;color:var(--accent)!important;}' +
      B + ' #techFab{border-color:rgba(208,171,85,.55)!important;}' +
      B + ' .seg button[aria-pressed=true]{background:var(--accent)!important;}' +
      // the build bar: plain fields side by side
      B + ' #hotbar button,' + B + ' #hotbar .hb{background:#22292c;border:1px solid rgba(198,208,206,.14);box-shadow:none;border-radius:3px!important;}' + B + ' #hotbar button:hover:not(:disabled){background:#2d363a;border-color:rgba(198,208,206,.34);}' +
      B + ' #hotbar button[aria-pressed=true]{border-color:var(--accent);background:#37321f;}' +
      B + ' .tb:hover{background:rgba(198,208,206,.1);}' + B + ' .msg{border-radius:3px;background:rgba(20,25,28,.92);}' + B + ' #toast{border-radius:3px;}' +
      B + ' #weCard .gi,' + B + ' .hk .mat i,' + B + ' .upMat i,' + B + ' #weBar .gi{border-radius:3px!important;background:#2b3337!important;}' +
      // windows: their blue grounds and their corners (the colours that say something stay: done, running, missing)
      B + ' #rmenu.panel,' + B + ' #weCard .wtabs{background:#1c2225!important;}' +
      B + ' #modal:has(.bmPage){background:#12171a;}' + B + ' #modalCard:has(>.bmPage){background:#151a1d!important;border:0!important;border-radius:0!important;}' +
      B + ' .bmN:not(.ok):not(.can):not(.run),' + B + ' .bmW:not(.ok){background:#22292c;border-color:rgba(198,208,206,.16);}' + B + ' .bmN.lock,' + B + ' .bmN.time{color:#a7b0ad;}' +
      [' .bmN', ' .bmF', ' .bmW', ' .bmBox', ' .bmPic', ' .bmB', ' .sheetCard .item', ' #weCard .wbox', ' #weCard .wp', ' .lbLine', ' .lbStep', ' #weCard .hdInf', ' .item', ' .modeRow', ' .segs', ' .mapc'].map(function (s) { return B + s; }).join(',') + '{border-radius:3px!important;}' +
      B + ' .bmB.go,' + B + ' .go.main{background:var(--accent)!important;box-shadow:none!important;color:var(--accent-ink)!important;}' +
      B + ' .model .bmF,' + B + ' .bmPic{background:radial-gradient(circle,#66767c,#333d41);}' + B + ' #techCard .bmX{background:none!important;border-color:transparent!important;}' +
      B + ' .seg{background:#22292c;border-radius:3px!important;}' + B + ' .seg:hover:not(:disabled){background:#2d363a;}' + B + ' .hub.off{background:#22292c;}' +
      B + ' #hov .wb{background:#2a3236;border-color:rgba(198,208,206,.28);}' + B + ' #hov .wb:hover{background:#353f44;}' + B + ' .setsel select,' + B + ' #weCard select{background:#22292c;border-color:rgba(198,208,206,.2);}' +
      B + ' #statTech b{color:var(--accent);}' + B + ' .toprow,' + B + ' #ctrl .forces{border-radius:3px;}' +
      B + ' #weCard .pos,' + B + ' #weCard .gFour .pos b,' + B + ' #weCard .gFour .good b{color:#8cc29a;}' +
      B + ' input[type=checkbox]{border-radius:2px!important;}';
    document.head.appendChild(st);
  }
})(globalThis.G = globalThis.G || {});
