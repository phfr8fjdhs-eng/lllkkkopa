// «Rework», plan 12, step 1 (2.1.2027, Lenno: «man checkt nicht, warum es gut oder schlecht läuft»; doku/welt.md, «Warum»): what
// has changed in the last minutes and by whom, beside the gold. Every ten seconds one picture of what comes in and goes out
// (h.finM and h.wy, src/04d_welt.js and 04w_warum.js) is kept on the page; now against W.back ago gives the reasons, the
// largest first, at most three: who captured ships, who buys or sells no more, what got dearer. A tap goes to the place.
//   net(h)   what is left a minute, without buying things (building, arms, research, presents)
//   bar      the line under the bar of the goods: only when it went down a lot, or somebody else made it go up
//   html     the same on the page «Finanzen», always
// Reads the game and never changes it.
(function (G) {
  'use strict';
  const W = G.Warum = { back: 1500, low: 0.08, from: 300 }, UT = G.UT, fmt = G.fmt, $ = function (id) { return document.getElementById(id); };
  const IN = ['base', 'city', 'fab', 'site', 'sea', 'air', 'sale', 'deal', 'rentI', 'prod'], OUT = ['rentO', 'war', 'mob', 'shot', 'buy'];
  const mio = W.mio = function (v) { return (v < 0 ? '−' : '+') + fmt(Math.abs(Math.round(v))); };
  let log = [], of = '', cur = null, calm = null;
  W.net = function (h) { const f = h.finM || {}; let n = 0; for (const k of IN) n += f[k] || 0; for (const k of OUT) n += f[k] || 0; return n; };
  // the picture, its sums smoothed a little more, so that a single ship does not tell a story
  W.note = function (g, h) {
    const id = g.opts.seed + ':' + h.id, T = g.ticks; if (of !== id || (cur && cur.t > T)) { of = id; log = []; cur = null; calm = null; }
    if (cur && T - cur.t < 20) return;
    if (T - (g.playStart || 0) < W.from) return;   // (the rates start at nothing and need a while: before that every reason would be wrong)
    const f = h.finM || {}, y = h.wy || {}, k = cur ? Math.min(1, (T - cur.t) * 0.004) : 1, c = cur || (cur = { f: {}, y: {} }); c.t = T;
    for (const e of IN.concat(OUT)) c.f[e] = (c.f[e] || 0) + ((f[e] || 0) - (c.f[e] || 0)) * k;
    for (const e in c.y) if (!y[e]) { c.y[e][0] *= 1 - k; if (c.y[e][0] < 1e4) delete c.y[e]; }
    for (const e in y) { const o = c.y[e] || (c.y[e] = [0, 0, 0]); o[0] += (y[e][0] - o[0]) * k; o[1] = y[e][1]; o[2] = y[e][2]; }
    let dead = 0; for (const u of h.units) if (u.still > T) dead++;
    Object.assign(c, { tech: h.tech ? h.tech.size || Object.keys(h.tech).length : 0, lv: h.cityLv || 0, fab: h.cnt[UT.FACTORY], port: h.cnt[UT.PORT], dry: g.dry(h) ? 1 : 0, home: g.homeMul(h), tired: h.tireN || 0, kw: h.kw ? 1 : 0, oil: g.mkP.oel, still: dead, ships: h.cnt[UT.WARSHIP] });
    if (!log.length || T - log[log.length - 1].t >= 100) { log.push(copy(c)); if (log.length > 40) log.shift(); }
  };
  const copy = function (c) { const o = Object.assign({}, c); o.f = Object.assign({}, c.f); o.y = {}; for (const k in c.y) o.y[k] = c.y[k].slice(); return o; };
  const sum = function (c) { let n = 0; for (const k in c.f) n += c.f[k]; return n; };
  // What is different from W.back ticks ago: { a, b: before and now, l: [[gold, sentence, where to go], …] largest first }
  W.why = function (g, h) {
    if (!cur || log.length < 4) return null;
    let o = log[0]; for (const e of log) if (cur.t - e.t >= W.back) o = e;
    if (cur.t - o.t < 300) return null;
    const l = [], d = function (k) { return (cur.f[k] || 0) - (o.f[k] || 0); }, add = function (v, s, go) { if (Math.abs(v) > 2e4) l.push([v, s, go || '']); }, name = function (id) { const q = g.players[id]; return q ? G.ui.esc(q.name) : '?'; };
    // the towns: what each of their reasons makes (shares of the logarithms, so they add up)
    const dc = d('city'); if (Math.abs(dc) > 2e4) {
      const F = [[Math.log(Math.max(1, cur.lv) / Math.max(1, o.lv)), cur.lv < o.lv ? o.lv - cur.lv + ' Stadtstufen verloren' : 'Städte gewachsen', 'city'], [Math.log((cur.dry ? 0.5 : 1) / (o.dry ? 0.5 : 1)), cur.dry ? 'Dein Öl ist leer, alles arbeitet halb' : 'Öl ist wieder da', 'we:open:gut'], [Math.log(Math.max(0.1, cur.home) / Math.max(0.1, o.home)), cur.home < o.home ? cur.kw && !o.kw ? 'Kriegswirtschaft' : 'Krieg macht dein Volk müde' : 'Dein Volk erholt sich', 'we:open:krieg']];
      let n = 0; for (const e of F) n += e[0]; const all = Math.log(Math.max(1e5, cur.f.city) / Math.max(1e5, o.f.city)); F.push([all - n, all > n ? cur.tech > o.tech ? 'Forschung: Städte bringen mehr' : 'Städte bringen mehr' : 'Städte bringen weniger', 'we:open:fin']);
      let w = 0; for (const e of F) w += Math.abs(e[0]); const same = F.filter(function (e) { return e[0] * dc > 0; }); let s = 0; for (const e of same) s += e[0];
      if (w > 0 && s) for (const e of same) add(dc * e[0] / s, e[1], e[2]);
    }
    // the sea: by who is at the other end; a captured ship is told once, by who took it
    let sea = d('sea'); const ids = new Set(), v = function (c, k) { return c.y[k] ? c.y[k][0] : 0; }, at = function (k) { const e = cur.y[k] || o.y[k]; return e ? 'at:' + e[1] + ':' + e[2] : ''; };
    for (const c of [cur, o]) for (const k in c.y) ids.add(k);
    for (const k of ids) if (k.startsWith('cut:')) { const n = v(o, k) - v(cur, k), id = k.slice(4); if (Math.abs(n) > 2e4) { add(n, n < 0 ? name(id) + ' kapert deine Schiffe' : name(id) + ' kapert weniger', at(k)); sea -= n; } }
    for (const k of ids) if (k.startsWith('sea:')) {
      const id = +k.slice(4), q = g.players[id], raw = v(cur, k) - v(o, k); let n = raw + v(cur, 'lost:' + id) - v(o, 'lost:' + id); if (n > 0) n = Math.max(0, Math.min(n, raw)); if (Math.abs(n) < 2e4 || !q) continue;
      add(n, n > 0 ? 'Handel mit ' + name(id) : !q.alive ? name(id) + ' gibt es nicht mehr' : g.atWar(h, q) ? 'Kein Handel mit ' + name(id) + ': Krieg' : q.embargo && q.embargo.has(h.id) ? name(id) + ' handelt nicht mehr mit dir' : 'Weniger Schiffe nach ' + name(id), g.owner && q.alive ? at(k) : ''); sea -= n;
    }
    if (sea > 0) sea = Math.max(0, Math.min(sea, d('sea')));   // (captured ships that never brought anything before are no gain elsewhere)
    add(sea, sea > 0 ? cur.port > o.port ? 'Mehr Häfen' : 'Mehr Seehandel' : cur.port < o.port ? 'Häfen verloren' : 'Weniger Seehandel', 'we:open:handel');
    let deal = d('deal'); for (const k of ids) if (k.startsWith('deal:')) { const n = v(cur, k) - v(o, k), id = k.slice(5); if (Math.abs(n) > 2e4) { add(n, n > 0 ? name(id) + ' kauft bei dir' : name(id) + ' kauft weniger', 'we:open:handel:' + id); deal -= n; } }
    add(deal, deal > 0 ? 'Verträge' : 'Abgaben und Verträge', 'we:open:handel');
    const fab = d('fab') + d('site') + d('prod'); add(fab, fab > 0 ? cur.fab > o.fab ? 'Fabriken ausgebaut' : 'Fabriken bringen mehr' : cur.still > o.still ? 'Gebäude stehen still' : cur.fab < o.fab ? 'Fabriken verloren' : cur.dry && !o.dry ? 'Fabriken ohne Öl' : 'Fabriken liefern weniger', 'we:open:gut');
    add(d('air'), d('air') > 0 ? 'Mehr Luftfracht' : 'Weniger Luftfracht', 'we:open:hangar'); add(d('sale'), d('sale') > 0 ? 'Du verkaufst mehr auf dem Weltmarkt' : 'Du verkaufst weniger auf dem Weltmarkt', 'we:open:gut');
    add(d('rentI') + d('rentO'), 'Pacht', 'we:open:fin');
    const buy = d('buy'); add(buy, buy > 0 ? 'Du kaufst weniger ein' : cur.oil > o.oil * 1.12 ? 'Öl ist teurer: ' + Math.round(100 * cur.oil / G.WELT.level.oel) + ' %' : cur.ships > o.ships ? 'Mehr Schiffe brauchen Öl' : 'Du kaufst mehr Öl und Stahl', 'we:open:gut');
    const war = d('war') + d('mob') + d('shot'); add(war, war > 0 ? 'Der Krieg kostet weniger' : 'Der Krieg kostet Geld', 'we:open:krieg');
    l.sort(function (a, b) { return Math.abs(b[0]) - Math.abs(a[0]); });
    return { a: sum(o), b: sum(cur), l: l, t: Math.round((cur.t - o.t) / 600) };
  };
  const chip = function (e) { return '<button type="button"' + (e[2] ? ' data-why="' + e[2] + '"' : ' disabled') + '><b class="' + (e[0] < 0 ? 'neg' : 'pos') + '">' + mio(e[0]) + '</b>' + e[1] + '</button>'; };
  // the reasons worth telling: same direction first, nothing below a tenth of the largest
  const top = function (r, n) { const m = r.l.length ? Math.abs(r.l[0][0]) : 0; return r.l.filter(function (e) { return Math.abs(e[0]) > m * 0.1; }).slice(0, n); };   // (r.l: the largest first)
  W.go = function (w) {
    const a = w.split(':'), g = G.ui.game;
    if (a[0] === 'we') { G.Welt.act(w); return; }
    if (a[0] === 'at') { G.ui.closeModal(); G.ui.view.flyTo(+a[1], +a[2], Math.max(G.ui.view.cam.z, 2.2)); return; }
    if (a[0] === 'city') { let b = null; for (const u of g.human.units) if (u.type === UT.CITY && (!b || u.level > b.level)) b = u; if (b) { G.ui.closeModal(); G.ui.view.flyTo(b.x, b.y, Math.max(G.ui.view.cam.z, 2.2)); } }
  };
  function css() {
    if ($('wyCss')) return; const e = document.createElement('style'); e.id = 'wyCss';
    e.textContent = '#whyBar{position:absolute;z-index:4;display:flex;flex-wrap:wrap;gap:2px;max-width:min(620px,calc(100vw - 16px));padding:3px;font:600 13px var(--display)}#whyBar[hidden]{display:none}#whyBar button,.whyL button{display:flex;align-items:center;gap:6px;border:0;background:none;color:var(--ink);font:600 13px var(--display);cursor:pointer;padding:4px 8px;text-align:left}' +
      '#whyBar button:disabled,.whyL button:disabled{cursor:default}#whyBar button:hover:not(:disabled),.whyL button:hover:not(:disabled){background:rgba(255,255,255,.1)}#whyBar .neg,.whyL .neg{color:#ff9a80}#whyBar .pos,.whyL .pos{color:#7fd6a0}.whyL{display:grid;margin:2px 0 10px;border-left:3px solid var(--line)}.whyL button{min-height:34px;font-size:15px}.whyL button b{min-width:64px;font-size:16px}@media(max-width:640px){#whyBar button:nth-child(n+2){display:none}}';
    document.head.appendChild(e);
  }
  // under the bar of the goods
  W.bar = function (g, h) {
    css(); let e = $('whyBar'); const at = $('weBar');
    if (!e) { e = document.createElement('div'); e.id = 'whyBar'; e.className = 'panel'; e.hidden = true; at.parentNode.insertBefore(e, at); e.addEventListener('click', function (v) { const b = v.target.closest('[data-why]'); if (b) W.go(b.dataset.why); }); }
    const r = at.hidden ? null : W.why(g, h), m = r ? r.b - r.a : 0, big = r && Math.abs(m) > W.low * Math.max(3e6, Math.abs(r.a)); let s = '';
    // (somebody takes a lot away while the rest grows: that counts as well)
    const hit = r && r.l.some(function (e) { return e[0] < -2 * W.low * Math.max(3e6, Math.abs(r.a)); });
    if (big || hit) { const l = top(r, 3); if (m < 0 || hit || (l.length && /^Handel mit|kauft bei dir$/.test(l[0][1]))) s = l.map(chip).join(''); }
    // (it stays while it holds, and for some seconds more, so that it does not blink)
    if (s) calm = { s: s, t: g.ticks }; else if (calm && g.ticks - calm.t < 150 && !at.hidden) s = calm.s; else calm = null;
    if (e.hidden !== !s) e.hidden = !s; if (!s) return;
    G.ui.put(e, s);
    const a = at.getBoundingClientRect(), p = at.offsetParent ? at.offsetParent.getBoundingClientRect() : { left: 0, top: 0 }; e.style.top = Math.round(a.bottom - p.top + 3) + 'px'; e.style.left = Math.round(Math.max(8, Math.min(a.left - p.left, innerWidth - p.left - e.offsetWidth - 8))) + 'px';
  };
  W.hide = function () { const e = $('whyBar'); if (e) e.hidden = true; };
  // on the page «Finanzen»
  W.html = function (g, h) {
    css(); const r = W.why(g, h); if (!r) return '';
    const l = top(r, 3); if (!l.length) return '';
    return '<h3>Was sich geändert hat <small>' + (r.t < 2 ? 'letzte Minute' : 'letzte ' + r.t + ' Minuten') + ': ' + fmt(Math.round(r.a)) + ' → ' + fmt(Math.round(r.b)) + '</small></h3><div class="whyL">' + l.map(function (e) { return chip(e).replace('data-why="', 'data-act="we:why:'); }).join('') + '</div>';
  };
})(globalThis.G = globalThis.G || {});
