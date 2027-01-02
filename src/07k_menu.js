// «Rework», 31.12.2026 (Lenno: «Bauen bei Rechtsklick muss weg», «Verbündeten Truppen oder Geld schicken viel cleaner»):
// the card at the pointer that the right button (or a tap on foreign land) opens, in place of the circle menu. It holds
// only what makes sense there:
//   ally      gold, troops and weapons in amounts, trade; no attack, no boat, no building
//   others    attack, boat; on a building or ship of theirs the weapons that reach it (G.Menu.arms, src/07_ui.js passOf),
//             or, with «Planen», every launcher one by one (src/07n_schlag.js)
//   own land  trenches, economy; an own building opens its own card (src/07_ui.js, openBuild)
// Evening of 31.12.2026 (Lenno: «einfach nicht so clean»): a list with one line per action, no boxes, small, beside the
// point, never over the bars at the bottom when there is room; the card of the realm at the top right hides meanwhile.
//   own ship  what it may hunt, refitting (src/07e_welt.js)
// Reads the game (the mirror of the worker) and never changes it; orders go through G.ui.order.
(function (G) {
  'use strict';
  const M = G.Menu = {}, UT = G.UT, PT = G.PT, fmt = G.fmt, $ = function (id) { return document.getElementById(id); };
  let at = null, drawn = '', openAt = 0, sub = '';      // at: { tile, x, y, u: the building or ship, q: whose, w: weapon in hand }; sub: the list that is folded out
  const btn = function (act, text, o) { o = o || {}; return '<button type="button" data-m="' + act + '"' + (o.cls ? ' class="' + o.cls + '"' : '') + (o.off ? ' disabled' : '') + (o.tip ? ' title="' + G.ui.esc(o.tip) + '"' : '') + (o.id ? ' data-l="' + o.id + '"' : '') + '>' + text + '</button>'; };
  // one line of the card: icon, name with a small text under it, a value on the right
  const line = M.line = function (act, icon, name, small, right, o) { o = o || {}; return btn(act, G.ui.svg(icon, 18) + '<span><b>' + name + '</b>' + (small ? '<small>' + small + '</small>' : '') + '</span>' + (right ? '<em class="' + (o.col || '') + '">' + right + '</em>' : ''), { cls: 'ln' + (o.cls ? ' ' + o.cls : ''), off: o.off, tip: o.tip, id: o.id }); };
  // a line with three shares to send
  const give = function (act, icon, name, note, val, off) { return '<div class="ln">' + G.ui.svg(icon, 18) + '<span><b>' + name + '</b>' + (note ? '<small>' + note + '</small>' : '') + '</span><i>' + [10, 25, 50].map(function (k) { return btn(act + ':' + k, k + ' %', { off: off, tip: val(k) }); }).join('') + '</i></div>'; };
  // who can be sent a plane, newest kind first: [type, model, field, how many of it]
  function planes(g, h) {
    const l = new Map();
    for (const u of h.units) if (G.isField(u)) for (const k of G.AIR_KINDS) g.planesAt(u, k).forEach(function (n, m) { if (n > 0) { const e = l.get(k * 10 + m); if (e) e[3] += n; else l.set(k * 10 + m, [k, m, u.id, n]); } });
    return Array.from(l.values()).sort(function (a, b) { return b[0] * 10 + b[1] - a[0] * 10 - a[1]; }).slice(0, 4);
  }
  const ICON = function (t) { return t === UT.FIGHTER ? 'jet' : t === UT.BOMBER ? 'bomber' : t === UT.STEALTH ? 'stealth' : t === UT.ATOM ? 'atom' : t === UT.HYDRO ? 'hydro' : t === UT.MIRV ? 'mirv' : t === UT.WARSHIP ? 'warship' : 'cruise'; };
  M.icon = ICON;
  function ally(g, h, q) {
    const rich = g.opts.infiniteGold, gold = Math.min(h.gold, 1e12), room = g.roomFor(q), U = G.ui;
    let s = give('gold', 'gold', 'Geld', '', function (k) { return fmt(gold * k / 100); }, gold < 10) + give('troops', 'troops', 'Truppen', room < h.troops / 2 ? 'Platz für ' + U.fmtT(room) : '', function (k) { return U.fmtT(Math.min(h.troops * k / 100, room)); }, room < 10);
    s += line('sub:arms', 'cruise', 'Waffen schicken', '', sub === 'arms' ? '▴' : '▾');
    if (sub === 'arms') {
      s += '<div class="in">';
      for (const t of G.GIFT) if (!G.langCut(t) || t === UT.SRBM) { const c = g.cost(h, t); s += line('arms:' + t, 'cruise', U.plain(t), '', fmt(c), { off: !rich && h.gold < c, tip: 'Du bezahlst, der Verbündete feuert sie gratis ab' }); }
      for (const p of planes(g, h)) s += line('plane:' + p[0] + ':' + p[1] + ':' + p[2], ICON(p[0]), G.modelLine(p[0]) ? G.modelName(G.modelLine(p[0]), p[1]) : U.plain(p[0]), '', 'du hast ' + p[3], { tip: 'Eines fliegt hin und gehört dann ' + q.name });
      s += '</div>';
    }
    return s + (G.Pacht ? G.Pacht.row(g, h, q) : '');
  }
  function foe(g, h, q, a) {
    const U = G.ui; let s = '';
    if (a.canAttack) s += line('attack', 'sword', G.Schlag && G.Schlag.on ? 'Angriff planen' : 'Angreifen', Math.round(U.ratio * 100) + ' % deiner Truppen', U.fmtT(h.troops * U.ratio), { cls: 'go' });
    if (a.boat) s += line('boat', 'boat', G.Schlag && G.Schlag.on ? 'Boot planen' : 'Boot schicken', '', U.fmtT(h.troops * U.ratio), { cls: a.canAttack || (G.Schlag && G.Schlag.on && G.Schlag.count()) ? '' : 'go' });
    const any = !!s; if (any && !at.u && !at.w) s = '<div class="rmGoal"><span>Angriff</span>' + mode() + '</div>' + s + (G.Schlag && G.Schlag.on ? G.Schlag.sum(btn) : '');
    if (q && g.oilSites(q) && g.warsOf(q).some(function (o) { return o !== h && o.type !== PT.BOT; }) && !g.atWar(h, q)) s += G.Handel.help(g, h, q, function (act, text, off) { return btn('we:' + act, G.ui.svg('gold', 18) + '<span><b>' + text + '</b></span>', { cls: 'ln', off: off, tip: 'Öl zum halben Preis' }); });
    if (!any && a.why && !at.u) s += '<p class="rmNo">' + U.esc(a.why) + '</p>' + (a.locked ? line('tech', 'flask', 'Zur Forschung') : '');
    return s;
  }
  // «Normal»: the nearest fires at once; «Planen»: which one is chosen, all fire together (src/07n_schlag.js)
  const mode = function () { const S = G.Schlag; return S ? '<div class="rmMode">' + btn('mode:0', 'Normal', { cls: S.on ? '' : 'on', tip: 'Ein Klick feuert, das nächste schiesst' }) + btn('mode:1', 'Planen', { cls: S.on ? 'on' : '', tip: 'Du wählst, welches Silo, Schiff oder Flugzeug schiesst, alle schlagen zusammen ein' }) + '</div>' : ''; };
  function html(g) {
    const h = g.human, U = G.ui, q = at.q, a = g.actionsAt(h, at.tile), T = g.ticks; let head = '', body = '', foot = '';
    if (q && q !== h) {
      const al = h.allies.get(q.id), war = g.atWar(h, q), bot = q.type === PT.BOT, sea = at.u && at.u.type >= UT.WARSHIP;
      head = '<b>' + (q.flag ? G.flagOf(q.flag) + ' ' : '') + U.esc(q.name) + '</b><small class="' + (al ? 'ok' : war ? 'no' : '') + '">' + (al ? 'Verbündet, noch ' + U.clock((al.end - T) / 10) : war ? 'Im Krieg' : bot ? 'Stamm' : 'Neutral') + ' · ' + G.troopsSeen(g, q) + ' Truppen</small>';
      if (al) body = ally(g, h, q);
      else {
        if (at.u || at.w) { const t = at.u ? U.goalName(at.u).split(' von ')[0] + (sea ? '' : ' Stufe ' + at.u.level) : 'Ziel'; body = '<div class="rmGoal"><span>' + t + '</span>' + (sea ? '' : mode()) + '</div>' + (!sea && G.Schlag && G.Schlag.on ? G.Schlag.rows(g, h, at.tile, at.w || 0, line, btn) : (at.u && at.u.type === UT.TRADE ? G.Enge.ship(g, h, q, at.u, line) + M.arms(g, h, at.u).replace(/^<p class="rmNo">.*$/, '') : M.arms(g, h, at.u))); }
        if (!at.w && !(at.u && at.u.type === UT.TRADE)) body += foe(g, h, q, a);
        if (!(at.u && at.u.type === UT.TRADE)) body += G.Enge.warLine(g, h, q, line); body += G.Bitte.rows(g, h, q, line, sub);
      }
      if (!al && !bot) foot += war ? btn('do:peace', q.peace && q.peace[h.id] > T ? 'Frieden annehmen' : 'Frieden') : btn('do:ally', 'Bündnis', { off: !g.canRequestAlliance(h, q) });
      if (al) foot += btn('do:renew', 'Verlängern');
      if (!bot && !war) foot += btn('trade', 'Handel');
      foot += btn('info', 'Mehr'); if (al) foot += btn('do:break', 'Brechen', { cls: 'danger' });
    } else if (q === h) { head = '<b>Dein Land</b><small>' + U.groundName(at.tile).split(' · ')[0] + '</small>'; body = line('dig', 'defense', 'Graben ziehen') + line('eco', 'gold', 'Wirtschaft') + line('info', 'troops', 'Mein Land'); }
    else if (a.land) { head = '<b>' + (g.fallout[at.tile] ? 'Verstrahltes Land' : 'Freies Land') + '</b><small>' + U.groundName(at.tile) + '</small>'; body = foe(g, h, null, a); }
    else if (G.Enge.at(g, at.tile)) { const s = G.Enge.at(g, at.tile); head = '<b>' + s.n + '</b><small>Meerenge</small>'; body = G.Enge.card(g, h, s, line, sub); }
    else { head = '<b>Meer</b>'; body = h.cnt[UT.WARSHIP] > 0 ? line('ship', 'warship', 'Schiff hierher', 'das nächste freie') : '<p class="rmNo">Noch kein Kriegsschiff</p>'; }
    return '<div class="rmHead"><div>' + head + '</div>' + btn('close', U.svg('close', 14), { cls: 'x', tip: 'Schliessen' }) + '</div>' + body + (foot ? '<div class="rmFoot">' + foot + '</div>' : '');
  }
  // chance and effect, in the colour of the chance
  M.odds = function (ps) { return ps ? Math.round(100 * ps.through) + ' %' : ''; };
  M.col = function (ps) { return !ps ? '' : ps.through >= 0.6 ? 'ok' : ps.through >= 0.3 ? 'mid' : 'no'; };
  // the weapons that reach the building or ship u, the nearest launcher of each; a click fires (src/04m_luft.js, 04n_bomben.js)
  M.arms = function (g, h, u) {
    const U = G.ui, sea = u.type >= UT.WARSHIP, tile = Math.round(u.y) * g.W + Math.round(u.x), l = []; let near = '';
    for (const t of sea ? [UT.FIGHTER] : [UT.CRUISE, UT.FIGHTER, UT.BOMBER, UT.STEALTH, UT.ATOM, UT.HYDRO]) {
      const c = g.buildCheck(h, t, tile, 0); if (/^Braucht Forschung/.test(c.why)) continue;
      const poor = c.why === 'Zu wenig Gold', plane = G.isPlane(t), mk = plane ? c.buy || !c.silo ? g.bestMk(h, t) : g.fieldMk(c.silo, t) : 0, ln = plane && G.modelLine(t);
      if (!c.ok && !poor) { if (!near) near = U.plain(t) + ': ' + c.why; continue; }
      const ps = U.passOf(c, t, tile), name = ln ? G.modelName(ln, mk) : U.plain(t), n = t === UT.FIGHTER && c.pair > 1 ? c.pair + ' × ' : '';
      l.push(line('order:' + M.cmd({ k: 'build', u: t, t: tile, say: name + ' gestartet' }), ICON(t), n + name + (c.buy ? ' kaufen' : ''), (ps && ps.eff ? ps.eff + ' · ' : '') + (c.cost ? fmt(c.cost) : 'nur Öl'), M.odds(ps), { off: !c.ok, col: M.col(ps), tip: c.why || (ps ? ps.text : 'schiesst aus der Ferne und kehrt um') }));
    }
    return l.length ? l.join('') : '<p class="rmNo">' + (near ? U.esc(near) : 'Keine Waffe reicht hin') + '</p>';
  };
  M.open = function (tile, sx, sy, u, w) {
    const g = G.ui.game, h = g.human, e = box(); if (tile < 0) return;
    if (u && u.owner === h && u.type === UT.WARSHIP) { M.close(); G.ui.view.shipSel = u.id; G.Welt.ship(g, G.ui.view); G.ui.snd('open'); return; }   // (an own ship has one menu, left and right click: src/07e_welt.js)
    const o = u ? u.owner : g.owner[tile] ? g.players[g.owner[tile]] : null;
    at = { tile: tile, x: sx, y: sy, u: u || null, q: o, w: w || 0 }; sub = ''; drawn = ''; openAt = performance.now();
    if (!h.alive) { if (o) G.ui.openInfo(o.id); at = null; return; }
    e.hidden = false; document.body.classList.add('rmOn'); if (G.Schlag) G.Schlag.show(); G.ui.view.mark = u ? u.tile : tile; M.refresh(true); G.ui.snd('open');
  };
  M.up = function () { return !!at; };
  M.close = function () { if (!at) return; at = null; document.body.classList.remove('rmOn'); if (G.Schlag) { G.Schlag.point(0); G.Schlag.show(); } const e = $('rmenu'); if (e) e.hidden = true; if (G.ui.view) G.ui.view.mark = -1; };
  // with the readouts: only what changed is written, a click on a button is never lost
  M.refresh = function (now) {
    const g = G.ui.game; if (!at) return; if (!g || g.phase !== 'play' || !g.human.alive || (at.u && !at.u.active) || (at.q && !at.q.alive)) { M.close(); return; }
    const e = box(), s = html(g); if (s !== drawn) { drawn = s; G.ui.put(e, s); }
    if (now) { const v = G.ui.view, w = e.offsetWidth, k = e.offsetHeight; let x = at.x + 20, y = at.y - 20; if (x + w > v.cw - 8) x = at.x - w - 20; x = Math.max(8, Math.min(x, v.cw - w - 8));
      // beside the point, and above the bars at the bottom where there is room for it
      let low = v.ch - 8; const r0 = $('cv').getBoundingClientRect(); for (const id of ['ctrl', 'hotbar']) { const b = $(id), r = b && b.offsetParent ? b.getBoundingClientRect() : null; if (r && r.width && r.left - r0.left < x + w && r.right - r0.left > x) low = Math.min(low, r.top - r0.top - 8); }
      e.style.left = x + 'px'; e.style.top = Math.max(8, Math.min(y, (k + 16 > low ? v.ch - 8 : low) - k)) + 'px'; }
  };
  function act(what) {
    const a = what.split(':'), U = G.ui, g = U.game, h = g.human, q = at.q, t = at.tile, o = U.order;
    switch (a[0]) {
      case 'sub': sub = sub === a[1] ? '' : a[1]; M.refresh(true); return;
      case 'mode': G.Schlag.set(a[1] === '1'); M.refresh(true); return;
      case 'pl': G.Schlag.act(a, t); M.refresh(true); return;
      case 'gold': o({ k: 'don', p: q.id, g: 'gold', r: +a[1] / 100, say: 'Gold an ' + q.name + ' geschickt' }); return;       // (it stays open: send more)
      case 'troops': o({ k: 'don', p: q.id, g: 'troops', r: +a[1] / 100, say: U.fmtT(Math.min(h.troops * a[1] / 100, g.roomFor(q))) + ' Truppen an ' + q.name + ' geschickt' }); return;
      case 'arms': o({ k: 'arms', p: q.id, u: +a[1], say: U.plain(+a[1]) + ' an ' + q.name + ' geliefert' }); return;
      case 'plane': o({ k: 'pmove', s: +a[3], u: +a[1], m: +a[2], n: 1, p: q.id, say: 'Flugzeug fliegt zu ' + q.name }); return;
      case 'attack': U.strikeAt(t); break;
      case 'boat': U.strikeAt(t, { sea: 1, say: 'Boot läuft aus' }); break;
      case 'ship': o({ k: 'ship', t: t, say: 'Kriegsschiff nimmt Kurs' }); break;
      case 'krieg': o({ k: 'krieg', p: q.id, s: +a[1] || undefined, say: g.atWar(h, q) ? 'Schiff unterwegs' : '' }); break;
      case 'kriegm': if (sub !== what) { sub = what; M.refresh(true); return; } o({ k: 'krieg', p: +a[1] }); sub = ''; return;       // (the card of the strait stays open)
      case 'enge': o({ k: 'ship', t: g.map.straits[+a[1]].t, say: 'Kriegsschiff nimmt Kurs' }); break;
      case 'bitt': G.Bitte.act(a, q); if (a[1] === 'ruf') break; return;       // (it stays open: the answer is written there)
      case 'bittp': M.close(); G.Handel.pick(q.id, 'bitt'); G.Welt.open('land'); return;
      case 'tech': M.close(); U.showTech(); return;
      case 'dig': M.close(); G.Krieg.tool(true); return;
      case 'eco': M.close(); G.Welt.open(a[1] || 'fin'); return;
      case 'trade': M.close(); G.Handel.pick(q.id); G.Welt.open('land'); return;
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
    st.textContent = '#rmenu{position:absolute;z-index:32;width:268px;max-width:calc(100vw - 16px);max-height:calc(100vh - 16px);overflow-y:auto;padding:0 0 5px;font:500 14px/1.25 var(--body);--display:"Barlow Condensed","Arial Narrow",sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.45)}#rmenu.panel{background:#1c2536}#rmenu[hidden]{display:none}body.rmOn #hov{display:none!important}' +
      '#rmenu button{border:0;background:none;color:var(--ink);font:600 15px/1.1 var(--display);cursor:pointer}#rmenu button:disabled{opacity:.38;cursor:default}#rmenu svg{fill:currentColor;display:block}#rmenu .ok{color:#7fd6a0}#rmenu .mid{color:#ffd666}#rmenu .no{color:#ff9a80}' +
      '.rmHead{display:flex;justify-content:space-between;align-items:center;padding:8px 6px 7px 12px;border-bottom:1px solid var(--line);margin-bottom:4px}.rmHead>div{display:grid;gap:1px;min-width:0}.rmHead b{font:700 18px/1.1 var(--display)}.rmHead small{color:var(--muted);font-size:12.5px}.rmHead .x{padding:8px;color:var(--muted)}' +
      '#rmenu .ln{display:grid;grid-template-columns:20px 1fr auto;gap:10px;align-items:center;width:100%;min-height:38px;padding:4px 12px;text-align:left}#rmenu .ln>svg{color:var(--muted)}#rmenu button.ln:hover:not(:disabled){background:rgba(255,255,255,.09)}#rmenu button.ln:hover:not(:disabled)>svg{color:var(--accent)}.ln span{min-width:0;display:grid;gap:1px}.ln b{font:600 16px/1.1 var(--display)}.ln small{font:500 12.5px/1.2 var(--body);color:var(--muted)}.ln em{font:700 16px var(--display);font-style:normal}' +
      '#rmenu .ln.go{background:var(--accent);color:#1b1405}#rmenu .ln.go>svg,#rmenu .ln.go small{color:inherit}#rmenu button.ln.go:hover:not(:disabled){background:var(--accent);filter:brightness(1.08)}#rmenu button.ln.go:hover:not(:disabled)>svg{color:inherit}' +
      '.ln i{display:flex;gap:2px}#rmenu .ln i button{padding:7px 7px;background:rgba(255,255,255,.07);font-size:14px}#rmenu .ln i button:hover:not(:disabled){background:var(--accent);color:#1b1405}#rmenu .in{padding-left:14px;background:rgba(0,0,0,.16)}' +
      '.rmGoal{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:3px 12px 5px;font:600 14px var(--display);color:var(--muted)}.rmMode{display:flex;background:rgba(0,0,0,.28)}#rmenu .rmMode button{padding:6px 9px;font-size:13.5px;color:var(--muted)}#rmenu .rmMode button.on{background:var(--accent);color:#1b1405}' +
      '#rmenu button.plGo{background:var(--accent)!important;color:#1b1405!important}.rmKinds{display:flex;gap:2px;padding:0 12px 4px}#rmenu .rmKinds button{flex:1;display:grid;justify-items:center;gap:2px;padding:6px 2px;background:rgba(255,255,255,.05);color:var(--muted);font-size:12px;white-space:nowrap}#rmenu .rmKinds button.on{color:var(--ink);box-shadow:inset 0 -2px var(--accent)}.ln u{text-decoration:none;color:var(--accent);margin-left:6px}' +
      '.rmFoot{display:flex;gap:2px;margin-top:4px;padding:4px 6px 0;border-top:1px solid var(--line)}#rmenu .rmFoot button{flex:1 1 auto;padding:8px 6px;font-size:14px;color:var(--muted)}#rmenu .rmFoot button:hover:not(:disabled){color:var(--ink);background:rgba(255,255,255,.07)}#rmenu .danger{color:#ff9a80}.rmNo{margin:4px 12px 6px;color:var(--muted);font-size:13px}' +
      '.rmNum{display:flex;flex-wrap:wrap;gap:3px 12px;padding:4px 12px;font-size:13px;color:var(--muted)}.rmNum b{color:var(--ink)}#rmenu .shP{padding:0 12px 4px;margin-top:4px}#rmenu .shP button{padding:5px 8px;font-size:13.5px}@media (pointer:coarse){#rmenu{width:290px}#rmenu .ln{min-height:44px}}';
    document.head.appendChild(st);
    e = document.createElement('div'); e.id = 'rmenu'; e.className = 'panel'; e.hidden = true; $('radial').parentNode.appendChild(e);
    // (the click that opened it on a phone must not also press one of its buttons)
    e.addEventListener('click', function (ev) { const b = ev.target.closest('[data-m]'); if (!b || b.disabled || performance.now() - openAt < 260) return; act(b.dataset.m); setTimeout(function () { M.refresh(); }, 160); });
    e.addEventListener('pointerover', function (ev) { const b = ev.target.closest('[data-l]'); if (G.Schlag) G.Schlag.point(b ? +b.dataset.l : 0); });
    e.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });
    return e;
  }
  Object.defineProperty(M, 'on', { get: function () { return !!at; } });
})(globalThis.G = globalThis.G || {});
