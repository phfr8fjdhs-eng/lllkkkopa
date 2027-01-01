// «Rework», 31.12.2026 (Lenno: «Auf einen Blick sehen, welches Flugzeug wo ist und was es bombardiert», «Hafen, Flugplatz und
// Krieg klarer und schöner», «Flugzeuge bei den Flugzeugen kaufen und dann an der Front platzieren»): the windows of the
// airfield, the hangar and the port, and the planes over the front for the page «Krieg» (src/07g_krieg.js).
//   G.Hangar.field   one airfield or carrier: its places as small boxes, who is in the air and where to, who stands ready, the shop
//   G.Hangar.page    all of them, with everything that flies on top
//   G.Hangar.port    the port: berths, the ships in it (refit), new ships
//   G.Hangar.front   planes that can be sent over a front, and those that are there
//   G.Hangar.flight  what one plane is doing, in words
// Reads the game (the mirror of the worker) and never changes it; orders go through G.ui.order.
(function (G) {
  'use strict';
  const H = G.Hangar = {}, UT = G.UT, fmt = G.fmt, $ = function (id) { return document.getElementById(id); };
  const KIND = {}; KIND[UT.FIGHTER] = 'Jäger'; KIND[UT.BOMBER] = 'Bomber'; KIND[UT.STEALTH] = 'Tarnbomber'; KIND[UT.CAS] = 'Erdkampf';
  const esc = function (s) { return G.ui.esc(s); }, sv = function (n, s) { return G.ui.svg(n, s || 16); };
  const btn = function (act, text, o) { o = o || {}; return '<button type="button" class="wb ' + (o.cls || '') + '" data-act="we:' + act + '"' + (o.off ? ' disabled' : '') + (o.tip ? ' title="' + esc(o.tip) + '"' : '') + '>' + text + '</button>'; };
  const pic = function (k, m, h, w) { const l = G.modelLine(k) || (k === UT.CAS ? 'cas' : ''); return l && G.Rework && G.Rework.on && G.Rework.pic ? G.Rework.pic(l, m, h, w || 52) : ''; };
  const nameOf = function (k, m) { const l = G.modelLine(k), g = G.ui && G.ui.game; return l ? G.modelName(l, m) : k === UT.CAS ? g && g.human && g.lineLv(g.human, 'erdk') > 1 ? 'A-10C' : 'A-10' : KIND[k]; };
  const chip = function (name, v, tip) { return '<span' + (tip ? ' title="' + esc(tip) + '"' : '') + '>' + name + ' <b>' + v + '</b></span>'; };
  let moving = null, shop = 0, styled = false;   // moving: [field, kind, model, how many], shop: the field whose shop is open

  function css() {
    if (styled) return; styled = true;
    const st = document.createElement('style');
    st.textContent = '#weCard .hgTop{display:flex;align-items:center;gap:10px;flex-wrap:wrap}#weCard .hgTop .whd{flex:1}#weCard .hgTop .wb,#weCard .hgRow .wb{width:auto}#weCard .hgSlots{display:flex;flex-wrap:wrap;gap:3px;margin:8px 0 2px}#weCard .hgSlots i{width:13px;height:9px;background:rgba(255,255,255,.1)}#weCard .hgSlots i.in{background:var(--accent)}#weCard .hgSlots i.air{background:#7fd0ff}#weCard .hgSlots small{margin-left:6px;color:var(--muted);font:600 12.5px/9px var(--display)}' +
      '#weCard h4{margin:12px 0 5px;font:600 12.5px var(--display);letter-spacing:.05em;text-transform:uppercase;color:var(--muted)}' +
      '#weCard .hgRow{display:grid;grid-template-columns:52px minmax(0,1fr) auto;gap:3px 11px;align-items:center;padding:7px 0;border-top:1px solid var(--line)}#weCard .hgRow .mpic{justify-self:center}#weCard .hgRow b.nm{font:700 15.5px var(--display)}#weCard .hgRow .st{display:block;color:var(--muted);font-size:13px}#weCard .hgRow .wbtns{margin:0;justify-content:flex-end}' +
      '#weCard .hgRow.air{border-left:3px solid #7fd0ff;padding-left:7px}#weCard .hgRow.strike{border-left-color:#ff8a80}#weCard .hgRow.home{border-left-color:rgba(255,255,255,.25)}' +
      '#weCard .hgCh{display:flex;flex-wrap:wrap;gap:3px 12px;color:var(--muted);font:600 12.5px var(--display)}#weCard .hgCh b{color:var(--ink);font-size:13.5px}' +
      '#weCard .hgMore{display:flex;flex-wrap:wrap;gap:4px;grid-column:2/-1}#weCard .hgMore .wb{min-height:28px;padding:2px 9px;font-size:12.5px;background:none;color:var(--muted)}#weCard .hgMore .wb:hover:not(:disabled){color:var(--ink)}' +
      '#weCard .hgShop{display:grid;grid-template-columns:repeat(auto-fill,minmax(196px,1fr));gap:7px;margin-top:6px}#weCard .hgT{display:grid;grid-template-columns:50px 1fr;gap:3px 9px;align-items:center;align-content:start;text-align:left;padding:8px 10px;border:1px solid var(--line);background:rgba(255,255,255,.04);color:var(--ink);font:500 12.5px var(--body,inherit);cursor:pointer}#weCard .hgT:hover:not(:disabled){background:rgba(255,255,255,.1);border-color:var(--accent)}#weCard .hgT:disabled{opacity:.5;cursor:default}' +
      '#weCard .hgT b.nm{display:block;font:700 15.5px var(--display)}#weCard .hgT em{font:700 14px var(--display);color:var(--accent)}#weCard .hgT small{grid-column:1/-1;color:var(--muted);font-size:12.5px;line-height:1.3}#weCard .hgT .hgCh{grid-column:1/-1}#weCard .hgT svg{width:34px;height:34px;justify-self:center;fill:currentColor}' +
      '#weCard .hgF{padding:4px 12px}#weCard .hgNone{margin:6px 0;color:var(--muted);font-size:13.5px}' +
      '@media(max-width:640px){#weCard .hgRow{grid-template-columns:44px minmax(0,1fr)}#weCard .hgRow .wbtns{grid-column:1/-1;justify-content:flex-start}#weCard .hgMore{grid-column:1/-1}#weCard .hgShop{grid-template-columns:1fr}}';
    document.head.appendChild(st);
  }

  // ---------- the fields ----------
  const fieldsOf = H.fields = function (h) { return h.units.filter(G.isField).sort(function (a, b) { return (a.type === UT.WARSHIP) - (b.type === UT.WARSHIP) || a.id - b.id; }); };
  const fieldName = H.fieldName = function (h, u) { const sea = u.type === UT.WARSHIP; let n = 0; for (const v of fieldsOf(h)) if ((v.type === UT.WARSHIP) === sea) { n++; if (v === u) break; } return (sea ? 'Träger ' : 'Flugplatz ') + n; };
  const onIt = H.onIt = function (u) { let n = u.airOut | 0; if (u.air) for (const k of G.AIR_KINDS) n += u.air[k] | 0; return n; };   // (reads only: airCount would lay the hangar out)
  const flying = function (h) { return h.units.filter(function (u) { return u.active && G.isPlane(u.type) && u.type !== UT.CARGO; }); };

  // what a plane is doing: [kind, words, seconds left], kind '' on patrol, 'war' it strikes, 'home' on its way back
  H.flight = function (g, u) {
    const left = u.dist > 0 && u.speed > 0 ? Math.max(0, Math.ceil((1 - (u.prog || 0)) * u.dist / u.speed / 10 + (u.delay || 0) / 10)) : 0;
    if (u.give) return ['', 'wird verlegt', left];
    if (u.leg === 1) return ['home', 'fliegt nach Hause', left];
    if (u.dogE) return ['strike', 'im Luftkampf gegen ' + nameOf(u.dogE.type, u.dogE.mk || 1) + (u.dogE.owner ? ' von ' + u.dogE.owner.name : ''), 0];
    if (u.duel) return ['strike', 'fliegt einem feindlichen Jäger entgegen', 0];
    if (u.job === 'cap') return ['', u.loit > 0 ? 'auf Patrouille, noch ' + g.jetShots(u) + ' Raketen' : 'fliegt auf Patrouille', u.loit > 0 ? Math.ceil(u.loit / 10) : left];
    if (u.job === 'cas') return ['strike', 'greift Truppen und Panzer an der Front an', u.loit > 0 ? Math.ceil(u.loit / 10) : left];
    if (u.tgt && u.tgt.owner) return ['strike', 'greift an: ' + G.ui.goalName(u.tgt), left];
    if (u.job) return ['strike', 'greift an', left];
    const t = Math.round(u.dy) * g.W + Math.round(u.dx), s = g.structNear(t, 3), q = g.owner[t] ? g.players[g.owner[t]] : null;
    if (s && s.owner !== u.owner) return ['strike', 'bombardiert: ' + G.ui.goalName(s) + (u.goals ? ', danach noch ' + u.goals.length : ''), left];
    return ['strike', q && q !== u.owner ? 'bombardiert Truppen von ' + q.name : 'fliegt zum Ziel', left];
  };
  // everything in the air, the same kind on the same errand as one row
  function airRows(g, h, list, where) {
    const m = new Map();
    for (const u of list) { const f = H.flight(g, u), k = u.type + ':' + (u.mk || 1) + ':' + f[1].replace(/\d+/g, '') + ':' + (where ? u.home : 0), e = m.get(k); if (e) { e.n++; e.left = Math.min(e.left, f[2]); } else m.set(k, { u: u, n: 1, f: f, left: f[2] }); }
    const ord = { strike: 0, '': 1, home: 2 };
    return Array.from(m.values()).sort(function (a, b) { return ord[a.f[0]] - ord[b.f[0]] || a.left - b.left; }).slice(0, 24).map(function (e) {
      const u = e.u, base = where ? h.units.find(function (v) { return v.id === u.home; }) : null;
      return '<div class="hgRow air ' + e.f[0] + '">' + pic(u.type, u.mk || 1, h, 44) + '<span><b class="nm">' + (e.n > 1 ? e.n + ' × ' : '') + nameOf(u.type, u.mk || 1) + '</b><span class="st">' + esc(e.f[1]) + (e.left ? ', ' + (e.f[0] === 'strike' && !u.job || u.leg === 1 ? 'in ' : 'noch ') + e.left + ' s' : '') + (base ? ' · ' + fieldName(h, base) : '') + '</span></span>' +
        '<span class="wbtns">' + btn('seeAir:' + u.id, 'Zeigen') + (e.f[0] === 'home' || u.give || u.dogE ? '' : btn('backU:' + u.id + ':' + e.n, 'Umkehren')) + '</span></div>';
    }).join('');
  }
  const DO = {}; DO[UT.FIGHTER] = 'Ziel wählen'; DO[UT.BOMBER] = DO[UT.STEALTH] = 'Bombardieren'; DO[UT.CAS] = 'An die Front';
  const TIP = {}; TIP[UT.FIGHTER] = 'Schiff oder Gebäude antippen: ein Paar greift an. Freie Stelle: es kreist dort'; TIP[UT.BOMBER] = TIP[UT.STEALTH] = 'Dann das Ziel auf der Karte antippen'; TIP[UT.CAS] = 'Dann eine Stelle an der Front antippen, dort kreist sie';
  const eyes = function (k, m) { const e = G.planeEye(k, m); return e ? chip('Radar', e[0], 'von 10: wie weit er sieht und wie gut er Tarnung erkennt') + chip('Tarnung', e[1], 'von 10: je höher, desto schwerer zu treffen') : ''; };
  H.field = function (g, h, u, only) {
    css();
    const n = onIt(u), cap = g.airSlots(u), out = u.airOut | 0, rich = g.opts.infiniteGold, sea = u.type === UT.WARSHIP, full = n >= cap; let rows = '';
    for (const k of G.AIR_KINDS) {
      const l = g.planesAt(u, k), best = g.bestMk(h, k);
      for (let m = 5; m > 0; m--) if (l[m]) {
        const id = u.id + ':' + k + ':' + m, a = m < best ? g.refitAsk(h, u, k, m) : null;
        rows += '<div class="hgRow">' + pic(k, m, h) + '<span><b class="nm">' + l[m] + ' × ' + nameOf(k, m) + '</b><span class="hgCh">' + chip('Weite', Math.round(g.modelReach(u, k, m)), Math.round(g.modelReach(u, k, m) / g.perKm() / 50) * 50 + ' km. Um einen zweiten eigenen Flugplatz herum weiter, dort steigt ein Tankflugzeug auf') + eyes(k, m) + chip('Öl', fmt(l[m] * g.keepOf(k, m)), 'pro Minute, heute ' + fmt(g.oilGold(h, l[m] * g.keepOf(k, m))) + ' Gold') + '</span></span><span class="wbtns">' + btn('aim:' + id, sv(k === UT.CAS ? 'sword' : 'target', 15) + DO[k], { cls: 'go', tip: TIP[k] }) + '</span>' +
          '<span class="hgMore">' + (a ? btn('fit:' + u.id + ':' + k + ':' + m, 'Zu ' + nameOf(k, best).split(' ')[0] + ' machen <small>' + fmt(a.cost) + '</small>', { off: !rich && h.gold < a.cost }) : '') + btn('move:' + id + ':1', 'Verlegen', { tip: 'Einen auf einen anderen Flugplatz' }) + (l[m] > 1 ? btn('move:' + id + ':' + l[m], 'Alle verlegen') : '') + btn('drop:' + id, 'Verkaufen <small>' + fmt(g.planeWorth(k, m)) + '</small>') + '</span></div>';
      }
    }
    let box = ''; for (let i = 0; i < Math.min(cap, 60); i++) box += '<i class="' + (i < n - out ? 'in' : i < n ? 'air' : '') + '"></i>';
    const up = flying(h).filter(function (v) { return v.home === u.id; });
    let s = '<div class="wbox"><div class="hgTop"><div class="whd">' + sv(sea ? 'carrier' : 'airfield', 18) + fieldName(h, u) + '</div>' + (only ? '' : btn('show:' + u.id, 'Zeigen')) + (shop === u.id ? btn('shop:' + u.id, 'Fertig') : btn('shop:' + u.id, sv('jet', 15) + 'Flugzeug kaufen', { cls: n ? '' : 'go', off: full, tip: full ? 'Kein Platz: ausbauen oder verlegen' : '' })) + '</div>' +
      '<div class="hgSlots">' + box + '<small>' + n + ' von ' + cap + ' Plätzen' + (out ? ', ' + out + ' in der Luft' : '') + (full ? ', voll' : '') + '</small></div>';
    if (shop === u.id) s += H.shop(g, h, u, full);
    if (only && up.length) s += '<h4>In der Luft</h4>' + airRows(g, h, up, false);
    s += rows ? (only && up.length ? '<h4>Bereit</h4>' : '') + rows : '<p class="hgNone">' + (n ? 'Alle sind unterwegs.' : 'Noch kein Flugzeug hier.') + '</p>';
    if (out > 1 || u.post >= 0) s += '<div class="wbtns">' + (out > 1 ? btn('back:' + u.id, 'Alle umkehren lassen') : '') + (u.post >= 0 ? btn('post:' + u.id, 'Patrouille beenden') : '') + '</div>';
    return s + '</div>';
  };
  // every model that is researched, with its price and what it is good for: a cheap one can be the better one
  const GOOD = {};
  GOOD[UT.FIGHTER] = G.JAGD ? ['Reicht gegen Bomber und Raketen', 'Der wendigste im Luftkampf, fliegt nicht weit', 'Fliegt weit, trägt am meisten Bomben', 'Holt den Himmel leer, trägt wenig Bomben', 'Der beste in allem'] :
    ['Schiffe und Ziele nahe der Küste', 'Wendig, fliegt etwas weiter', 'Trägt am meisten, trifft auch tief im Land', 'Getarnt: man sieht ihn erst nah', 'Der beste in allem'];
  GOOD[UT.BOMBER] = ['Billige Bomben auf Truppen und Gebäude', 'Fliegt am weitesten', 'Schnell, trägt viel', 'Trägt am meisten, stört die Flugabwehr'];
  GOOD[UT.STEALTH] = ['Wenige Bomben, kommt an der Flugabwehr vorbei', 'Für die tiefsten Ziele, fast unsichtbar', 'Wie der B-2, trägt auch eine Atombombe'];
  GOOD[UT.CAS] = ['Kreist über der Front, trifft Truppen, Panzer und Gräben'];
  H.shop = function (g, h, u, full) {
    let s = '', none = ''; const rich = g.opts.infiniteGold;
    for (const k of G.AIR_KINDS) {
      if (g.deckWhy(u, k)) continue; if (g.planeWhy(h, k)) { none += (none ? ', ' : '') + KIND[k]; continue; }
      for (let m = G.modelLine(k) ? g.bestMk(h, k) : 1; m > 0; m--) {
        const c = G.withModel(m, function () { return g.ecoCost(h, k); }), mt = G.withModel(m, function () { const o = g.matOf(k); return rich || !o || o === 'elek' ? '' : ' + ' + fmt(g.matNeed(h, g.ecoBase(h, k), o)) + ' ' + G.GOOD[o].name; });
        s += '<button type="button" class="hgT" data-act="we:buy:' + u.id + ':' + k + ':' + m + '"' + (full || (!rich && h.gold < c) ? ' disabled' : '') + '>' + pic(k, m, h, 48) + '<span><b class="nm">' + nameOf(k, m) + '</b><em>' + fmt(c) + mt + '</em></span><small>' + GOOD[k][m - 1] + '</small><span class="hgCh">' + chip('Weite', Math.round(g.modelReach(u, k, m)), Math.round(g.modelReach(u, k, m) / g.perKm() / 50) * 50 + ' km. Um einen zweiten eigenen Flugplatz herum weiter, dort steigt ein Tankflugzeug auf') + eyes(k, m) + chip('Öl', fmt(g.keepOf(k, m)), 'pro Minute') + '</span></button>';
      }
    }
    return '<h4>Kaufen</h4><div class="hgShop">' + s + '</div>' + (u.type === UT.WARSHIP ? '<p class="hgNone">Bomber passen erst mit «Katapult» (Forschung «Trägerdeck») auf den Träger, die A-10 nie.</p>' : none ? '<p class="hgNone">Braucht noch Forschung: ' + none + '</p>' : '');
  };
  // where shall it go? (after «Verlegen»)
  function moveBox(g, h) {
    const fs = fieldsOf(h), from = fs.find(function (u) { return u.id === moving[0]; }), l = [];
    if (!from || !g.planesAt(from, moving[1])[moving[2]]) { moving = null; return ''; }
    for (const u of fs) if (u !== from) { const big = g.deckWhy(u, moving[1]), no = big || g.moveWhy(from, u, moving[1], moving[2]), free = no ? 0 : g.airSlots(u) - onIt(u); l.push(btn('to:' + u.id, fieldName(h, u) + ' <small>' + (big ? big : no ? 'zu weit weg' : free > 0 ? free + ' frei' : 'voll') + ', ' + Math.round(Math.hypot(u.x - from.x, u.y - from.y)) + ' Felder weg</small>', { off: free <= 0 })); }
    for (const id of new Set(Array.from(h.allies.keys()).concat(g.deals.filter(function (d) { return d.a === h.id || d.b === h.id; }).map(function (d) { return d.a === h.id ? d.b : d.a; })))) { const q = g.players[id]; if (q && !g.sendWhy(h, q)) l.push(btn('give:' + q.id, esc(q.name) + ' <small>schenken</small>')); }
    return '<div class="wbox"><div class="whd">' + sv('airfield', 18) + moving[3] + ' × ' + nameOf(moving[1], moving[2]) + ' von ' + fieldName(h, from) + ' verlegen nach …</div><div class="wbtns">' + (fs.length > 1 ? btn('mapto', 'Auf der Karte wählen', { cls: 'go' }) : '') + (l.join('') || '<small class="notes">Du hast keinen anderen Flugplatz und keinen Verbündeten.</small>') + btn('stay', 'Abbrechen') + '</div></div>';
  }
  H.page = function (g, h) {
    css();
    const fs = fieldsOf(h), up = flying(h); let s = moving ? moveBox(g, h) : '';
    if (!fs.length) return s + '<p class="notes">Du hast noch keinen Flugplatz. Bau einen: Bauleiste, Gruppe «Flugzeuge». Er hat ' + G.WELT.slots + ' Plätze pro Stufe.</p>';
    let war = 0, cap = 0, n = 0; for (const u of up) { const f = H.flight(g, u)[0]; if (f === 'strike') war++; else if (f === '') cap++; } for (const u of fs) n += onIt(u);
    s += '<div class="big">' + n + ' <small>Flugzeuge, ' + (up.length ? up.length + ' in der Luft' + (war ? ', ' + war + ' im Angriff' : '') + (cap ? ', ' + cap + ' auf Patrouille' : '') : 'alle am Boden') + '</small></div>';
    if (up.length) s += '<div class="wbox"><div class="whd">' + sv('target', 18) + 'In der Luft</div>' + airRows(g, h, up, true) + '</div>';
    return s + fs.slice(0, 30).map(function (u) { return H.field(g, h, u, false); }).join('');
  };
  // the card of one airfield: with its freight in a line (27.12.2026, Lenno: «tie the airfield to the economy, with range and
  // rails»). Looked up every three seconds only
  const FR = new Map();
  H.card = function (g, h, u) {
    if (u.type !== UT.SILO) return H.field(g, h, u, true);
    let e = FR.get(u.id); if (!e || g.ticks < e.t || g.ticks - e.t > 30 || e.lv !== u.level) {
      const r = G.LANG.cargoR * g.S * (g.reach || 1), who = new Map();
      for (const v of g.structAt.values()) { if (!v.built || v.owner === h || !v.owner.alive || v.owner.type === G.PT.BOT || !((v.type === UT.SILO && v.cls === 1) || v.type === UT.CITY)) continue; if ((v.x - u.x) * (v.x - u.x) + (v.y - u.y) * (v.y - u.y) <= r * r && g.canTrade(h, v.owner)) who.set(v.owner.id, v.owner.name); }
      let rail = false; for (const q of g.railAdj ? g.railAdj.get(u.id) || [] : []) if (g.railOpen(h, q)) rail = true;
      FR.set(u.id, e = { t: g.ticks, lv: u.level, rail: rail, who: Array.from(who.values()), gold: 60 * g.goldGuess(h, UT.SILO, 1, u.tile, u.level, u) });
    }
    return H.field(g, h, u, true) + '<div class="hgCh hgF" title="' + esc(e.who.slice(0, 6).join(', ')) + '">' + chip('Fracht', '+' + fmt(e.gold) + '/min') + chip('Bahn', e.rail ? 'verbunden' : 'fehlt', 'Eine Fabrik in der Nähe schliesst ihn an: mehr Fracht') + chip('Länder in Reichweite', e.who.length) + '</div>';
  };

  // ---------- the port ----------
  H.port = function (g, h, port) {
    css();
    const r = G.STUFEN.yard * g.S * (g.reach || 1), rich = g.opts.infiniteGold, all = h.units.filter(function (u) { return u.type === UT.WARSHIP && u.active && u.cls <= 4; }), here = all.filter(function (u) { return Math.hypot(u.x - port.x, u.y - port.y) <= r; }), free = Math.max(0, g.berths(h)); let s = '';
    let l = ''; for (const u of here.slice(0, 10)) {
      const a = u.toFit === undefined ? g.refitAsk(h, u) : null, ln = G.modelLine(UT.WARSHIP, u.cls || 0);
      l += '<div class="hgRow">' + (ln && G.Rework && G.Rework.on && G.Rework.pic ? G.Rework.pic(ln, u.mk, h, 46) : sv('radar', 30)) + '<span><b class="nm">' + (ln ? G.modelName(ln, u.mk) : G.SHIP_CLASS[u.cls].name) + '</b><span class="st">' + G.shipName(u) + ' · ' + Math.round(100 * u.hp / g.shipFull(u)) + ' % · ' + esc(G.ui.fleetDoing(u)) + '</span></span><span class="wbtns">' + (a ? btn('fit:' + u.id + ':0', G.refitName(a) + ' <small>' + fmt(a.cost) + '</small>', { cls: 'go', off: !rich && h.gold < a.cost }) : '') + btn('ship:' + u.id, 'Auswählen') + '</span></div>';
    }
    s += '<div class="wbox"><div class="hgTop"><div class="whd">' + sv('warship', 18) + 'Schiffe hier</div>' + btn('open:armee', 'Ganze Flotte') + '</div><div class="hgCh">' + chip('Schiffe', all.length) + chip('freie Liegeplätze', free, 'Jede Hafenstufe hat ' + G.WELT.berth) + '</div>' + (l || '<p class="hgNone">Kein Schiff im Hafen. Hier werden sie repariert und umgerüstet: Schiff anklicken, «In den Hafen».</p>') + '</div>';
    s += '<div class="wbox"><div class="whd">' + sv('port', 18) + 'Neues Schiff <small>antippen, dann den Platz auf dem Meer wählen</small></div><div class="hgShop">' + G.ui.shipTools().map(function (t) {
      return '<button type="button" class="hgT" data-act="we:ship0:' + t.t + '"' + (t.why || (!rich && h.gold < t.cost) || free < 1 ? ' disabled' : '') + '>' + sv(t.icon, 34) + '<span><b class="nm">' + t.name + '</b><em>' + fmt(t.cost) + '</em></span><small>' + (t.why || (free < 1 ? 'Kein Liegeplatz frei: Hafen ausbauen' : t.note)) + '</small></button>'; }).join('') + '</div></div>';
    return s;
  };

  // ---------- over the front, for the page «Krieg» ----------
  H.front = function (g, h, wars) {
    css();
    const up = flying(h).filter(function (u) { return !u.leg && (u.job === 'cas' || (u.type !== UT.FIGHTER && !g.structNear(Math.round(u.dy) * g.W + Math.round(u.dx), 3))); }), ready = new Map();
    for (const u of fieldsOf(h)) for (const k of [UT.CAS, UT.BOMBER, UT.FIGHTER]) { const l = g.planesAt(u, k); for (let m = 5; m > 0; m--) if (l[m]) { const id = k + ':' + m, e = ready.get(id); if (e) e.n += l[m]; else ready.set(id, { k: k, m: m, u: u, n: l[m] }); } }
    let s = '<div class="wbox"><div class="hgTop"><div class="whd">' + sv('airfield', 18) + 'Flugzeuge an die Front</div>' + btn('page:hangar', 'Hangar') + '</div>';
    if (up.length) s += airRows(g, h, up, true);
    if (!ready.size) return s + '<p class="hgNone">Keine Flugzeuge bereit. Kaufen kannst du sie im Hangar oder auf dem Flugplatz.</p></div>';
    s += '<div class="hgShop">'; for (const e of ready.values()) s += '<button type="button" class="hgT" data-act="we:over:' + e.u.id + ':' + e.k + ':' + e.m + '"' + (wars.length ? '' : ' disabled') + '>' + pic(e.k, e.m, h, 48) + '<span><b class="nm">' + nameOf(e.k, e.m) + '</b><em>' + e.n + ' bereit</em></span><small>' + (e.k === UT.CAS ? 'Kreist über der Front: Truppen, Panzer, Gräben' : e.k === UT.BOMBER ? 'Bombenteppich auf seine Truppen' : 'Kreist und schiesst feindliche Flugzeuge ab') + '</small></button>';
    return s + '</div>' + (wars.length ? '' : '<p class="hgNone">Erst wenn du im Krieg bist.</p>') + '</div>';
  };
  // where the own front is, seen from field f: the nearest running attack, else the middle between the two lands
  function frontAt(g, h, f) {
    let b = null, bd = 1e18; const see = function (x, y) { const d = (x - f.x) * (x - f.x) + (y - f.y) * (y - f.y); if (d < bd) { bd = d; b = [x, y]; } };
    for (const a of h.out.concat(h.inc)) if (a.active && a.cx !== undefined) see(a.cx, a.cy);
    if (b) return b; const foe = new Set(g.warsOf(h).map(function (q) { return q.id; })), W = g.W, st = Math.max(1, Math.round(g.S * 2));
    for (let y = st; y < g.H - st; y += st) for (let x = st; x < W - st; x += st) if (foe.has(g.owner[y * W + x]) && (g.owner[y * W + x - st] === h.id || g.owner[y * W + x + st] === h.id || g.owner[(y - st) * W + x] === h.id || g.owner[(y + st) * W + x] === h.id)) see(x, y);
    return b;
  }

  // ---------- what a weapon from a field can be sent at, marked on the map while the target is chosen (src/06_view.js) ----------
  // The buildings and ships of the lands one is at war with, within reach of field f: [[x, y, ship]], looked up twice a second
  let MK = { t: -1, id: 0, k: 0, l: [] };
  H.marks = function (g, h, f, k, m) {
    if (MK.id === f.id && MK.k === k && g.ticks >= MK.t && g.ticks - MK.t < 5) return MK.l;
    const l = [], foe = new Set(g.warsOf(h).map(function (q) { return q.id; })), see = function (u, sea) { if (u.active && u.owner && foe.has(u.owner.id) && g.flies(f, k, m, u.x, u.y) && !(G.fogHides && G.fogHides(g, u)) && l.length < 160) l.push([u.x, u.y, sea]); };
    if (foe.size) { for (const u of g.structAt.values()) see(u, 0); if (k === UT.FIGHTER) for (const id of foe) for (const u of g.players[id].units) if ((u.type === UT.WARSHIP || u.type === UT.TRANSPORT || u.type === UT.TRADE) && g.subSeen(u, h)) see(u, 1); }
    MK = { t: g.ticks, id: f.id, k: k, l: l }; return l;
  };

  // ---------- clicks (from src/07e_welt.js, act); true when it was one of these ----------
  H.act = function (a, order, again) {
    const g = G.ui.game, h = g.human, U = G.ui, by = function (id) { return h.units.find(function (v) { return v.id === id; }); }, off = function () { U.closeModal(); if (U.closeSheet) U.closeSheet(); };
    switch (a[1]) {
      case 'shop': shop = shop === +a[2] ? 0 : +a[2]; again(true); return true;
      case 'buy': order({ k: 'pbuy', s: +a[2], u: +a[3], m: +a[4] || 0 }); again(); return true;
      case 'drop': order({ k: 'pmove', s: +a[2], u: +a[3], m: +a[4] }); again(); return true;
      case 'show': case 'seeAir': { const u = by(+a[2]); if (u) { off(); U.view.flyTo(u.x, u.y, Math.max(U.view.cam.z, 4)); } return true; }
      case 'mapto': if (moving) U.pickField({ s: moving[0], u: moving[1], m: moving[2], n: moving[3] }); moving = null; return true;
      case 'move': { const m = [+a[2], +a[3], +a[4], +a[5]]; G.Welt.open('hangar'); moving = m; again(true); $('modalCard').scrollTop = 0; return true; }
      case 'to': case 'give': if (moving) order(Object.assign({ k: 'pmove', s: moving[0], u: moving[1], m: moving[2], n: moving[3] }, a[1] === 'to' ? { to: +a[2] } : { p: +a[2] })); moving = null; again(); return true;
      case 'stay': moving = null; again(true); return true;
      case 'back': order({ k: 'back', s: +a[2], say: 'Alle kehren um' }); again(); return true;
      case 'backU': {   // the row stands for several on the same errand: all of them
        const u = by(+a[2]); if (!u) return true; const f = H.flight(g, u)[1].replace(/\d+/g, ''); let n = 0;
        for (const v of flying(h)) if (v.type === u.type && v.home === u.home && !v.leg && H.flight(g, v)[1].replace(/\d+/g, '') === f) order({ k: 'back', u: v.id, say: n++ ? undefined : 'Kehrt um' });
        again(); return true;
      }
      case 'post': order({ k: 'luft', s: +a[2], t: -1 }); again(); return true;
      case 'aim': U.pickTool(+a[3], +a[2], +a[4]); return true;
      case 'over': { const f = by(+a[2]), at = f && frontAt(g, h, f); U.pickTool(+a[3], +a[2], +a[4]); if (at) U.view.flyTo(at[0], at[1], Math.max(U.view.cam.z, 3)); return true; }
      case 'ship': off(); { const u = by(+a[2]); if (u) { U.view.shipSel = u.id; U.view.flyTo(u.x, u.y, Math.max(U.view.cam.z, 4)); } } return true;
      case 'ship0': U.pickTool(+a[2], 0, 0); return true;
    }
    return false;
  };
  H.reset = function () { moving = null; };
  H.shopAt = function (id) { shop = id; };   // the shop of this field or carrier is open (src/07e_welt.js)
})(globalThis.G = globalThis.G || {});
