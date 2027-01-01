(function (G) {
  'use strict';
  // «Rework»: the curves of the own income and of the soldiers for the window «Wirtschaft» (src/07e_welt.js) and the page
  // «Krieg» (src/07g_krieg.js). Display only, kept on the page.
  const V = G.Kurve = {};
  const fmt = function (v) { return G.fmt(Math.round(v)); };
  let css = function () {
    css = function () { };
    const e = document.createElement('style');
    e.textContent = '#weCard .ivL{display:flex;align-items:center;gap:6px;margin:2px 0 8px;color:var(--muted);font:600 12.5px var(--display)}#weCard .ivL i{width:14px;height:4px;margin-left:10px}#weCard .ivL i.da{height:0;border-top:2px dashed var(--muted)}#weCard .ivC{display:block;width:100%;height:auto;margin:4px 0 2px}';
    document.head.appendChild(e);
  };
  // ---------- the curve of the income: every ten seconds one point, kept on the page only ----------
  let log = [], of = null;
  V.note = function (g, h) {
    if (of !== g.opts.seed + ':' + h.id || (log.length && log[log.length - 1][0] > g.ticks)) { of = g.opts.seed + ':' + h.id; log = []; }
    if (!log.length || g.ticks - log[log.length - 1][0] >= 100) { log.push([g.ticks, (h.income || 0) * 60, h.troops, g.maxTroops(h), g.inWar(h) ? 1 : 0]); if (log.length > 900) log = log.filter(function (e, i) { return i % 2 === 0; }); }
  };
  // What a war did to the people (27.12.2026, Lenno: «statistics of the population after a war, under Finanzen»): soldiers and
  // the room the towns have for them, the wars as red bands, and for each of the last wars what was there before and after
  V.people = function (g, h, curve) {   // curve: only that (the page «Krieg»)
    css(); const m = h.wst || {}, wars = Object.keys(m).map(Number).filter(function (i) { return g.players[i] && m[i].lost + m[i].kill > 1; }).sort(function (a, b) { return m[b].at - m[a].at; }), T = G.fmtTroops;
    let dead = 0, kill = 0; for (const i of wars) { dead += m[i].lost; kill += m[i].kill; }
    const max = g.maxTroops(h); let s = '<h3>Bevölkerung</h3><div class="wr"><span>' + G.ui.svg('troops', 18) + 'Soldaten</span><b>' + T(h.troops) + '</b><small>Platz ' + T(max) + '</small></div>';
    if (log.length > 3) {
      const W = 560, H = 130, L = 58, B = 6, t0 = log[0][0], t1 = Math.max(t0 + 600, log[log.length - 1][0]); let hi = 1; for (const e of log) hi = Math.max(hi, e[2], e[3]);
      const X = function (t) { return L + (W - L - 8) * (t - t0) / (t1 - t0); }, Y = function (v) { return H - B - (H - B - 12) * v / hi; }, line = function (k) { return log.map(function (e) { return X(e[0]).toFixed(1) + ',' + Y(e[k]).toFixed(1); }).join(' '); };
      s += '<svg class="ivC" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Verlauf deiner Soldaten">';
      for (let i = 0; i < log.length; i++) if (log[i][4]) { let j = i; while (j + 1 < log.length && log[j + 1][4]) j++; const x = X(log[i][0]), x1 = X(log[Math.min(j + 1, log.length - 1)][0]); s += '<rect x="' + x.toFixed(1) + '" y="4" width="' + Math.max(2, x1 - x).toFixed(1) + '" height="' + (H - B - 4) + '" fill="rgba(255,110,96,.16)"/>'; i = j; }
      for (const v of [0, hi]) s += '<path d="M' + L + ' ' + Y(v).toFixed(1) + 'H' + (W - 8) + '" stroke="var(--line)"/><text x="' + (L - 6) + '" y="' + (Y(v) + (v ? 4 : 0)).toFixed(1) + '" text-anchor="end" font-size="12" fill="var(--muted)">' + T(v) + '</text>';
      s += '<polyline fill="none" stroke="var(--muted)" stroke-width="1.6" stroke-dasharray="5 4" points="' + line(3) + '"/><polyline fill="none" stroke="#58b4ff" stroke-width="2.4" stroke-linejoin="round" points="' + line(2) + '"/></svg><p class="ivL"><i style="background:#58b4ff"></i>Soldaten<i class="da"></i>Platz<i style="background:rgba(255,110,96,.4)"></i>Krieg</p>';
    }
    if (!wars.length || curve) return s;
    s += '<div class="wr"><span>' + G.ui.svg('sword', 18) + 'Gefallen in allen Kriegen</span><b class="neg">' + T(dead) + '</b><small>Beim Gegner: ' + T(kill) + '</small></div>';
    const near = function (t) { let b = null; for (const e of log) if (!b || Math.abs(e[0] - t) < Math.abs(b[0] - t)) b = e; return b; };
    for (const i of wars.slice(0, 5)) {
      const r = m[i], q = g.players[i], a = near(r.t), b = near(r.at), live = g.atWar(h, q), d = a && b && b[0] > a[0] ? b[3] - a[3] : 0;
      s += '<div class="wr"><span>' + (live ? 'Krieg gegen ' : 'Nach dem Krieg gegen ') + G.ui.esc(q.name) + '</span><b class="neg">−' + T(r.lost) + '</b><small>Er verlor ' + T(r.kill) + '. Gekostet hat es dich ' + fmt(r.gold) + ' Gold' + (a && b && b[0] > a[0] ? '. Soldaten vorher ' + T(a[2]) + ', ' + (live ? 'jetzt ' + T(h.troops) : 'nachher ' + T(b[2])) + (Math.abs(d) > max * 0.01 ? ', Platz in den Städten ' + (d < 0 ? '−' : '+') + T(Math.abs(d)) : '') : '') + '.</small></div>';
    }
    return s;
  };
  V.curve = function (g) {
    css(); if (log.length < 4) return '';
    const W = 560, H = 150, L = 58, B = 18, t0 = log[0][0], t1 = Math.max(t0 + 600, log[log.length - 1][0]), lg = function (v) { return Math.log(Math.max(1e6, v)) / Math.LN10 + 1e-9; };
    let lo = 99, hi = 0; for (const e of log) { lo = Math.min(lo, lg(e[1])); hi = Math.max(hi, lg(e[1])); }
    lo = Math.floor(lo); hi = Math.max(lo + 1, Math.ceil(hi));
    const X = function (t) { return L + (W - L - 8) * (t - t0) / (t1 - t0); }, Y = function (v) { return H - B - (H - B - 8) * (lg(v) - lo) / (hi - lo); };
    let s = '<svg class="ivC" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Verlauf deines Einkommens">';
    for (let k = lo; k <= hi; k++) { const y = Y(Math.pow(10, k)).toFixed(1); s += '<path d="M' + L + ' ' + y + 'H' + (W - 8) + '" stroke="var(--line)"/><text x="' + (L - 6) + '" y="' + (+y + 4) + '" text-anchor="end" font-size="12" fill="var(--muted)">' + ['1M', '10M', '100M', '1 Mrd', '10 Mrd', '100 Mrd', '1000 Mrd'][k - 6] + '</text>'; }
    const all = (t1 - t0) / 600, step = all > 40 ? 20 : all > 16 ? 10 : all > 6 ? 5 : 1;
    for (let m = step; m < all; m += step) s += '<text x="' + X(t0 + m * 600).toFixed(1) + '" y="' + (H - 3) + '" text-anchor="middle" font-size="12" fill="var(--muted)">' + m + ' min</text>';
    return '<h3>Dein Einkommen pro Minute</h3>' + s + '<polyline fill="none" stroke="var(--accent)" stroke-width="2.4" stroke-linejoin="round" points="' + log.map(function (e) { return X(e[0]).toFixed(1) + ',' + Y(e[1]).toFixed(1); }).join(' ') + '"/></svg>';
  };
})(globalThis.G = globalThis.G || {});
