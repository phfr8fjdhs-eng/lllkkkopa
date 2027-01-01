// «Rework», 31.12.2026 (Lenno: «Bauen bei Rechtsklick muss weg», «Verbündeten Truppen oder Geld schicken viel cleaner»):
// the card at the pointer that the right button (or a tap on foreign land) opens, in place of the circle menu. It holds
// only what makes sense there:
//   ally      gold, troops and weapons in amounts, trade; no attack, no boat, no building
//   others    attack, boat; on a building or ship of theirs the weapons that reach it (G.Menu.arms, src/07_ui.js passOf)
//   own land  trenches, economy; an own building opens its own card (src/07_ui.js, openBuild)
//   own ship  what it may hunt, refitting (src/07e_welt.js)
// Reads the game (the mirror of the worker) and never changes it; orders go through G.ui.order.
(function (G) {
  'use strict';
  const M = G.Menu = {}, UT = G.UT, PT = G.PT, fmt = G.fmt, $ = function (id) { return document.getElementById(id); };
  let at = null, drawn = '', openAt = 0;      // at: { tile, x, y, u: the building or ship, q: whose }
  const btn = function (act, text, o) { o = o || {}; return '<button type="button" data-m="' + act + '"' + (o.cls ? ' class="' + o.cls + '"' : '') + (o.off ? ' disabled' : '') + (o.tip ? ' title="' + G.ui.esc(o.tip) + '"' : '') + '>' + text + '</button>'; };
  const row = function (icon, name, cells, note) { return '<div class="rmRow"><span class="rmIc" title="' + name + '">' + G.ui.svg(icon, 20) + '</span><div><small>' + name + (note ? ' <i>' + note + '</i>' : '') + '</small><div class="rmSeg">' + cells + '</div></div></div>'; };
  const amt = function (act, share, text, off) { return btn(act, '<b>' + share + '</b><small>' + text + '</small>', { off: off }); };
  // who can be sent a plane, newest kind first: [type, model, field, how many of it]
  function planes(g, h) {
    const l = new Map();
    for (const u of h.units) if (G.isField(u)) for (const k of G.AIR_KINDS) g.planesAt(u, k).forEach(function (n, m) { if (n > 0) { const e = l.get(k * 10 + m); if (e) e[3] += n; else l.set(k * 10 + m, [k, m, u.id, n]); } });
    return Array.from(l.values()).sort(function (a, b) { return b[0] * 10 + b[1] - a[0] * 10 - a[1]; }).slice(0, 4);
  }
  function ally(g, h, q) {
    const rich = g.opts.infiniteGold, gold = Math.min(h.gold, 1e12), room = g.roomFor(q), P = planes(g, h), U = G.ui;
    let arms = '';
    for (const t of G.GIFT) if (!G.langCut(t) || t === UT.SRBM) { const c = g.cost(h, t); arms += btn('arms:' + t, '<b>' + U.plain(t) + '</b><small>' + fmt(c) + '</small>', { off: !rich && h.gold < c, tip: 'Du bezahlst, der Verbündete feuert sie gratis ab' }); }
    for (const p of P) arms += btn('plane:' + p[0] + ':' + p[1] + ':' + p[2], '<b>' + (G.modelLine(p[0]) ? G.modelName(G.modelLine(p[0]), p[1]) : U.plain(p[0])) + '</b><small>du hast ' + p[3] + '</small>', { tip: 'Ein Flugzeug fliegt hin und gehört dann ' + q.name });
    return row('gold', 'Geld schicken', [10, 25, 50].map(function (k) { return amt('gold:' + k, k + ' %', fmt(gold * k / 100), gold < 10); }).join('')) +
      row('troops', 'Truppen schicken', [10, 25, 50].map(function (k) { return amt('troops:' + k, k + ' %', U.fmtT(Math.min(h.troops * k / 100, room)), room < 10); }).join(''), room < h.troops / 2 ? 'Platz für ' + U.fmtT(room) : '') +
      row('cruise', 'Waffen schicken', arms) + (G.Pacht ? G.Pacht.row(g, h, q, btn) : '');
  }
  function foe(g, h, q, a) {
    const U = G.ui; let s = '', at2 = '';
    if (a.canAttack) at2 += btn('attack', U.svg('sword', 18) + '<span><b>Angreifen</b><small>' + Math.round(U.ratio * 100) + ' % · ' + U.fmtT(h.troops * U.ratio) + '</small></span>', { cls: 'go' });
    if (a.boat) at2 += btn('boat', U.svg('boat', 18) + '<span><b>Boot</b><small>' + U.fmtT(h.troops * U.ratio) + '</small></span>', { cls: a.canAttack ? '' : 'go' });
    if (at2) s += '<div class="rmGo">' + at2 + '</div>';
    if (q && g.oilSites(q) && g.warsOf(q).some(function (o) { return o !== h && o.type !== PT.BOT; }) && !g.atWar(h, q)) s += '<div class="rmGo">' + G.Handel.help(g, h, q, function (act, text, off) { return btn('we:' + act, text, { off: off, tip: 'Es kämpft um sein Öl. Hilfst du, liefert es dir Öl zum halben Preis' }); }) + '</div>';
    if (at2) return s;
    if (a.why && !(at.u && M.arms)) s += '<p class="rmNo">' + U.esc(a.why) + '</p>' + (a.locked ? '<div class="rmGo">' + btn('tech', 'Zur Forschung') + '</div>' : '');
    return s;
  }
  function html(g) {
    const h = g.human, U = G.ui, q = at.q, a = g.actionsAt(h, at.tile), T = g.ticks; let head = '', body = '', foot = '';
    if (at.u && at.u.owner === h && at.u.type === UT.WARSHIP) { head = '<b>' + U.nameShip(at.u) + '</b>'; body = G.Welt.shipMenu ? G.Welt.shipMenu(g, h, at.u, btn) : ''; }
    else if (q && q !== h) {
      const al = h.allies.get(q.id), war = g.atWar(h, q), bot = q.type === PT.BOT;
      head = '<b>' + (q.flag ? G.flagOf(q.flag) + ' ' : '') + U.esc(q.name) + '</b><small class="' + (al ? 'ok' : war ? 'no' : '') + '">' + (al ? 'Verbündet, noch ' + U.clock((al.end - T) / 10) : war ? 'Im Krieg mit dir' : bot ? 'Stamm' : 'Neutral') + ' · ' + G.troopsSeen(g, q) + ' Truppen</small>';
      body = al ? ally(g, h, q) : (at.u ? (M.arms ? M.arms(g, h, at.u, btn) : '') : '') + foe(g, h, q, a);
      if (!al && !bot) foot += war ? btn('do:peace', q.peace && q.peace[h.id] > T ? 'Frieden annehmen' : 'Frieden anbieten') : btn('do:ally', 'Bündnis anfragen', { off: !g.canRequestAlliance(h, q) });
      if (al) foot += btn('do:renew', 'Verlängern');
      if (!bot && !war) foot += btn('trade', 'Handel');
      foot += btn('info', 'Mehr …'); if (al) foot += btn('do:break', 'Brechen', { cls: 'danger' });
    } else if (q === h) { head = '<b>Dein Land</b><small>' + U.groundName(at.tile).split(' · ')[0] + '</small>'; body = '<small class="rmNo">Gebäude ausbauen: anklicken. Neue baust du mit der Leiste unten.</small>'; foot = btn('dig', 'Graben ziehen') + btn('eco', 'Wirtschaft') + btn('info', 'Mein Land'); }
    else if (a.land) { head = '<b>' + (g.fallout[at.tile] ? 'Verstrahltes Land' : 'Freies Land') + '</b><small>' + U.groundName(at.tile) + '</small>'; body = foe(g, h, null, a); }
    else { head = '<b>Meer</b>'; body = h.cnt[UT.WARSHIP] > 0 ? '<div class="rmGo">' + btn('ship', U.svg('warship', 18) + '<span><b>Schiff hierher</b><small>das nächste freie</small></span>', { cls: 'go' }) + '</div>' : '<small class="rmNo">Schiffe baust du mit der Leiste unten.</small>'; }
    return '<div class="rmHead"><div>' + head + '</div>' + btn('close', U.svg('close', 16), { cls: 'x', tip: 'Schliessen' }) + '</div>' + body + (foot ? '<div class="rmFoot">' + foot + '</div>' : '');
  }
  // the weapons that reach the building or ship u: name, chance and effect, price; a click fires (src/04m_luft.js, 04n_bomben.js)
  M.arms = function (g, h, u, btn) {
    const U = G.ui, sea = u.type >= UT.WARSHIP, tile = Math.round(u.y) * g.W + Math.round(u.x), l = []; let near = '';
    for (const t of sea ? [UT.FIGHTER] : [UT.CRUISE, UT.FIGHTER, UT.BOMBER, UT.STEALTH, UT.ATOM, UT.HYDRO]) {
      const c = g.buildCheck(h, t, tile, 0); if (/^Braucht Forschung/.test(c.why)) continue;
      const poor = c.why === 'Zu wenig Gold', plane = G.isPlane(t), mk = plane ? c.buy || !c.silo ? g.bestMk(h, t) : g.fieldMk(c.silo, t) : 0, ln = plane && G.modelLine(t);
      if (!c.ok && !poor) { if (!near) near = U.plain(t) + ': ' + c.why; continue; }
      const ps = U.passOf(c, t, tile), name = ln ? G.modelName(ln, mk) : U.plain(t), n = t === UT.FIGHTER && c.pair > 1 ? c.pair + ' × ' : '';
      l.push(btn('order:' + M.cmd({ k: 'build', u: t, t: tile, say: name + ' gestartet' }), ((G.Steam && G.Steam.orderPic(t, mk, 0, h, 46)) || U.svg(t === UT.FIGHTER ? 'jet' : t === UT.BOMBER ? 'bomber' : t === UT.STEALTH ? 'stealth' : t === UT.ATOM ? 'atom' : t === UT.HYDRO ? 'hydro' : 'cruise', 22)) + '<b>' + n + name + (c.buy ? ' kaufen' : '') + '</b><em>' + (c.cost ? fmt(c.cost) : 'gratis') + '</em><small class="' + (!ps ? '' : ps.through >= 0.6 ? 'ok' : ps.through >= 0.3 ? 'mid' : 'no') + '">' + (ps ? ps.text : 'schiesst aus der Ferne und kehrt um') + '</small>', { off: !c.ok, tip: c.why || '' }));
    }
    return l.length ? '<div class="rmArm">' + l.join('') + '</div>' : '<small class="rmNo">' + (near ? U.esc(near) : 'Noch keine Waffe erforscht, die dort hinreicht.') + '</small>';
  };
  M.open = function (tile, sx, sy, u) {
    const g = G.ui.game, h = g.human, e = box(); if (tile < 0) return;
    const o = u ? u.owner : g.owner[tile] ? g.players[g.owner[tile]] : null;
    at = { tile: tile, x: sx, y: sy, u: u || null, q: o }; drawn = ''; openAt = performance.now();
    if (!h.alive) { if (o) G.ui.openInfo(o.id); at = null; return; }
    e.hidden = false; G.ui.view.mark = u ? u.tile : tile; M.refresh(true); G.ui.snd('open');
  };
  M.close = function () { if (!at) return; at = null; const e = $('rmenu'); if (e) e.hidden = true; if (G.ui.view) G.ui.view.mark = -1; };
  // with the readouts: only what changed is written, a click on a button is never lost
  M.refresh = function (now) {
    const g = G.ui.game; if (!at) return; if (!g || g.phase !== 'play' || !g.human.alive || (at.u && !at.u.active) || (at.q && !at.q.alive)) { M.close(); return; }
    const e = box(), s = html(g); if (s !== drawn) { drawn = s; G.ui.put(e, s); }
    if (now) { const v = G.ui.view, w = e.offsetWidth, k = e.offsetHeight; let x = at.x + 14, y = at.y - 24; if (x + w > v.cw - 8) x = at.x - w - 14; e.style.left = Math.max(8, Math.min(x, v.cw - w - 8)) + 'px'; e.style.top = Math.max(8, Math.min(y, v.ch - k - 8)) + 'px'; }
  };
  function act(what) {
    const a = what.split(':'), U = G.ui, g = U.game, h = g.human, q = at.q, t = at.tile, o = U.order;
    switch (a[0]) {
      case 'gold': o({ k: 'don', p: q.id, g: 'gold', r: +a[1] / 100, say: 'Gold an ' + q.name + ' geschickt' }); return;       // (it stays open: send more)
      case 'troops': o({ k: 'don', p: q.id, g: 'troops', r: +a[1] / 100, say: U.fmtT(Math.min(h.troops * a[1] / 100, g.roomFor(q))) + ' Truppen an ' + q.name + ' geschickt' }); return;
      case 'arms': o({ k: 'arms', p: q.id, u: +a[1], say: U.plain(+a[1]) + ' an ' + q.name + ' geliefert' }); return;
      case 'plane': o({ k: 'pmove', s: +a[3], u: +a[1], m: +a[2], n: 1, p: q.id, say: 'Flugzeug fliegt zu ' + q.name }); return;
      case 'attack': U.strikeAt(t); break;
      case 'boat': U.strikeAt(t, { sea: 1, say: 'Boot läuft aus' }); break;
      case 'ship': o({ k: 'ship', t: t, say: 'Kriegsschiff nimmt Kurs' }); break;
      case 'prey': o({ k: 'prey', l: [at.u.id], b: +a[1], y: +a[2] }); return;
      case 'refit': o({ k: 'refit', s: at.u.id, u: 0, say: g.nearYard(h, at.u) ? 'Wird umgerüstet' : 'Fährt in den Hafen und rüstet um' }); break;
      case 'home': o({ k: 'dock', s: at.u.id, t: -1, say: 'Läuft in den Hafen ein' }); break;
      case 'sel': U.view.shipSel = at.u.id; G.Welt.ship(g, U.view); break;
      case 'tech': M.close(); U.showTech(); return;
      case 'dig': M.close(); G.Krieg.tool(true); return;
      case 'eco': M.close(); G.Welt.open(a[1] || 'fin'); return;
      case 'trade': M.close(); G.Handel.pick(q.id); G.Welt.open('handel'); return;
      case 'info': M.close(); U.openInfo((q || h).id); return;
      case 'do': M.close(); U.infoAct(q.id, a[1]); return;
      case 'order': o(JSON.parse(decodeURIComponent(a[1]))); if (a[2]) return; break;
      case 'we': M.close(); G.Welt.act(a.join(':')); return;
      case 'pacht': if (G.Pacht) { M.close(); G.Pacht.start(q.id); } return;
    }
    M.close();
  }
  M.cmd = function (c) { return encodeURIComponent(JSON.stringify(c)); };
  function box() {
    let e = $('rmenu'); if (e) return e;
    const st = document.createElement('style');
    st.textContent = '#rmenu{position:absolute;z-index:32;width:308px;max-width:calc(100vw - 16px);max-height:calc(100vh - 16px);overflow-y:auto;padding:11px 12px 12px;font:500 14px/1.3 var(--body);--display:"Barlow Condensed","Arial Narrow",sans-serif}#rmenu[hidden]{display:none}' +
      '.rmHead{display:flex;justify-content:space-between;gap:10px;align-items:start}.rmHead>div{display:grid}.rmHead b{font:700 20px/1.1 var(--display)}.rmHead small{color:var(--muted);font-size:13px}.rmHead small.ok{color:#7fd6a0}.rmHead small.no{color:#ff9a80}' +
      '#rmenu button{border:1px solid var(--line);background:rgba(255,255,255,.05);color:var(--ink);font:600 15px/1.1 var(--display);padding:7px 9px;cursor:pointer;min-height:36px}#rmenu button:hover:not(:disabled){border-color:var(--accent);background:rgba(255,255,255,.1)}#rmenu button:disabled{opacity:.4;cursor:default}#rmenu button.x{border:0;background:none;padding:4px;min-height:0;color:var(--muted)}#rmenu button svg{fill:currentColor}' +
      '.rmRow{display:grid;grid-template-columns:24px 1fr;gap:9px;margin-top:11px}.rmIc{padding-top:21px}.rmIc svg{fill:var(--accent)}.rmRow small{font-size:12.5px;color:var(--muted)}.rmRow i{font-style:normal;color:#ffb08a}.rmSeg{display:grid;grid-template-columns:repeat(3,1fr);gap:5px;margin-top:3px}.rmSeg button{display:grid;gap:2px;justify-items:center;text-align:center;align-content:center}.rmSeg button b{font-size:15px}.rmSeg button small{font:600 12.5px var(--display);color:var(--accent)}' +
      '.rmGo{display:flex;gap:6px;margin-top:10px}.rmGo button{flex:1;display:flex;align-items:center;justify-content:center;gap:9px;min-height:46px}.rmGo button span{display:grid;text-align:left}.rmGo button b{font-size:17px}.rmGo button small{font:600 13px var(--display);color:inherit;opacity:.8}#rmenu .rmGo button.go{background:var(--accent);border-color:var(--accent);color:#1b1405}#rmenu .rmGo button.go:hover{filter:brightness(1.08)}' +
      '.rmFoot{display:flex;flex-wrap:wrap;gap:5px;margin-top:11px;padding-top:9px;border-top:1px solid var(--line)}.rmFoot button{flex:1 1 auto;font-size:14px!important;min-height:32px!important}#rmenu .danger{color:#ff9a80}.rmNo{display:block;margin:9px 0 0;color:var(--muted)}' +
      '.rmNum{display:flex;flex-wrap:wrap;gap:4px 12px;margin-top:6px;font-size:13px;color:var(--muted)}.rmNum b{color:var(--ink)}#rmenu button.go{background:var(--accent);border-color:var(--accent);color:#1b1405}' +
      '.rmArm{display:grid;gap:5px;margin-top:9px}.rmArm button{display:grid;grid-template-columns:24px 1fr auto;gap:2px 9px;align-items:center;text-align:left}.rmArm button svg{grid-row:1/3;fill:var(--accent)}.rmArm button b{font-size:16px}.rmArm button small{grid-column:2;font:500 12.5px var(--body);color:var(--muted)}.rmArm button em{font:700 16px var(--display);font-style:normal}.rmArm button u{text-decoration:none;font:600 13px var(--display);color:var(--accent);text-align:right}.rmArm .ok{color:#7fd6a0}.rmArm .mid{color:#ffd666}.rmArm .no{color:#ff9a80}';
    document.head.appendChild(st);
    e = document.createElement('div'); e.id = 'rmenu'; e.className = 'panel'; e.hidden = true; $('radial').parentNode.appendChild(e);
    // (the click that opened it on a phone must not also press one of its buttons)
    e.addEventListener('click', function (ev) { const b = ev.target.closest('[data-m]'); if (!b || b.disabled || performance.now() - openAt < 260) return; act(b.dataset.m); setTimeout(function () { M.refresh(); }, 160); });
    e.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });
    return e;
  }
  Object.defineProperty(M, 'on', { get: function () { return !!at; } });
})(globalThis.G = globalThis.G || {});
