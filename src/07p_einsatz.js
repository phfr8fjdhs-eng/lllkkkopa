// «Rework», 2.1.2027 (Lenno: «with bombs the planes that can do it should show as well, and one chooses», «moving planes and
// moving them back directly in the game, not in a window»): the bar over the building bar, for planes and for weapons.
// After Hearts of Iron IV (a click on an airfield lists its planes, a click on another field moves them there) and Sea
// Power (kind, number, off).
//   field   an own airfield or carrier was clicked: its planes as tiles. One tile taken, the next click on the map says what
//           it does: an enemy is struck, a free place patrolled, an own field or carrier is where it moves to. Beside them
//           what is in the air (a click calls it back) and what other fields could send here (a click fetches it)
//   weapon  a missile, bomb or plane is in hand: everybody who can do it, «Nächstes» (the nearest, as ever) or one of them;
//           for a cruise missile the planes that bomb as well
// Reads the game (the mirror of the worker) and never changes it; orders go through G.ui.order. The hooks are in src/07_ui.js.
(function (G) {
  'use strict';
  const E = G.Einsatz = { field: 0 }, UT = G.UT, fmt = G.fmt, $ = function (id) { return document.getElementById(id); };
  let bar = null, drawn = '', all = false, shop = false, multi = false, hand = 0, pick = null, from = null, last = [];   // pick: the group that is to fire; from: the plane taken on a field { k, m }
  const BACK = new Map();   // where planes came from: 'field:kind:model' -> field (this page only)
  const svg = function (n, s) { return G.ui.svg(n, s || 18); }, esc = function (s) { return G.ui.esc(s); };
  const live = function () { const U = G.ui, g = U && U.game; return g && g.eco && g.phase === 'play' && g.human && g.human.alive ? g : null; };
  const unit = function (h, id) { for (const u of h.units) if (u.id === id && u.active) return u; return null; };
  const name = function (k, m) { return G.Hangar.nameOf(k, m).split(' ')[0]; };
  const free = function (g, u) { return Math.max(0, g.airSlots(u) - G.Hangar.onIt(u)); };
  const km = function (g, n) { return Math.round(n / g.perKm() / 50) * 50; };
  // what one hit does, short
  const does = function (g, h, u, m) { if (u === UT.CAS) return 'Truppen, Panzer'; if (G.isNuclear(u) || u === UT.MIRV) return 'löscht alles aus'; const n = g.bombLv(h, u, m); return n ? '−' + n + ' Stufen' : ''; };

  // ---------- opening and closing ----------
  E.open = function (id) { const g = live(); if (!g) return; E.field = id; from = null; pick = null; shop = false; all = false; G.ui.snd('open'); E.show(); };
  E.close = function () { if (!E.field) return; E.field = 0; from = null; shop = false; const v = G.ui.view; if (v) v.airMove = null; E.show(); };
  E.reset = function () { E.field = 0; from = pick = null; BACK.clear(); hand = 0; multi = shop = all = false; if (bar) bar.hidden = true; };
  // take n planes of kind k, model m of field id, as the hangar does
  E.take = function (id, k, m, every) { if (E.field !== id) E.open(id); all = !!every; grab(k, m); };
  function grab(k, m) { const id = E.field; G.ui.pickTool(k, id, m, true); from = { k: k, m: m }; G.ui.view.airMove = { s: id, u: k, m: m }; shop = false; E.show(); }
  // the tool in hand has changed (setGhost): 0 none
  E.tool = function (u) { hand = u; pick = null; from = null; if (u !== UT.BOMBER) multi = false; if (G.ui && G.ui.view) G.ui.view.airMove = null; if (u && E.field && !(u >= UT.ATOM)) E.field = 0; E.show(); };
  Object.defineProperty(E, 'multi', { get: function () { return multi; } });

  // ---------- who can do it ----------
  function sources(g, h, tool) {
    const l = new Map(), T = g.ticks, add = function (key, o, u, n) { let e = l.get(key); if (!e) l.set(key, e = Object.assign({ key: key, n: 0, ids: [] }, o)); e.n += n; e.ids.push(u.id); };
    const may = {}, ok = function (t) { return may[t] === undefined ? may[t] = !(G.isPlane(t) ? g.planeWhy(h, t) : g.weaponWhy(h, t)) : may[t]; };
    const plane = G.isPlane(tool), nuke = G.isNuclear(tool), kinds = plane ? [tool] : tool === UT.CRUISE ? [UT.FIGHTER, UT.BOMBER, UT.STEALTH] : [];
    for (const u of h.units) {
      if (!u.active) continue;
      if (!plane && ((u.type === UT.SILO && u.built && !u.cls) || (u.type === UT.WARSHIP && u.cls === 2 && u.ready && g.subCan(h, tool, u)))) {
        let n = 0; for (const r of u.ready) if (r <= T) n++; const sub = u.type === UT.WARSHIP; add(sub ? 'u' + u.mk : 's', { u: tool, by: 0, mk: sub ? u.mk || 1 : 0, sub: sub }, u, n);
      }
      if (!G.isField(u) || !u.air || u.still > T) continue;
      // (the plane a field would send with this bomb: the same order as Game.nukeField)
      if (nuke) { for (const k of [UT.STEALTH, UT.BOMBER]) { const p = g.planesAt(u, k); let m = p.length - 1; while (m > 0 && !(p[m] > 0 && G.carries(k, m, tool))) m--; if (m > 0) { add('p' + k + ':' + m, { u: tool, by: k, mk: m }, u, p[m]); break; } } }
      for (const k of kinds) if (ok(k) && (plane || k !== UT.FIGHTER || g.lineLv(h, 'agm') > 0)) g.planesAt(u, k).forEach(function (n, m) { if (n > 0) add('p' + k + ':' + m, { u: k, by: k, mk: m }, u, n); });
    }
    return Array.from(l.values()).sort(function (a, b) { return (a.u === tool ? 0 : 1) - (b.u === tool ? 0 : 1) || a.by - b.by || b.mk - a.mk; });
  }
  // the launcher for the tile under the pointer: undefined, leave it as it is; else its id
  E.source = function (tile) {
    const g = live(); if (!g || tile < 0) return undefined; if (from && E.field) return E.field; if (!pick) return undefined;
    const h = g.human, x = tile % g.W, y = (tile / g.W) | 0; let best = 0, bd = Infinity;
    for (const u of h.units) {
      if (!u.active || pick.ids.indexOf(u.id) < 0) continue; let d = Math.hypot(u.x - x, u.y - y);
      if (pick.by) { if (!g.planesAt(u, pick.by)[pick.mk]) continue; if (!g.flies(u, pick.by, pick.mk, x, y)) d += 1e6; } else { if (d > g.siloReach(u, pick.u, h)) d += 1e6; if (u.ready && !u.ready.some(function (r) { return r <= g.ticks; })) d += 1e5; }
      if (d < bd) { bd = d; best = u.id; }
    }
    return best;
  };

  // ---------- moving ----------
  // the own field meant at the tile, while a plane is taken: what moving there would say
  E.over = function (tile) {
    const g = live(); if (!g || !from || !E.field) return null; const h = g.human, x = tile % g.W, y = (tile / g.W) | 0; let to = null, bd = Math.max(4, 24 / G.ui.view.cam.z);
    for (const u of h.units) if (G.isField(u) && u.active) { const d = Math.hypot(u.x - x, u.y - y); if (d < bd) { bd = d; to = u; } }
    if (!to) return null; const f = unit(h, E.field); if (!f) return null; if (to === f) return { to: to, same: true, ok: true, text: 'Hier steht es' };
    const why = g.deckWhy(to, from.k) || g.moveWhy(f, to, from.k, from.m) || (free(g, to) ? '' : 'Voll');
    return { to: to, ok: !why, text: why || (many(g, f) > 1 ? Math.min(many(g, f), free(g, to)) + ' × ' : '') + name(from.k, from.m) + ' hierher verlegen · ' + G.Hangar.fieldName(h, to) };
  };
  const many = function (g, f) { return all ? Math.max(1, g.planesAt(f, from.k)[from.m]) : 1; };
  // a click with a plane taken: true if it was on an own field
  E.move = function (tile) {
    const o = E.over(tile); if (!o) return false; const g = live(); if (o.same) { G.ui.drop(); return true; }
    if (!o.ok) { G.ui.toast(o.text); G.ui.snd('deny'); return true; }
    const f = unit(g.human, E.field); send(f, o.to, from.k, from.m, many(g, f)); G.ui.drop(); return true;
  };
  function send(f, to, k, m, n) {
    const h = G.ui.game.human; BACK.set(to.id + ':' + k + ':' + m, f.id); if (BACK.get(f.id + ':' + k + ':' + m) === to.id) { BACK.delete(f.id + ':' + k + ':' + m); BACK.delete(to.id + ':' + k + ':' + m); }
    G.ui.order({ k: 'pmove', s: f.id, u: k, m: m, n: n, to: to.id, say: (n > 1 ? n + ' × ' : '') + name(k, m) + ' → ' + G.Hangar.fieldName(h, to) });
  }
  // how often an order with what is in hand goes out: «Alle» sends all that stand ready
  E.times = function () { const g = live(); if (!g || !from || !all || G.Schlag.on) return 1; const f = unit(g.human, E.field), n = f ? g.planesAt(f, from.k)[from.m] : 1; return Math.max(1, Math.min(20, Math.ceil(n / (from.k === UT.FIGHTER || from.k === UT.CAS ? G.WAFFEN.pair : 1)))); };

  // ---------- the bar ----------
  const pic = function (k, m, h) { return G.Hangar.pic(k, m, h, 40) || svg(G.Menu.icon(k), 26); };
  const tile = function (act, pict, title, small, o) {
    o = o || {}; return '<div class="ekT' + (o.on ? ' on' : '') + (o.cls ? ' ' + o.cls : '') + '"><button type="button" data-e="' + act + '"' + (o.off ? ' disabled' : '') + (o.tip ? ' title="' + esc(o.tip) + '"' : '') + '>' + pict + '<span><b>' + title + '</b><small>' + small + '</small></span></button>' + (o.side || '') + '</div>';
  };
  const btn = function (act, text, o) { o = o || {}; return '<button type="button" class="ekB' + (o.on ? ' on' : '') + (o.cls ? ' ' + o.cls : '') + '" data-e="' + act + '"' + (o.off ? ' disabled' : '') + (o.tip ? ' title="' + esc(o.tip) + '"' : '') + '>' + text + '</button>'; };
  const cap = function (s) { return '<i class="ekC">' + s + '</i>'; };
  const plan = function () { const on = G.Schlag.on; return btn('plan', svg('clock', 15) + (on ? 'Planen an' : 'Planen'), { on: on, tip: on ? 'Aufträge kommen in den Plan, «Los» startet alle zusammen' : 'Jetzt: ein Klick startet sofort. Mit «Planen» kommt alles zuerst in den Plan' }); };
  const num = function () { return '<span class="ekN">' + btn('one', '1', { on: !all, tip: 'Eines' }) + btn('all', 'Alle', { on: all, tip: 'Alle dieses Modells' }) + '</span>'; };
  function goals() {
    const U = G.ui, go = U.goals; if (hand !== UT.BOMBER) return '';
    return btn('multi', multi ? go ? go.n + '/' + go.max + ' Ziele' : 'Ziele anklicken' : 'Mehrere Ziele', { on: multi, tip: 'Ein Flug über mehrere Ziele, sie teilen sich die Stufen' }) + (go ? btn('goals', G.Schlag.on ? 'In den Plan' : 'Los', { cls: 'go', tip: 'Je −' + go.lv + ' Stufen, ' + Math.round(100 * go.through) + ' % kommt durch' }) : '');
  }
  function fieldHtml(g, h, f) {
    const sea = f.type === UT.WARSHIP, n = G.Hangar.onIt(f), cap0 = g.airSlots(f), room = free(g, f), rich = g.opts.infiniteGold; let s = '', here = '', up = '', get = '';
    if (shop) {
      for (const k of G.AIR_KINDS) { if (g.deckWhy(f, k) || g.planeWhy(h, k)) continue; for (let m = G.modelLine(k) ? g.bestMk(h, k) : 1; m > 0; m--) { const c = G.withModel(m, function () { return g.ecoCost(h, k); }); here += tile('buy:' + k + ':' + m, pic(k, m, h), name(k, m), fmt(c) + ' · ' + km(g, g.modelReach(f, k, m)) + ' km', { off: !room || (!rich && h.gold < c), tip: G.Hangar.good(k, m) }); } }
      here = cap('Kaufen') + (here || '<em>Forschung fehlt</em>');
    } else {
      for (const k of G.AIR_KINDS) { const l = g.planesAt(f, k); for (let m = 5; m > 0; m--) if (l[m]) {
        const b = unit(h, BACK.get(f.id + ':' + k + ':' + m) || 0), back = b && !g.moveWhy(f, b, k, m) && free(g, b) > 0;
        here += tile('take:' + k + ':' + m, pic(k, m, h), '<u>' + l[m] + '×</u> ' + name(k, m), km(g, g.modelReach(f, k, m)) + ' km', { on: from && from.k === k && from.m === m, tip: does(g, h, k, m), side: back ? '<button type="button" class="ekS" data-e="back:' + k + ':' + m + '" title="Zurück verlegen: ' + G.Hangar.fieldName(h, b) + '">' + svg('undo', 15) + '</button>' : '' });
      } }
      here = cap('Bereit') + (here || '<em>' + (n ? 'alle in der Luft' : 'leer') + '</em>');
      const m = new Map(); for (const u of h.units) if (u.active && u.home === f.id && G.isPlane(u.type) && u.type !== UT.CARGO) { const w = G.Hangar.flight(g, u), key = u.type + ':' + (u.mk || 1) + ':' + (w[0] || 'cap'), e = m.get(key); if (e) { e.n++; e.l.push(u.id); } else m.set(key, { u: u, w: w, n: 1, l: [u.id] }); }
      for (const e of m.values()) { const home = e.w[0] === 'home' || e.u.give || e.u.dogE; up += tile('call:' + e.l.join('.'), pic(e.u.type, e.u.mk || 1, h), (e.n > 1 ? '<u>' + e.n + '×</u> ' : '') + name(e.u.type, e.u.mk || 1), e.u.give ? 'wird verlegt' : e.w[0] === 'home' ? 'kommt heim' : e.w[0] === 'strike' ? 'greift an · zurückrufen' : 'Patrouille · zurückrufen', { off: home, cls: 'air ' + e.w[0], tip: e.w[1] }); }
      if (up) up = cap('In der Luft') + up;
      // what the others could send here, the nearest first
      if (room) { const l = []; for (const u of h.units) if (u !== f && u.active && G.isField(u) && u.air) for (const k of G.AIR_KINDS) { if (g.deckWhy(f, k)) continue; g.planesAt(u, k).forEach(function (c, m) { if (c > 0 && !g.moveWhy(u, f, k, m)) l.push({ u: u, k: k, m: m, n: c, d: Math.hypot(u.x - f.x, u.y - f.y) }); }); }
        l.sort(function (a, b) { return a.d - b.d || b.k - a.k || b.m - a.m; }); for (const e of l.slice(0, 6)) get += tile('get:' + e.u.id + ':' + e.k + ':' + e.m, pic(e.k, e.m, h), '<u>' + e.n + '×</u> ' + name(e.k, e.m), 'von ' + G.Hangar.fieldName(h, e.u), { cls: 'get', tip: 'Hierher verlegen' }); if (get) get = cap('Herholen') + get; }
    }
    s += '<div class="ekH">' + svg(sea ? 'carrier' : 'airfield', 18) + '<b>' + G.Hangar.fieldName(h, f) + '</b><small>' + n + '/' + cap0 + ' Plätze</small><span class="ekR">' + (shop ? '' : goals() + num()) + btn('shop', shop ? 'Zurück' : 'Kaufen', { on: shop, off: !shop && !room, tip: room ? '' : 'Kein Platz' }) + (sea ? '' : btn('up', 'Ausbauen')) + btn('hangar', 'Hangar', { tip: 'Hangar: alle Flugplätze, umrüsten, verkaufen' }) + plan() + btn('x', svg('close', 14), { cls: 'x', tip: 'Schliessen' }) + '</span></div>';
    return s + '<div class="ekL">' + here + up + get + '</div>' + (from ? '<p><b>Gegner</b> angreifen' + (from.k === UT.FIGHTER ? ' · <b>freie Stelle</b> Patrouille' : '') + ' · <b>eigener Flugplatz oder Träger</b> verlegen</p>' : n && !shop ? '<p>Flugzeug antippen, dann auf die Karte</p>' : '');
  }
  function toolHtml(g, h) {
    const l = last = sources(g, h, hand), rocket = !G.isPlane(hand), kind = l.some(function (e) { return e.u !== hand; }); let s = '', cut = false;
    s += tile('auto', svg('target', 26), 'Nächstes', rocket ? does(g, h, hand, 1) || 'am Ziel' : l.length ? 'am Ziel' : 'kaufen', { on: !pick, tip: 'Was am nächsten steht, macht es' });
    for (const e of l.slice(0, 14)) {
      if (kind && !cut && e.u !== hand) { cut = true; s += cap('Flugzeuge'); }
      const title = e.by ? name(e.by, e.mk) : e.sub ? G.modelName(G.modelLine(UT.WARSHIP, 2), e.mk) : 'Silo';
      s += tile('src:' + e.key, e.by ? pic(e.by, e.mk, h) : svg(e.sub ? 'sub' : 'silo', 26), (e.by ? '<u>' + e.n + '×</u> ' : '') + title, (e.by ? does(g, h, e.u, e.mk) : e.n + ' bereit'), { on: pick && pick.key === e.key, off: !e.n });
    }
    return '<div class="ekH">' + svg(G.Menu.icon(hand), 18) + '<b>' + G.ui.plain(hand) + '</b><small>Wer macht es?</small><span class="ekR">' + goals() + plan() + btn('drop', svg('close', 14), { cls: 'x', tip: 'Weglegen' }) + '</span></div><div class="ekL">' + s + '</div>';
  }
  // drawn when something changed and with the readouts
  E.show = function () {
    const g = live(), v = G.ui && G.ui.view; if (!g || !v) { if (bar) bar.hidden = true; return; } const h = g.human;
    // a carrier that is selected shows its planes here; gone with it
    const sel = v.shipSel >= 0 ? unit(h, v.shipSel) : null, cv = sel && sel.type === UT.WARSHIP && sel.cls === 3 ? sel : null;
    if (cv && E.field !== cv.id && !hand) { E.field = cv.id; from = null; shop = false; }
    let f = E.field ? unit(h, E.field) : null; if (f && (!G.isField(f) || (f.type === UT.WARSHIP && !hand && f !== cv))) f = null; if (!f && E.field) { E.field = 0; from = null; v.airMove = null; }
    if (f && hand && !from) f = null;   // another weapon is in hand
    const tool = !f && G.Schlag.takes(hand) && hand !== UT.SRBM && hand !== UT.MIRV, up = (f || tool) && $('modal').hidden && !document.body.classList.contains('rmOn');
    if (!up) { if (bar) bar.hidden = true; G.Schlag.place(); return; }
    if (!bar) make(); const s = f ? fieldHtml(g, h, f) : toolHtml(g, h); bar.hidden = false;
    if (s !== drawn) { drawn = s; const L = bar.querySelector('.ekL'), x = L ? L.scrollLeft : 0; G.ui.put(bar, s); const L2 = bar.querySelector('.ekL'); if (L2 && x) L2.scrollLeft = x; }
    place(bar, 0); G.Schlag.place();
  };
  // above the bars at the bottom, from where the building bar begins (on a phone over the whole width)
  const place = E.place = function (e, more) {
    const r0 = $('cv').getBoundingClientRect(), hb = $('hotbar').getBoundingClientRect(), ct = $('ctrl').getBoundingClientRect(), phone = r0.width < 1000, x = phone ? 8 : hb.width ? hb.left - r0.left : 448; let low = r0.bottom;
    for (const r of [hb, ct]) if (r.width && r.right - r0.left > x + 8 && r.top > r0.top + r0.height * 0.3) low = Math.min(low, r.top);
    const w = phone ? r0.width - 16 : Math.min(760, r0.width - x - 8), st = e.style, b = Math.round(r0.bottom - low + 6 + more) + 'px', l = Math.round(x) + 'px', m = Math.round(w) + 'px'; if (st.bottom !== b) st.bottom = b; if (st.left !== l) st.left = l; if (st.maxWidth !== m) st.maxWidth = m;
  };
  E.height = function () { return bar && !bar.hidden ? bar.offsetHeight + 6 : 0; };
  function act(a) {
    const U = G.ui, g = live(), h = g && g.human; if (!g) return; const f = unit(h, E.field);
    switch (a[0]) {
      case 'x': if (hand) U.drop(); if (U.view.shipSel === E.field) U.view.shipSel = -1; E.close(); return;
      case 'drop': U.drop(); return;
      case 'plan': G.Schlag.set(!G.Schlag.on); break;
      case 'one': all = false; break;
      case 'all': all = true; break;
      case 'multi': multi = !multi; if (!multi) U.goalsNone(); break;
      case 'goals': U.goalsGo(); return;
      case 'shop': shop = !shop; if (from) U.drop(); break;
      case 'up': { const t = f && f.tile; E.close(); if (t >= 0) U.openCard(t); return; }
      case 'hangar': G.Welt.open('hangar'); return;
      case 'buy': U.order({ k: 'pbuy', s: E.field, u: +a[1], m: +a[2], say: name(+a[1], +a[2]) + ' gekauft' }); break;
      case 'take': if (from && from.k === +a[1] && from.m === +a[2]) U.drop(); else grab(+a[1], +a[2]); return;
      case 'back': { const to = unit(h, BACK.get(E.field + ':' + a[1] + ':' + a[2]) || 0); if (f && to) { if (from) U.drop(); send(f, to, +a[1], +a[2], all ? g.planesAt(f, +a[1])[+a[2]] : 1); } break; }
      case 'get': { const u = unit(h, +a[1]); if (f && u) send(u, f, +a[2], +a[3], all ? Math.min(free(g, f), g.planesAt(u, +a[2])[+a[3]]) : 1); break; }
      case 'call': a[1].split('.').forEach(function (id, i) { U.order({ k: 'back', u: +id, say: i ? undefined : 'Kehrt um' }); }); break;
      case 'auto': pick = null; U.aimFrom(0, 0); break;
      case 'src': { const e = last.find(function (q) { return q.key === a.slice(1).join(':'); }); if (!e) break; const many0 = multi; if (e.u !== hand) U.pickTool(e.u, 0, e.mk, true); pick = e; multi = many0 && e.u === UT.BOMBER; U.aimFrom(e.ids.length === 1 ? e.ids[0] : 0, e.by && e.u === e.by ? e.mk : 0); break; }
    }
    E.show(); setTimeout(E.show, 200);
  }
  function make() {
    const st = document.createElement('style');
    st.textContent = '#einsatz{position:absolute;z-index:29;box-sizing:border-box;padding:7px 8px 8px;font:500 13px/1.2 var(--body);--display:"Barlow Condensed","Arial Narrow",sans-serif}#einsatz[hidden]{display:none}#einsatz button{border:0;color:var(--ink);font:600 14.5px/1.1 var(--display);cursor:pointer}#einsatz button:disabled{cursor:default}#einsatz svg{display:block;fill:currentColor;flex:none}' +
      '.ekH{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px}.ekH>b{font:700 17px/1 var(--display)}.ekH small{color:var(--muted)}.ekR{display:flex;flex-wrap:wrap;align-items:center;gap:4px;margin-left:auto}.ekB{display:flex;align-items:center;gap:5px;min-height:30px;padding:3px 10px;background:rgba(255,255,255,.07)}.ekB:hover:not(:disabled){background:rgba(255,255,255,.15)}.ekB:disabled{opacity:.4}#einsatz .ekB.on{background:#ffd666;color:#1b1405}#einsatz .ekB.go{background:#7ee787;color:#0c2212}.ekB.x{background:none;color:var(--muted);padding:3px 7px}.ekN{display:flex}.ekN .ekB+.ekB{border-left:1px solid rgba(0,0,0,.3)}' +
      '.ekL{display:flex;align-items:stretch;gap:5px;overflow-x:auto;scrollbar-width:thin}.ekL em{align-self:center;padding:0 10px;color:var(--muted);font-style:normal}.ekC{align-self:stretch;writing-mode:vertical-rl;transform:rotate(180deg);text-align:center;font:600 11px/1 var(--display);letter-spacing:.05em;color:var(--muted);padding:0 2px}' +
      '.ekT{display:flex;flex:none;background:rgba(255,255,255,.06);border:2px solid transparent}.ekT:hover{background:rgba(255,255,255,.13)}.ekT.on{border-color:#ffd666;background:rgba(255,214,102,.16)}.ekT>button{display:flex;align-items:center;gap:8px;min-height:50px;padding:4px 10px 4px 7px;background:none;text-align:left}.ekT>button:disabled{opacity:.6}.ekT b{display:block;font:700 15.5px/1.1 var(--display);white-space:nowrap}.ekT u{text-decoration:none;color:#ffd666}.ekT small{color:var(--muted);font:500 12px/1.2 var(--body);white-space:nowrap}.ekT .mpic{flex:none}.ekT.air{border-left-color:#7fd0ff}.ekT.air.strike{border-left-color:#ff8a80}.ekT.get{border:2px dashed rgba(255,255,255,.2)}#einsatz .ekS{padding:0 9px;color:#ffd666;border-left:1px solid rgba(255,255,255,.12)}#einsatz p{margin:6px 2px 0;color:var(--muted)}#einsatz p b{color:var(--ink);font-weight:600}@media(max-width:700px){.ekH small{display:none}.ekR{gap:3px}.ekB{padding:3px 7px}}';
    document.head.appendChild(st);
    bar = document.createElement('div'); bar.id = 'einsatz'; bar.className = 'panel'; bar.hidden = true; $('radial').parentNode.appendChild(bar);
    bar.addEventListener('click', function (e) { const b = e.target.closest('[data-e]'); if (b && !b.disabled) { G.ui.snd('tap'); act(b.dataset.e.split(':')); } });
    bar.addEventListener('wheel', function (e) { const L = bar.querySelector('.ekL'); if (L && L.scrollWidth > L.clientWidth) { L.scrollLeft += e.deltaY + e.deltaX; e.preventDefault(); } }, { passive: false });
  }
})(globalThis.G = globalThis.G || {});
