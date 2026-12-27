(function (G) {
  'use strict';
  // «Rework»: the page «Investieren» of the window «Wirtschaft» (src/07e_welt.js) and the curve of the own income. The
  // rules: src/04i_invest.js, doku/welt.md, «Investitionen». Display only; a click sends the order {k: 'inv', g: line}.
  const V = G.Invest = {};
  const fmt = function (v) { return G.fmt(Math.round(v)); };
  let css = function () {
    css = function () { };
    const e = document.createElement('style');
    e.textContent = '#weCard .iv{margin-top:12px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}#weCard .ivL{display:flex;flex-direction:column;gap:7px;padding:11px 12px;border:1px solid var(--line);border-radius:12px;background:rgba(255,255,255,.03)}' +
      '#weCard .ivH{display:flex;align-items:center;gap:8px;font:700 16px var(--display)}#weCard .ivH small{margin-left:auto;color:var(--muted);font:600 12px var(--display)}#weCard .ivS{display:flex;gap:4px}#weCard .ivS i{flex:1;height:6px;border-radius:3px;background:rgba(255,255,255,.12);overflow:hidden}#weCard .ivS i.ok{background:#35c46a}#weCard .ivS i u{display:block;height:100%;background:#58b4ff}' +
      '#weCard .ivN{font:700 18px var(--display)}#weCard .ivP{margin:0;font-size:13.5px;color:var(--muted);line-height:1.35}#weCard .ivP b{color:#63d391}#weCard .ivL .wb{justify-content:center;margin-top:auto}#weCard .ivC{display:block;width:100%;height:auto;margin:4px 0 2px}' +
      '@media(max-width:560px){#weCard .iv{grid-template-columns:1fr}}';
    document.head.appendChild(e);
  };
  const mins = function (m) { return m < 1.5 ? 'gut einer Minute' : m < 60 ? Math.round(m) + ' Minuten' : 'über einer Stunde'; };
  V.page = function (g, h) {
    css();
    const I = G.INV, rich = g.opts.infiniteGold; let best = '', bm = 1e9;
    for (const l of G.INVEST) { if (g.invWhy(h, l.id)) continue; const w = g.invGain(h, l.id), m = g.invCost(h, l.id) / Math.max(1, w); if (w > 0 && m < bm) { bm = m; best = l.id; } }
    let s = '<p class="notes">Grosse Projekte für das ganze Land. Jedes baust du einmal, sie wirken für immer und steigern sich gegenseitig: So wächst dein Einkommen steil, nicht nur mit mehr Städten. Was andere Länder schon haben, wird billiger.</p><div class="iv">';
    for (const l of G.INVEST) {
      const n = g.invLv(h, l.id), end = h.invB && h.invB[l.id], c = g.invCost(h, l.id), gain = g.invGain(h, l.id), up = Math.round(100 * (l.id === 'technik' ? I.all : I.up)[Math.min(n, 4)]);
      let bar = ''; for (let i = 0; i < l.steps.length; i++) bar += '<i class="' + (i < n ? 'ok' : '') + '" title="' + l.steps[i][0] + '">' + (i === n && end ? '<u style="width:' + Math.round(100 * (1 - (end - g.ticks) / I.ticks[n])) + '%"></u>' : '') + '</i>';
      s += '<div class="ivL"><div class="ivH">' + G.ui.svg(l.icon, 20) + l.name + '<small>' + (n ? '×' + g.invMul(h, l.id).toFixed(1) : '') + '</small></div><div class="ivS">' + bar + '</div>';
      if (n >= l.steps.length) s += '<div class="ivN">Alles gebaut</div><p class="ivP">' + l.what + '</p>';
      else s += '<div class="ivN">' + l.steps[n][0] + '</div><p class="ivP">' + l.what + ': <b>+' + up + ' %</b>' + (l.id === 'technik' ? ', Forschung nochmals billiger' : '') + '.<br>Jetzt etwa <b>+' + fmt(gain) + '</b> pro Minute' + (gain > 0 ? ', bezahlt in ' + mins(c / gain) : '') + '.</p>' +
        '<button type="button" class="wb' + (best === l.id ? ' go' : '') + '" data-act="we:inv:' + l.id + '"' + (end || (!rich && h.gold < c) ? ' disabled' : '') + '>' + (end ? 'Im Bau, noch ' + Math.max(1, Math.ceil((end - g.ticks) / 10)) + ' s' : 'Bauen <small>' + fmt(rich ? 0 : c) + (best === l.id ? ' · lohnt sich am meisten' : '') + '</small>') + '</button>';
      s += '</div>';
    }
    return s + '</div>';
  };
  // may the owner start one now? (a dot on the bar)
  V.can = function (g, h) { for (const l of G.INVEST) if (!g.invWhy(h, l.id) && h.gold >= g.invCost(h, l.id)) return true; return false; };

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
    const max = g.maxTroops(h); let s = '<h3>Bevölkerung</h3><div class="wr"><span>' + G.ui.svg('troops', 18) + 'Soldaten</span><b>' + T(h.troops) + '</b><small>Platz in deinen Städten: ' + T(max) + '. Mehr Städte, mehr Platz.</small></div>';
    if (log.length > 3) {
      const W = 560, H = 130, L = 58, B = 6, t0 = log[0][0], t1 = Math.max(t0 + 600, log[log.length - 1][0]); let hi = 1; for (const e of log) hi = Math.max(hi, e[2], e[3]);
      const X = function (t) { return L + (W - L - 8) * (t - t0) / (t1 - t0); }, Y = function (v) { return H - B - (H - B - 12) * v / hi; }, line = function (k) { return log.map(function (e) { return X(e[0]).toFixed(1) + ',' + Y(e[k]).toFixed(1); }).join(' '); };
      s += '<svg class="ivC" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Verlauf deiner Soldaten">';
      for (let i = 0; i < log.length; i++) if (log[i][4]) { let j = i; while (j + 1 < log.length && log[j + 1][4]) j++; const x = X(log[i][0]), x1 = X(log[Math.min(j + 1, log.length - 1)][0]); s += '<rect x="' + x.toFixed(1) + '" y="4" width="' + Math.max(2, x1 - x).toFixed(1) + '" height="' + (H - B - 4) + '" fill="rgba(255,110,96,.16)"/>'; i = j; }
      for (const v of [0, hi]) s += '<path d="M' + L + ' ' + Y(v).toFixed(1) + 'H' + (W - 8) + '" stroke="var(--line)"/><text x="' + (L - 6) + '" y="' + (Y(v) + (v ? 4 : 0)).toFixed(1) + '" text-anchor="end" font-size="12" fill="var(--muted)">' + T(v) + '</text>';
      s += '<polyline fill="none" stroke="var(--muted)" stroke-width="1.6" stroke-dasharray="5 4" points="' + line(3) + '"/><polyline fill="none" stroke="#58b4ff" stroke-width="2.4" stroke-linejoin="round" points="' + line(2) + '"/></svg><p class="notes"><b style="color:#58b4ff">Blau</b>: Soldaten. Gestrichelt: Platz in den Städten. Rot hinterlegt: Krieg.</p>';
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
