(function (G) {
  'use strict';
  // «Rework», strikes and the plan mode on the screen (31.12.2026; one plan for everything since 2.1.2027, doku/welt.md,
  // «Plan-Modus»):
  //   Normal    as ever: a click fires, the launcher nearest to the goal
  //   Planen    nothing starts at once: every order that attacks (the whole front, a boat, a weapon, a plane, ships at a
  //             building) goes on the plan instead (S.take, asked by act in src/07_ui.js). A click on a goal with a weapon
  //             lists every launcher that reaches it (Game.launchers, src/04s_weite.js)
  // The plan has two steps, «Zuerst» and «Dann»: strikes stand in the first, troops and A-10 in the second until they are
  // moved. «Los» sends it (command op, src/04v_plan.js). The lists are those of src/07_ui.js: G.ui.strikes, arrows,
  // marches; the step is the field `st` of an entry. Reads the game, never changes it.
  const S = G.Schlag = { on: false }, UT = G.UT, $ = function (id) { return document.getElementById(id); };
  const NAME = {}; NAME[UT.WARSHIP] = 'Schiff'; NAME[UT.CRUISE] = 'Marsch'; NAME[UT.SRBM] = 'Front'; NAME[UT.ATOM] = 'Atom'; NAME[UT.HYDRO] = 'H-Bombe'; NAME[UT.MIRV] = 'MIRV'; NAME[UT.FIGHTER] = 'Jet'; NAME[UT.BOMBER] = 'Bomber'; NAME[UT.STEALTH] = 'Tarn'; NAME[UT.CAS] = 'A-10';
  const ORDER = [UT.CRUISE, UT.WARSHIP, UT.FIGHTER, UT.BOMBER, UT.STEALTH, UT.SRBM, UT.ATOM, UT.HYDRO, UT.MIRV], MOST = 8;
  let bar = null, hand = 0, kind = 0, drawn = '', seen = 0;   // hand: the weapon held over the map; kind: the one looked at in the card
  S.takes = function (u) { return !!NAME[u] && u !== UT.WARSHIP; };
  S.set = function (on) { S.on = on; S.show(); S.button(); if (G.Einsatz) G.Einsatz.show(); G.ui.snd('tap'); };
  // the launcher under the pointer in the card gets the white ring on the map
  S.point = function (id) { const v = G.ui.view; if (v && (id || S.lit)) v.siloSel = id; S.lit = id; };
  // where it fires from: «Silo Stufe 5», «Ohio», «Flugplatz · B-2»
  const from = function (e) {
    const s = e.s, plane = e.by ? G.modelName(G.modelLine(e.by), e.mk) : '';
    if (s.type === UT.WARSHIP) { const l = G.modelLine(UT.WARSHIP, s.cls || 0), n = l ? G.modelName(l, s.mk || 1) : G.SHIP_CLASS[s.cls || 0].name; return e.by ? plane + ' vom Träger' : n; }
    return e.by ? plane : 'Silo Stufe ' + s.level;
  };
  const taken = function (e) { let n = 0; for (const p of G.ui.strikes) if (p.s === e.s.id && (e.by ? p.by === e.by : p.u === e.u)) n++; return n; };
  // the lines of the card: kinds of weapon as tabs, under them every launcher of the kind looked at, the nearest first
  S.rows = function (g, h, tile, w, line, btn) {
    const all = g.launchers(h, tile), kinds = ORDER.filter(function (u) { return all.some(function (e) { return e.u === u; }); });
    if (!kinds.length) return '<p class="rmNo">Nichts von dir reicht bis hierher' + (h.cnt[UT.SILO] ? '' : ': Es braucht ein Silo, einen Flugplatz oder ein Schiff mit Landraketen') + '</p>' + S.sum(btn);
    if (w && kinds.indexOf(w) >= 0 && S.asked !== tile) kind = w; S.asked = tile;
    if (kinds.indexOf(kind) < 0) kind = kinds[0];
    let s = kinds.length > 1 ? '<div class="rmKinds">' + kinds.map(function (u) { return btn('pl:kind:' + u, G.ui.svg(G.Menu.icon(u), 17) + NAME[u], { cls: u === kind ? 'on' : '', tip: u === UT.WARSHIP ? 'Landraketen von Schiffen' : G.UNAME[u].replace('\u00AD', '') }); }).join('') + '</div>' : '';
    const l = all.filter(function (e) { return e.u === kind; }), cost = kind === UT.WARSHIP ? 0 : G.isPlane(kind) ? 0 : g.cost(h, kind), rich = g.opts.infiniteGold;
    s += '<p class="rmNo">Wer schiesst? ' + (cost && !rich ? 'Je ' + G.fmt(cost) : '') + '</p>';
    for (const e of l.slice(0, MOST)) {
      const n = taken(e), out = e.by && n * (e.by === UT.FIGHTER ? 2 : 1) >= e.n, ship = e.u === UT.WARSHIP, ps = kind === UT.MIRV ? null : G.ui.passText(ship || kind === UT.FIGHTER ? UT.CRUISE : e.by || e.u, e.s, tile, 1, e.by && kind !== UT.FIGHTER ? e.mk : 0);
      s += line('pl:add:' + e.u + ':' + e.s.id + ':' + e.by, G.Menu.icon(e.u), from(e) + (n ? '<u>×' + n + '</u>' : ''), Math.round(e.d) + ' Felder · ' + (e.by ? e.n + ' da' : e.at > 0 ? 'lädt ' + Math.ceil(e.at / 10) + ' s' : ship ? 'bereit' : e.n + ' bereit') + (ship ? ' · −' + g.bombLv(h, UT.CRUISE, e.mk, e.s.cls | 0) + ' Stufen' + (rich ? '' : ' für ' + G.fmt(g.landCost(e.s))) : ''), G.Menu.odds(ps), { id: e.s.id, col: G.Menu.col(ps), off: out || (ship && n > 0), tip: ps ? ps.text : '' });
    }
    if (l.length > MOST) s += '<p class="rmNo">und ' + (l.length - MOST) + ' weiter weg</p>';
    return s + S.sum(btn);
  };
  // ---------- the plan ----------
  const LIST = { s: 'strikes', p: 'arrows', m: 'marches' };
  const stepOf = function (e, k) { return e.st === undefined ? k === 's' && e.u !== UT.CAS ? 0 : 1 : e.st; };
  S.count = function () { const U = G.ui; return U.strikes.length + U.arrows.length + U.marches.length; };
  // the command of the plan as it stands
  S.order = function () {
    const U = G.ui, c = { k: 'op', r: U.ratio, a: { s: [], o: [] }, b: { s: [], o: [] } };
    for (const k in LIST) for (const e of U[LIST[k]]) {
      const to = stepOf(e, k) ? c.b : c.a;
      if (k === 's') { const v = { u: e.u, t: e.t, s: e.s, c: e.c }; if (e.m) v.m = e.m; if (e.l) v.l = e.l; if (e.po) v.po = 1; to.s.push(v); }
      else to.o.push(k === 'p' ? { t: e.tile, w: e.w, s: e.s, e: e.e } : { t: e.t, sea: e.sea ? 1 : undefined });
    }
    const s = c.a.s.length, t = c.b.s.length + c.b.o.length;
    c.say = s && t ? 'Los! Zuerst die Schläge, der Rest folgt beim Einschlag' : s ? (s === 1 ? 'Ein Schlag' : s + ' Schläge') + ' gestartet' : 'Angriff!';
    return c;
  };
  const no = function (why) { G.ui.toast(why); G.ui.snd('deny'); return true; }, yes = function (what) { G.ui.toast('Geplant: ' + what); G.ui.snd('tap'); G.ui.strikesNew(); return true; };
  // An order on its way to the game: true if it went on the plan (or cannot be planned, which is said)
  S.take = function (c) {
    const U = G.ui, g = U && U.game; if (!S.on || c.now || !g || !g.eco || g.phase !== 'play' || !g.human || !g.human.alive) return false;
    const h = g.human, l = U.strikes, m = U.marches;
    if (c.k === 'strike') {
      const a = g.actionsAt(h, c.t), sea = !!c.sea || !a.canAttack; if (sea && !a.boat) return no(a.why || 'Hier nicht möglich');
      if (!sea && m.some(function (e) { return !e.sea && e.tid === a.tid; })) return no('Steht schon im Plan');
      if (m.length >= 6) return no('Höchstens 6 Fronten und Boote');
      m.push({ t: c.t, sea: sea ? 1 : 0, tid: g.owner[c.t] }); return yes(sea ? 'Boot' : 'ganze Front');
    }
    if (c.k === 'fire') {
      const can = g.launchers(h, c.t).filter(function (e) { return e.u === UT.WARSHIP && c.l.indexOf(e.s.id) >= 0 && !l.some(function (v) { return v.u === UT.WARSHIP && v.s === e.s.id; }); });
      if (!can.length) return no('Kein gewähltes Schiff reicht bis dorthin'); for (const e of can) if (l.length < 12) l.push({ u: UT.WARSHIP, c: undefined, t: c.t, s: e.s.id });
      return yes('Raketen von ' + (can.length === 1 ? 'einem Schiff' : can.length + ' Schiffen'));
    }
    if (c.k !== 'build' || !S.takes(c.u)) return false;
    if (l.length >= 12) return no('Höchstens 12 Schläge auf einmal');
    const e = { u: c.u, c: c.cls, t: c.t, s: c.s }; if (c.m) e.m = c.m; if (c.l) e.l = c.l;
    const k = g.asked(e, function () { return g.buildCheck(h, c.u, c.t, c.cls, false, c.s); }); if (!k.silo) return no(k.why || 'Nicht möglich');
    e.s = k.silo.id; if (k.by) e.by = k.by; if (c.u === UT.FIGHTER && !k.raid) { if (!k.post) return no(k.why || 'Nicht möglich'); e.po = 1; }
    l.push(e); return yes(U.plain(c.u) + (c.l ? ', ' + (c.l.length + 1) + ' Ziele' : ''));
  };
  S.sum = function (btn) { const n = S.count(); return n ? '<div class="rmFoot">' + btn('pl:go', '<b>Los · ' + n + ' geplant</b>', { cls: 'plGo' }) + btn('pl:clear', 'Leeren') + '</div>' : ''; };
  S.act = function (a, tile) {
    const U = G.ui, l = U.strikes, e = LIST[a[2]] ? U[LIST[a[2]]][+a[3]] : null;
    if (a[1] === 'kind') { kind = +a[2]; return; }
    if (a[1] === 'go') { G.Menu.close(); U.strikesGo(); return; }
    if (a[1] === 'clear') U.planClear();
    else if (a[1] === 'drop' && e) U[LIST[a[2]]].splice(+a[3], 1);
    else if (a[1] === 'move' && e) { e.st = stepOf(e, a[2]) ? 0 : 1; U.snd('tap'); }
    else if (a[1] === 'add') { if (l.length >= 12) { U.toast('Höchstens 12 Schläge auf einmal'); return; } l.push({ u: +a[2], c: undefined, t: tile, s: +a[3], by: +a[4] }); U.snd('tap'); }
    U.strikesNew();
  };
  // once a second: what each strike would say now, and what all of it costs
  let sum = 0;
  S.look = function () {
    const U = G.ui, g = U.game, h = g.human; sum = 0;
    for (const e of U.strikes) {
      e.why = g.salvoPlan(h, [e]).why;
      if (e.u === UT.WARSHIP) { const u = h.units.find(function (v) { return v.id === e.s; }); sum += u ? g.landCost(u) : 0; continue; }
      const c = g.asked(e, function () { return g.buildCheck(h, e.u, e.t, e.c, false, e.s); }); sum += c.cost || 0; if (!e.why && !c.ok && c.why !== 'Zu wenig Gold') e.why = c.why;
    }
    for (let i = U.marches.length - 1; i >= 0; i--) { const e = U.marches[i], a = g.actionsAt(h, e.t); if (g.owner[e.t] === h.id || (e.sea ? !a.boat : !a.canAttack && !a.boat)) { U.marches.splice(i, 1); U.toast('Aus dem Plan genommen: dort geht kein Angriff mehr'); } }
  };
  // ---------- the bar ----------
  function make() {
    const st = document.createElement('style');
    st.textContent = '#schlag{position:absolute;z-index:29;box-sizing:border-box;padding:7px 8px 8px;font:600 14px var(--body);--display:"Barlow Condensed","Arial Narrow",sans-serif}#schlag[hidden]{display:none}#schlag button{border:0;background:rgba(255,255,255,.07);color:var(--ink);font:600 14.5px var(--display);padding:8px 11px;cursor:pointer}#schlag button:hover{background:rgba(255,255,255,.14)}' +
      '#schlag .plGo{background:var(--accent)!important;color:#1b1405!important}#schlag .slSw{display:flex;background:rgba(0,0,0,.28)}#schlag .slSw button{background:none;color:var(--muted)}#schlag .slSw button.on{background:var(--accent)!important;color:#1b1405!important}#schlag small{color:var(--muted);font:500 13px var(--body)}#schlag .slRow{display:flex;flex-wrap:wrap;align-items:center;gap:5px;width:100%}#schlag .slRow>b{font:600 14px var(--display);color:#ffd666;width:58px}#schlag .slHit{display:flex;background:rgba(255,255,255,.07)}#schlag .slHit button{background:none;padding:7px 7px}#schlag .slHit button+button{color:var(--muted);padding-left:3px}#schlag .bad,#schlag .bad button{color:#ff9a80}#bPlanen{width:100%;margin-top:8px;padding-block:6px}#bPlanen[aria-pressed="true"]{border-color:#ffd666;color:#ffd666}#schlag .slTop{display:flex;align-items:center;gap:8px;flex-wrap:wrap}#schlag .slTop>b{display:flex;align-items:center;gap:6px;font:700 17px/1 var(--display);color:#ffd666}#schlag svg{fill:currentColor;display:block}#schlag .slTop .r{display:flex;align-items:center;gap:5px;margin-left:auto}#schlag .slTop .plGo{padding:8px 20px;font-size:16px}#schlag .x{background:none!important;color:var(--muted)!important}#schlag .slCols{display:flex;gap:6px;margin-top:6px}#schlag .slRow{flex:1 1 0;min-width:150px;align-content:flex-start;padding:6px;background:rgba(0,0,0,.22);border-left:3px solid #ffd666}#schlag .slRow>b{width:100%!important}@media(max-width:560px){#schlag .slCols{flex-direction:column}}#ctRow{display:grid;grid-template-columns:repeat(3,1fr);gap:5px;margin-top:8px}#ctRow .btn{width:auto!important;margin:0!important;padding:8px 3px!important;font-size:14px!important;white-space:nowrap}';
    document.head.appendChild(st);
    bar = document.createElement('div'); bar.id = 'schlag'; bar.className = 'panel'; bar.hidden = true; $('radial').parentNode.appendChild(bar);
    bar.addEventListener('click', function (e) { const b = e.target.closest('button'); if (!b) return; const a = b.dataset.s.split(':'); if (a[0] === 'mode') S.set(a[1] === '1'); else S.act(a, -1); });
  }
  // the button in the panel on the left: the way in when no weapon is in hand
  S.button = function () {
    let b = $('bPlanen'); const g = G.ui && G.ui.game, go = $('bGo');
    if (!b) { if (!g || !g.eco || !go) return; b = document.createElement('button'); b.id = 'bPlanen'; b.type = 'button'; b.className = 'btn ghost'; b.title = 'Nichts startet sofort: alles kommt zuerst in den Plan'; const row = document.createElement('div'); row.id = 'ctRow'; go.parentNode.insertBefore(row, go); for (const id of ['bDig', 'bPlan']) if ($(id)) row.appendChild($(id)); row.appendChild(b); if (!bar) make(); b.addEventListener('click', function () { S.set(!S.on); }); }
    b.hidden = !g || !g.eco || !!g.lv && !!g.lv.def && !g.lv.def.show; b.setAttribute('aria-pressed', S.on ? 'true' : 'false'); const n = S.count(), s = n ? 'Plan · ' + n : S.on ? 'Planen an' : 'Planen'; if (b.textContent !== s) b.textContent = s;
  };
  const named = function (g, e, k) {
    const q = g.players[k === 's' ? g.owner[e.t] : e.tid], land = q && q !== g.human ? G.ui.esc(q.name) : 'freies Land';
    if (k === 'p') return (e.piece ? 'Stück Front' : e.w === 1 ? 'Abschnitt' : 'Keil') + ' → ' + land;
    if (k === 'm') return (e.sea ? 'Boot' : 'Ganze Front') + ' → ' + land;
    const t = g.structNear(e.t, 4), what = e.u === UT.WARSHIP ? 'Schiff' : e.by && !G.isPlane(e.u) ? NAME[e.u] + ' (' + NAME[e.by] + ')' : e.u === UT.CRUISE ? 'Rakete' : NAME[e.u];
    return what + ' → ' + (e.po ? 'Patrouille' : e.u === UT.CAS ? 'Front' : e.l ? (e.l.length + 1) + ' Ziele' : t ? t.type === UT.SILO && t.cls ? 'Flugplatz' : G.ui.plain(t.type) : land);
  };
  // u: the weapon in hand (0: none); without it only what is planned has changed
  S.show = function (u) {
    if (u !== undefined) hand = S.takes(u) ? u : 0;
    const U = G.ui, g = U && U.game; if (!g || !g.eco) { S.on = false; if (bar) bar.hidden = true; if ($('bPlanen')) $('bPlanen').hidden = true; return; }
    S.button();
    const n = S.count(), only = U.arrows.length === n && !S.on, up = g.phase === 'play' && g.human && g.human.alive && (S.on || (n > 0 && !only)) && !document.body.classList.contains('rmOn');   // the card has the same switch and list
    if (!up) { if (bar) bar.hidden = true; return; }
    if (!bar) make();
    if (performance.now() - seen > 1000) { seen = performance.now(); S.look(); }
    const poor = sum > 0 && !g.opts.infiniteGold && sum > g.human.gold;
    let s = '<div class="slTop"><b>' + U.svg('clock', 17) + 'Plan</b><small class="' + (poor ? 'bad' : '') + '">' + (!n ? 'Angriff, Boot, Rakete oder Flugzeug wählen: nichts startet sofort' : sum > 0 && !g.opts.infiniteGold ? 'Kostet ' + G.fmt(sum) + (poor ? ', zu wenig Gold' : '') : n === 1 ? '1 Auftrag' : n + ' Aufträge') + '</small><span class="r">' + (n ? '<button type="button" data-s="pl:clear">Leeren</button><button type="button" class="plGo" data-s="pl:go">Los</button>' : '') + '<button type="button" class="x" data-s="mode:0" title="Planen beenden, Aufträge starten wieder sofort">' + U.svg('close', 14) + '</button></span></div>';
    if (S.count()) {
      const row = ['', ''];
      for (const k in LIST) U[LIST[k]].forEach(function (e, i) {
        const st = stepOf(e, k), id = k + ':' + i;
        row[st] += '<span class="slHit' + (e.why ? ' bad' : '') + '"' + (e.why ? ' title="' + U.esc(e.why) + '"' : '') + '><button type="button" data-s="pl:move:' + id + '" title="' + (e.why ? U.esc(e.why) : st ? 'Nach «Zuerst» schieben' : 'Nach «Dann» schieben') + '">' + named(g, e, k) + '</button><button type="button" aria-label="Entfernen" data-s="pl:drop:' + id + '">×</button></span>';
      });
      s += '<div class="slCols"><div class="slRow"><b>1 Zuerst</b>' + (row[0] || '<small>nichts, «Dann» startet sofort</small>') + '</div><div class="slRow"><b>2 Dann</b>' + (row[1] || '<small>nichts</small>') + '</div></div>';
    }
    if (s !== drawn) { drawn = s; bar.innerHTML = s; } bar.hidden = false; S.place();
  };
  // over the bar with the planes, if that is open
  S.place = function () { if (bar && !bar.hidden && G.Einsatz) G.Einsatz.place(bar, G.Einsatz.height()); };
})(globalThis.G = globalThis.G || {});
