(function (G) {
  'use strict';
  // «Rework»: a base in an ally's land on the screen (src/04r_pacht.js). Right click on an ally, «Stützpunkt anfragen»:
  // a circle is drawn on their land with the finger or the mouse, the rent is chosen, and what the country will probably
  // say is written beside it. The bases there are lie on the map as a dashed ring in the colour of the guest.
  const Q = G.Pacht = { on: false }, fmt = G.fmt, $ = function (id) { return document.getElementById(id); }, esc = function (s) { return G.ui.esc(s); };
  const BID = [0.7, 1, 1.4, 2];
  let bar = null, who = 0, c = null, bid = 1, down = null, shown = '';   // c: { x, y, r } the circle
  const fingers = new Map(), game = function () { return G.ui && G.ui.game; };
  const at = function (e) { const v = G.ui.view, r = $('cv').getBoundingClientRect(); return [(e.clientX - r.left - v.cw / 2) / v.cam.z + v.cam.x, (e.clientY - r.top - v.ch / 2) / v.cam.z + v.cam.y]; };
  const lives = function () { const g = game(); return !!(g && g.eco && g.phase === 'play' && g.human && g.human.alive && g.players[who] && g.human.allies.has(who)); };
  const mine = function (g, h, q) { return (g.pacht || []).filter(function (e) { return e.g === h.id && e.h === q.id; }); };
  // the row in the menu of an ally
  Q.row = function (g, h, q, btn) {
    const l = mine(g, h, q), a = (h.pacAsk || []).filter(function (e) { return e.q === q.id; }).pop(); let s = '';
    for (const e of l) s += btn('order:' + G.Menu.cmd({ k: 'leasend', id: e.id }) + ':1', '<b>Aufgeben</b><small>' + fmt(e.rent) + '/min</small>', { tip: 'Der Stützpunkt endet, die Gebäude dort gehen an ' + q.name });
    s += btn('pacht', '<b>' + (l.length ? 'Noch einen' : 'Stützpunkt anfragen') + '</b><small>Fläche zeichnen</small>', { off: !!a && !a.ans, tip: 'Du zeichnest eine Fläche und bietest Pacht. Dort kannst du bauen, bewacht wird sie von ' + q.name });
    return '<div class="rmRow"><span class="rmIc">' + G.ui.svg('port', 20) + '</span><div><small>Stützpunkt' + (a && !a.ans ? ' <i>' + esc(q.name) + ' überlegt …</i>' : a && a.ans === 2 ? ' <i>' + esc(a.why) + '</i>' : '') + '</small><div class="rmSeg">' + s + '</div></div></div>';
  };
  function make() {
    if (bar) return;
    const st = document.createElement('style');
    st.textContent = '#pacBar{position:absolute;left:50%;bottom:calc(var(--uiPad,10px) + 6px);transform:translateX(-50%);z-index:30;width:min(620px,calc(100% - 20px));padding:12px;display:grid;gap:9px}#pacBar[hidden]{display:none}#pacBar p{margin:0;font:600 15px var(--display);color:var(--ink)}#pacBar small{display:block;color:var(--muted);font:500 12.5px var(--display)}' +
      '#pacBar div{display:flex;gap:6px;flex-wrap:wrap}#pacBar button{flex:1 1 auto;min-height:44px;padding:4px 12px;border:1px solid var(--line);border-radius:9px;background:rgba(255,255,255,.05);color:var(--ink);font:600 14px var(--display);cursor:pointer}#pacBar button[aria-pressed=true]{border-color:var(--accent);background:rgba(244,183,64,.2)}#pacBar button:disabled{opacity:.45;cursor:default}' +
      '#pacBar .pgo{background:var(--accent);color:#1b1405;border-color:transparent}#pacBar .ok{color:var(--good,#7fd68a)}#pacBar .no{color:var(--bad,#ff8f7d)}body.leasing #ctrl,body.leasing #hotbar,body.leasing #techFab{visibility:hidden!important}body.leasing #cv{cursor:crosshair}';
    document.head.appendChild(st);
    bar = document.createElement('div'); bar.id = 'pacBar'; bar.className = 'panel'; bar.hidden = true; $('cv').parentNode.appendChild(bar);
    bar.addEventListener('click', function (e) {
      const b = e.target.closest('button'); if (!b) return; const a = b.dataset.p;
      if (a === 'end') Q.stop(); else if (a === 'go') { const o = offer(); if (o && !o.hard) { G.ui.order({ k: 'lease', p: who, x: Math.round(c.x), y: Math.round(c.y), r: c.r, v: o.rent, say: 'Anfrage an ' + game().players[who].name + ' geschickt' }); Q.stop(); } } else { bid = +a; paint(); }
    });
    const cv = $('cv');
    cv.addEventListener('pointerdown', function (e) {
      if (!Q.on || (e.pointerType === 'mouse' && e.button !== 0)) return;
      fingers.set(e.pointerId, 1); if (fingers.size > 1) { down = null; return; }
      e.stopImmediatePropagation(); e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) { /* gone already */ }
      const p = at(e); down = e.pointerId; c = { x: p[0], y: p[1], r: G.pachtR(game(), 0) }; paint();
    }, true);
    cv.addEventListener('pointermove', function (e) { if (!Q.on || e.pointerId !== down) return; e.stopImmediatePropagation(); const p = at(e); c.r = G.pachtR(game(), Math.hypot(p[0] - c.x, p[1] - c.y)); paint(); }, true);
    const up = function (e) { fingers.delete(e.pointerId); if (!Q.on || e.pointerId !== down) return; down = null; e.stopImmediatePropagation(); paint(); };
    cv.addEventListener('pointerup', up, true); cv.addEventListener('pointercancel', up, true);
    document.addEventListener('keydown', function (e) { if (Q.on && e.key === 'Escape') { e.stopImmediatePropagation(); e.preventDefault(); Q.stop(); } }, true);
  }
  // the offer as it stands: what it costs, what cannot work, what the country will probably say
  function offer() {
    const g = game(), h = g.human, q = g.players[who]; if (!c) return null;
    const x = Math.round(c.x), y = Math.round(c.y), fair = g.leaseFair(q, g.leaseLand(q, x, y, c.r)), rent = Math.round(fair * bid), hard = g.leaseHard(h, q, x, y, c.r);
    return { fair: fair, rent: rent, hard: hard, mind: hard ? '' : g.leaseMind(h, q, x, y, c.r, rent) };
  }
  function paint() {
    if (!Q.on) return; const g = game(), q = g.players[who], o = offer();
    let s = '<p>' + (o ? 'Pacht pro Minute' : 'Zeichne einen Kreis auf das Land von ' + esc(q.name) + ': drücken und ziehen.') + '<small>' + (o ? 'Du hast +' + fmt((g.human.income || 0) * 60) + ' pro Minute. Du kannst den Kreis nochmals zeichnen.' : 'Dort kannst du Hafen, Flugplatz, Silo, Flugabwehr und Radar bauen. Bewacht wird es von ' + esc(q.name) + ', nicht von dir.') + '</small></p>';
    if (o) s += '<div>' + BID.map(function (b) { return '<button type="button" data-p="' + b + '" aria-pressed="' + (b === bid) + '">' + fmt(o.fair * b) + '</button>'; }).join('') + '</div><small class="' + (o.hard || o.mind ? 'no' : 'ok') + '">' + esc(o.hard || (o.mind ? 'Sagt wohl nein: ' + o.mind : q.type === G.PT.HUMAN ? q.name + ' entscheidet selbst' : 'Sagt wohl ja')) + '</small>';
    s += '<div><button type="button" data-p="end">Abbrechen</button><button type="button" class="pgo" data-p="go"' + (!o || o.hard ? ' disabled' : '') + '>Anfragen</button></div>';
    if (s !== shown) { shown = s; bar.innerHTML = s; }
  }
  Q.start = function (id) {
    who = id; if (!lives()) return; make(); if (G.Krieg && G.Krieg.on) G.Krieg.tool(false);
    Q.on = true; c = null; bid = 1; down = null; shown = ''; fingers.clear(); bar.hidden = false; document.body.classList.add('leasing'); paint();
  };
  Q.stop = function () { Q.on = false; c = null; down = null; if (bar) bar.hidden = true; document.body.classList.remove('leasing'); };
  Q.hud = function () { if (Q.on) { if (lives()) paint(); else Q.stop(); } };
  function ring(ctx, e, z, ox, oy, col, name) {
    const x = e.x * z + ox, y = e.y * z + oy, r = e.r * z; if (r < 3) return;
    ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.globalAlpha = 0.13; ctx.fillStyle = col; ctx.fill(); ctx.globalAlpha = 0.6; ctx.lineWidth = 4; ctx.strokeStyle = '#10151d'; ctx.setLineDash([9, 6]); ctx.stroke(); ctx.globalAlpha = 1; ctx.lineWidth = 2; ctx.strokeStyle = col; ctx.stroke();
    if (name && r > 34) { ctx.setLineDash([]); ctx.font = '600 12px Barlow Semi Condensed, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = '#10151d'; ctx.strokeText(name, x, y - r - 6); ctx.fillStyle = '#fff'; ctx.fillText(name, x, y - r - 6); }
    ctx.restore();
  }
  // on the map: every base that concerns the player, and the circle being drawn
  Q.draw = function (ctx, g, z, ox, oy) {
    const h = g.human; for (const e of g.pacht || []) if (e.g === h.id || e.h === h.id) ring(ctx, e, z, ox, oy, g.players[e.g].css, e.g === h.id ? 'Dein Stützpunkt' : 'Stützpunkt von ' + g.players[e.g].name);
    if (Q.on && c) ring(ctx, c, z, ox, oy, offer().hard ? '#ff7a66' : '#f4b740', '');
  };
})(globalThis.G = globalThis.G || {});
