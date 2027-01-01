(function (G) {
  'use strict';
  // «Rework», evening of 31.12.2026 (Lenno: «Plan-Modus oder normal: bei normal einfach die nächste, bei Plan auswählen, von
  // welchem Silo, ob von Schiff, U-Boot oder was weiss ich»): strikes on the screen.
  //   Normal    as ever: a click fires, the launcher nearest to the goal
  //   Planen    a click on a goal lists every launcher that reaches it (Game.launchers, src/04s_weite.js); each one taken goes
  //             on the list. «Los» fires them so that all of it lands together (command salvo, src/04c_lang.js)
  // The switch stands in the bar #schlag (while a weapon is in hand or something is planned) and in the card of a goal
  // (src/07k_menu.js). The list itself is the one of Shift + click (G.ui.strikes). Reads the game, never changes it.
  const S = G.Schlag = { on: false }, UT = G.UT, $ = function (id) { return document.getElementById(id); };
  const NAME = {}; NAME[UT.WARSHIP] = 'Schiff'; NAME[UT.CRUISE] = 'Marsch'; NAME[UT.SRBM] = 'Front'; NAME[UT.ATOM] = 'Atom'; NAME[UT.HYDRO] = 'H-Bombe'; NAME[UT.MIRV] = 'MIRV'; NAME[UT.FIGHTER] = 'Jet'; NAME[UT.BOMBER] = 'Bomber'; NAME[UT.STEALTH] = 'Tarn';
  const ORDER = [UT.CRUISE, UT.WARSHIP, UT.FIGHTER, UT.BOMBER, UT.STEALTH, UT.SRBM, UT.ATOM, UT.HYDRO, UT.MIRV], MOST = 8;
  let bar = null, hand = 0, kind = 0, drawn = '';   // hand: the weapon held over the map; kind: the one looked at in the card
  S.takes = function (u) { return !!NAME[u] && u !== UT.WARSHIP; };
  S.set = function (on) { S.on = on; S.show(); G.ui.snd('tap'); };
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
    const l = all.filter(function (e) { return e.u === kind; }), cost = kind === UT.WARSHIP ? G.WAFFEN.land.cost : G.isPlane(kind) ? 0 : g.cost(h, kind), rich = g.opts.infiniteGold;
    s += '<p class="rmNo">Wer schiesst? ' + (cost && !rich ? 'Je ' + G.fmt(cost) : '') + '</p>';
    for (const e of l.slice(0, MOST)) {
      const n = taken(e), out = e.by && n * (e.by === UT.FIGHTER ? 2 : 1) >= e.n, ship = e.u === UT.WARSHIP, ps = kind === UT.MIRV ? null : G.ui.passText(ship || kind === UT.FIGHTER ? UT.CRUISE : e.by || e.u, e.s, tile, 1, e.by && kind !== UT.FIGHTER ? e.mk : 0);
      s += line('pl:add:' + e.u + ':' + e.s.id + ':' + e.by, G.Menu.icon(e.u), from(e) + (n ? '<u>×' + n + '</u>' : ''), Math.round(e.d) + ' Felder · ' + (e.by ? e.n + ' da' : e.at > 0 ? 'lädt ' + Math.ceil(e.at / 10) + ' s' : ship ? 'bereit' : e.n + ' bereit'), G.Menu.odds(ps), { id: e.s.id, col: G.Menu.col(ps), off: out || (ship && n > 0), tip: ps ? ps.text : '' });
    }
    if (l.length > MOST) s += '<p class="rmNo">und ' + (l.length - MOST) + ' weiter weg</p>';
    return s + S.sum(btn);
  };
  S.sum = function (btn) { const n = G.ui.strikes.length; return n ? '<div class="rmFoot">' + btn('pl:go', '<b>Los: ' + n + (n === 1 ? ' Schlag' : ' Schläge') + '</b>', { cls: 'plGo' }) + btn('pl:clear', 'Leeren') + '</div>' : ''; };
  S.act = function (a, tile) {
    const l = G.ui.strikes;
    if (a[1] === 'kind') { kind = +a[2]; return; }
    if (a[1] === 'go') { G.Menu.close(); G.ui.strikesGo(); return; }
    if (a[1] === 'clear') l.length = 0;
    else if (a[1] === 'drop') l.splice(+a[2], 1);
    else if (a[1] === 'add') { if (l.length >= 12) { G.ui.toast('Höchstens 12 Schläge auf einmal'); return; } l.push({ u: +a[2], c: undefined, t: tile, s: +a[3], by: +a[4] }); G.ui.snd('tap'); }
    G.ui.strikesNew();
  };
  // ---------- the bar ----------
  function make() {
    const st = document.createElement('style');
    st.textContent = '#schlag{position:absolute;left:448px;bottom:122px;z-index:29;display:flex;align-items:center;flex-wrap:wrap;gap:6px;padding:6px;max-width:min(620px,calc(100% - 460px));font:600 14px var(--body);--display:"Barlow Condensed","Arial Narrow",sans-serif}#schlag[hidden]{display:none}#schlag button{border:0;background:rgba(255,255,255,.07);color:var(--ink);font:600 14.5px var(--display);padding:8px 11px;cursor:pointer}#schlag button:hover{background:rgba(255,255,255,.14)}' +
      '#schlag .plGo{background:var(--accent)!important;color:#1b1405!important}#schlag .slSw{display:flex;background:rgba(0,0,0,.28)}#schlag .slSw button{background:none;color:var(--muted)}#schlag .slSw button.on{background:var(--accent)!important;color:#1b1405!important}#schlag small{color:var(--muted);font:500 13px var(--body)}#schlag .slHit{padding:8px 8px}#schlag .slHit::after{content:" ×";color:var(--muted)}@media (max-width:1000px){#schlag{left:8px;right:8px;bottom:auto;top:104px;max-width:none}}';
    document.head.appendChild(st);
    bar = document.createElement('div'); bar.id = 'schlag'; bar.className = 'panel'; bar.hidden = true; $('radial').parentNode.appendChild(bar);
    bar.addEventListener('click', function (e) { const b = e.target.closest('button'); if (!b) return; const a = b.dataset.s.split(':'); if (a[0] === 'mode') S.set(a[1] === '1'); else if (a[0] === 'goals') G.ui.goalsGo(); else S.act(a, -1); });
  }
  // u: the weapon in hand (0: none); without it only what is planned has changed
  S.show = function (u) {
    if (u !== undefined) hand = S.takes(u) ? u : 0;
    const g = G.ui && G.ui.game; if (!g || !g.eco) { if (bar) bar.hidden = true; return; }
    const l = G.ui.strikes, up = g.phase === 'play' && g.human && g.human.alive && (hand > 0 || l.length > 0) && !document.body.classList.contains('rmOn');   // the card has the same switch and list
    if (!up) { if (bar) bar.hidden = true; return; }
    if (!bar) make();
    const name = function (e) { const t = g.structNear(e.t, 4), s = g.human.units.find(function (v) { return v.id === e.s; }); return (s ? s.type === UT.WARSHIP ? 'Schiff' : s.cls ? 'Flugplatz' : 'Silo' : '?') + ' → ' + (t ? t.type === UT.SILO && t.cls ? 'Flugplatz' : G.ui.plain(t.type) : 'Ziel'); };
    let s = '<span class="slSw"><button type="button" data-s="mode:0" class="' + (S.on ? '' : 'on') + '">Normal</button><button type="button" data-s="mode:1" class="' + (S.on ? 'on' : '') + '">Planen</button></span>';
    const many = S.on ? 0 : G.ui.manyGoals, go = many ? G.ui.goals : null;   // a bomber over several goals (src/04t_bomber.js)
    if (many) s += '<small>' + (go ? '<b>' + go.n + '/' + go.max + '</b> Ziele · je −' + go.lv + ' Stufen · ' + Math.round(100 * go.through) + ' % kommt durch' : 'Bis ' + many + ' Ziele anklicken') + '</small>' + (go ? '<button type="button" class="plGo" data-s="goals:go">Los</button>' : '');
    else if (!l.length) s += '<small>' + (S.on ? 'Ziel anklicken, dann wählst du, was schiesst' : 'Klick feuert, das nächste schiesst') + '</small>';
    else s += l.map(function (e, i) { return '<button type="button" class="slHit" title="Entfernen" data-s="pl:drop:' + i + '">' + (i + 1) + ' ' + name(e) + '</button>'; }).join('') ;
    if (s !== drawn) { drawn = s; bar.innerHTML = s; } bar.hidden = false;
  };
})(globalThis.G = globalThis.G || {});
