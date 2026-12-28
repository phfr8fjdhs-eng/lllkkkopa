// «Rework»: the research on the whole screen (plan 8, doku/plan-8-eskalation.md, 26.12.2026). Five areas, each a screen
// of its own: time runs from left to right, every subject is a branch, the side branches grow out of the step they need.
// At the bottom of an area two ways of which a realm takes one. At the right what the chosen step does, what it costs,
// what it helps against and where the thing is bought afterwards. The steps are G.LINES (src/04e_stufen.js); this file
// only shows them. Opened by showTech (src/07_ui.js), taps come in as «bm:…».
(function (G) {
  'use strict';
  const fmt = function (v) { return G.fmt(v); }, esc = function (s) { return G.ui.esc(s); }, svg = function (n, s) { return G.ui.svg(n, s); };
  // the branches of every area, row by row as they lie on the screen; the ways are drawn below
  const AREAS = [
    { id: 'Land', name: 'Land', icon: 'troops', col: '#8fbf5a', rows: [['angriff'], ['wehr'], ['artil'], ['panzer'], ['schutz']], way: ['ldoka', 'ldokb'] },
    { id: 'Luft', name: 'Luft', icon: 'recon', col: '#5ab4f0', rows: [['jaeger'], ['agm'], ['bomber'], ['erdk', 'tarnb'], ['platz'], ['awacs']], way: ['lwega', 'lwegb'] },
    { id: 'See', name: 'See', icon: 'warship', col: '#4fc3b8', rows: [['zerst'], ['aegis'], ['ujagd', 'seel'], ['schlacht'], ['uboot'], ['torp'], ['ubk', 'ubatom'], ['traeger'], ['deck'], ['werft', 'verb']], way: ['swega', 'swegb'] },
    { id: 'Raketen', name: 'Raketen und Abwehr', icon: 'cruise', col: '#ef7d57', rows: [['cruise'], ['srbm'], ['atom'], ['flak'], ['kanone'], ['abm'], ['radar']], way: ['rwega', 'rwegb'] },
    { id: 'Wirtschaft', name: 'Wirtschaft', icon: 'factory', col: '#e6b84a', rows: [['indu'], ['huette'], ['chip'], ['stoff'], ['raff'], ['stadt'], ['repar'], ['bahn'], ['handel']], way: ['wdoka', 'wdokb'] }
  ];
  let area = 'Land', sel = '', foe = 0;
  const clk = function (n) { n = Math.max(0, Math.ceil(n)); return Math.floor(n / 60) + ':' + ('0' + n % 60).slice(-2); };
  const areaOf = function (id) { return AREAS.find(function (a) { return a.id === id; }) || AREAS[0]; };
  // the slots of an area: a column per span of time, more than one where a branch has several steps in it
  function slots(A) {
    const most = [1, 1, 1, 1, 1];
    for (const r of A.rows) for (const id of r) { const n = [0, 0, 0, 0, 0]; for (const t of G.LINE[id].steps) most[t.tier - 1] = Math.max(most[t.tier - 1], ++n[t.tier - 1]); }
    const at = [0]; for (const m of most) at.push(at[at.length - 1] + m);
    return at;
  }
  function stateOf(g, h, t, i, run) {
    const l = G.LINE[t.line], n = g.lineLv(h, t.line);
    if (i < n) return 'ok';
    if (h.tech && h.tech[t.id] === -1) return 'gone';
    if (run[t.id]) return 'run';
    if (i > n || l.n.some(function (k) { return i === n && !g.has(h, k); }) && i === l.free) return 'lock';
    return 'can';
  }
  // the picture of a step: a model has its own, the others the sign of their branch
  const face = function (l, i, h, w) {
    const mk = i + 1, p = G.isModel(l.id) && G.Rework && G.Rework.on && G.Rework.pic ? G.Rework.pic(l.id, mk, h, w) : '';
    return p || svg(l.icon, Math.round(w * 0.56));
  };
  // ---------- what helps against a realm: its strong side and the steps that answer it ----------
  const ANSWER = [
    ['Jäger', function (g, q) { return planes(q, 26); }, G.JAGD ? ['Laam1', 'Ljaeger2', 'Lkanone1'] : ['Lflak1', 'Lkanone1', 'Laegis1']], ['Bomber', function (g, q) { return planes(q, 23); }, G.JAGD ? ['Lflak1', 'Ljaeger2', 'Lkanone1'] : ['Lflak1', 'Lflak2', 'Lkanone1']],
    ['Tarnbomber', function (g, q) { return planes(q, 24); }, ['Lawacs1', 'Lradar4']], ['Flugabwehr', function (g, q) { return builds(q, G.UT.SAM, 0); }, ['Lagm2', 'Lcruise5', 'Ltarnb1']],
    ['Flotte', function (g, q) { return ships(q, 0) + ships(q, 1); }, ['Lagm1', 'Luboot3', 'Lschlacht2']], ['U-Boote', function (g, q) { return ships(q, 2); }, ['Lzerst2', 'Lujagd1']],
    ['Flugzeugträger', function (g, q) { return ships(q, 3); }, ['Ltorp1', 'Luboot3']], ['Gräben', function (g, q) { let n = 0; for (const k in q.gr || {}) n++; return n / 6; }, ['Lartil2', 'Lerdk1', 'Lbomber1']],
    ['Raketensilos', function (g, q) { return builds(q, G.UT.SILO, 0); }, ['Lflak2', 'Lkanone1', 'Lschutz1']], ['Atomwaffen', function (g, q) { return g.has(q, 'atom') ? 2 : 0; }, ['Labm1', 'Lubatom1', 'Lschutz2']],
    ['Panzer', function (g, q) { return (q.tank || 0) / 4; }, ['Lpanzer2', 'Lerdk1', 'Lartil1']]
  ];
  function planes(q, k) { let n = 0; for (const u of q.units) if (u.air) n += u.air[k] | 0; return n / 2; }
  function builds(q, type, cls) { let n = 0; for (const u of q.units) if (u.type === type && (u.cls || 0) === cls) n += 1; return n; }
  function ships(q, cls) { let n = 0; for (const u of q.units) if (u.type === G.UT.WARSHIP && (u.cls || 0) === cls) n++; return n; }
  // [name, how much, ids of steps] of what q has, the strongest first; null: not known (no reconnaissance)
  function strong(g, q) {
    if (!g.knows(g.human, q)) return null;
    return ANSWER.map(function (a) { return [a[0], a[1](g, q), a[2]]; }).filter(function (a) { return a[1] > 0; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 4);
  }
  function foes(g, h) { const l = g.warsOf(h).filter(function (q) { return q.alive && q.type !== G.PT.BOT; }); if (foe && !l.some(function (q) { return q.id === foe; })) foe = 0; return l; }

  // ---------- the page ----------
  function html(g, h, uni) {
    css();
    const A = areaOf(area), at = slots(A), all = at[5], from = G.STUFEN.gold, lab = h.lab || [], q = h.queue || [], rates = g.labRates(h), run = {}, unis = g.labCap(h);
    lab.forEach(function (r, i) { run[r.id] = [r.pts, (rates[i] || 0) * 10]; });
    const enemy = foes(g, h), qf = enemy.find(function (p) { return p.id === foe; }) || enemy[0], st = qf ? strong(g, qf) : null, help = {};
    if (st) for (const e of st) for (const id of e[2]) help[id] = e[0];
    let s = '<div id="techCard" class="bmPage" style="--ac:' + A.col + ';--n:' + all + '"><div class="bmTop"><b class="bmH">Forschung</b><div class="bmTabs">';
    for (const a of AREAS) {
      let n = 0, k = 0, go = 0; for (const r of a.rows.concat([a.way])) for (const id of r) { const l = G.LINE[id]; n += g.lineLv(h, id); k += l.steps.length; for (const t of l.steps) if (run[t.id]) go++; }
      s += '<button type="button" data-act="bm:a:' + a.id + '" aria-pressed="' + (a === A) + '" style="--ac:' + a.col + '">' + svg(a.icon, 20) + '<span>' + a.name + '</span><small>' + n + '/' + (k - 1) + '</small>' + (go ? '<i class="dot"></i>' : '') + '</button>';
    }
    s += '</div><div class="bmGold">' + svg('gold', 16) + '<b>' + fmt(h.gold) + '</b><small>+' + fmt((h.income || 0) * 60) + '/min</small></div><button type="button" class="tx bmX" data-act="close" aria-label="Forschung schliessen" title="Schliessen (Esc)">' + svg('close', 20) + '</button></div>';
    s += '<div class="bmBody"><div class="bmTree"><div class="bmGrid" style="--r:' + A.rows.length + '">';
    // the head: from when each span of time can be researched, and the band behind it
    for (let c = 0; c < 5; c++) { const open = (h.gold || 0) + (h.income || 0) * 60 >= from[c]; s += '<div class="bmEra' + (open ? ' on' : '') + '" style="grid-column:' + (at[c] + 1) + '/' + (at[c + 1] + 1) + ';grid-row:1/' + (A.rows.length + 2) + '"><span>' + 'Stufe ' + (c + 1) + '</span></div>'; }
    const pos = {};
    A.rows.forEach(function (r, y) {
      for (const id of r) {
        const l = G.LINE[id], used = {};
        l.steps.forEach(function (t, i) { const k = used[t.tier] | 0; used[t.tier] = k + 1; pos[t.id] = [at[t.tier - 1] + k, y]; });
      }
    });
    let nodes = '', wires = '';
    A.rows.forEach(function (r, y) {
      for (const id of r) {
        const l = G.LINE[id];
        l.steps.forEach(function (t, i) {
          const c = stateOf(g, h, t, i, run), x = pos[t.id][0], rr = run[t.id], qi = q.indexOf(t.id);
          if (i) wires += wire(pos[l.steps[i - 1].id], pos[t.id], c === 'ok' ? 'ok' : c === 'can' || c === 'run' ? 'can' : '');
          let out = '';
          if (!i) for (const k of l.n) { if (pos[k]) wires += wire(pos[k], pos[t.id], g.has(h, k) ? (c === 'ok' ? 'ok' : 'can') : '', 1); else if (!g.has(h, k)) out += '<span class="bmNeed">braucht ' + esc(G.TECH_BY[k].name) + '</span>'; }
          nodes += '<button type="button" class="bmN ' + c + (sel === t.id ? ' sel' : '') + (G.isModel(id) ? ' model' : '') + '" data-act="bm:s:' + t.id + '" style="grid-column:' + (x + 1) + ';grid-row:' + (y + 2) + '" title="' + esc(t.name + ': ' + t.what) + '"><span class="bmF">' + face(l, i, h, 46) + '</span><span class="bmT">' + (i ? '' : '<em>' + esc(l.name) + '</em>') + '<b>' + esc(t.name) + '</b>' +
            '<small>' + (out || (c === 'ok' ? 'erforscht' : rr ? 'noch ' + (rr[1] > 0 ? clk((g.techCost(t.id) - rr[0]) / rr[1]) : '–') : c === 'gone' ? 'ausgeschlossen' : fmt(g.techGold(h, t.id)))) + '</small></span>' +
            (c === 'ok' ? '<i class="bmOk">✓</i>' : '') + (qi >= 0 ? '<i class="bmQ">' + (qi + 1) + '</i>' : '') + (help[t.id] && c !== 'ok' && c !== 'gone' ? '<i class="bmHelp" title="Hilft gegen ' + esc(help[t.id]) + '">hilft</i>' : '') + (rr ? '<u style="width:' + Math.floor(100 * rr[0] / g.techCost(t.id)) + '%"></u>' : '') + '</button>';
        });
      }
    });
    s += '<svg class="bmWires" viewBox="0 0 ' + all * 100 + ' ' + A.rows.length * 100 + '" preserveAspectRatio="none" style="grid-column:1/' + (all + 1) + ';grid-row:2/' + (A.rows.length + 2) + '">' + wires + '</svg>' + nodes;
    // the two ways: only one of them in a game
    s += '<div class="bmWay" style="grid-column:1/' + (all + 1) + ';grid-row:' + (A.rows.length + 2) + '"><span class="bmWh"><b>Dein Weg</b><small>nur einer von beiden</small></span>';
    A.way.forEach(function (id, k) {
      const l = G.LINE[id], t = l.steps[0], c = stateOf(g, h, t, 0, run), rr = run[t.id];
      s += (k ? '<span class="bmOr">oder</span>' : '') + '<button type="button" class="bmW ' + c + (sel === t.id ? ' sel' : '') + '" data-act="bm:s:' + t.id + '">' + svg(l.icon, 26) + '<span><b>' + esc(t.name) + '</b><small>' + esc(t.what) + '</small></span><em>' + (c === 'ok' ? '✓' : c === 'gone' ? '–' : c === 'lock' ? 'braucht ' + esc(l.n.map(function (n) { return G.TECH_BY[n].name; }).join(', ')) : fmt(g.techGold(h, t.id))) + '</em>' + (rr ? '<u style="width:' + Math.floor(100 * rr[0] / g.techCost(t.id)) + '%"></u>' : '') + '</button>';
    });
    s += '</div></div></div><aside class="bmSide">' + side(g, h, run, unis, uni) + lane(g, h, run, unis) + against(g, h, enemy, qf, st) + '</aside></div></div>';
    return s;
  }
  // a wire from box a to box b (in hundredths of a slot); down: it leaves at the bottom of a and enters b from the left
  function wire(a, b, c, down) {
    const x1 = a[0] * 100 + 50, y1 = a[1] * 100 + 50, x2 = b[0] * 100 + (down && b[0] > a[0] ? 6 : 50), y2 = b[1] * 100 + 50, xm = b[0] > a[0] ? b[0] * 100 - 1 : x1 - 47;
    const d = a[1] === b[1] ? 'M' + x1 + ' ' + y1 + 'H' + x2 : b[0] > a[0] ? 'M' + x1 + ' ' + y1 + 'H' + xm + 'V' + y2 + 'H' + x2 : 'M' + (x1 - 40) + ' ' + y1 + 'H' + xm + 'V' + y2 + 'H' + (x1 - 40);
    return '<path d="' + d + '" class="' + c + '"/>';
  }
  const btn = function (act, text, off, cls) { return '<button type="button" class="bmB ' + (cls || '') + '" data-act="' + act + '"' + (off ? ' disabled' : '') + '>' + text + '</button>'; };
  function side(g, h, run, unis, uni) {
    const t = G.TECH_BY[sel];
    if (!unis) return '<div class="bmBox">' + uni + '</div>' + (t && t.line ? info(g, h, t, run, unis) : '');
    if (t && t.line) return info(g, h, t, run, unis);
    return '<div class="bmBox"><b class="bmBig">So geht es</b><ol class="bmHow"><li><b>Forschen:</b> kostet Gold und Zeit in einer Uni.</li><li><b>Kaufen:</b> mit Gold und Rohstoffen, im Hafen, am Flugplatz oder in der Bauleiste.</li><li><b>Einsetzen.</b></li></ol><small>Gebäudestufen geben mehr Platz und mehr Menge. Bessere Technik kommt nur von hier. Tippe ein Kästchen an.</small></div>';
  }
  function info(g, h, t, run, unis) {
    const l = G.LINE[t.line], i = t.lv - 1, c = stateOf(g, h, t, i, run), rr = run[t.id], q = h.queue || [], lab = h.lab || [], rich = g.opts.infiniteGold, paid = rich || (h.techPaid && h.techPaid[t.id]), cost = g.techGold(h, t.id);
    const rate = g.uniRate() * 10 * G.LANG.fundMul[h.fund | 0], secs = clk((g.techCost(t.id) - (h.techPts && h.techPts[t.id] || 0)) / rate);
    let go = '';
    if (c === 'ok') go = '<p class="bmDone">✓ Erforscht</p>';
    else if (c === 'gone') go = '<p class="bmNo">Du hast den anderen Weg gewählt.</p>';
    else if (rr) go = btn('tstop:' + t.id, 'Läuft, anhalten');
    else if (q.indexOf(t.id) >= 0) go = btn('tunq:' + t.id, 'Aus der Warteschlange nehmen');
    else if (!unis) go = '<p class="bmNo">Dafür brauchst du eine Uni.</p>';
    else if (c === 'can' && lab.length < unis) go = btn('tech:' + t.id, 'Erforschen' + (paid ? '' : ' · ' + fmt(cost)), !paid && h.gold < cost, 'go');
    else { const w = g.queueWhy(h, t.id); go = w ? '<p class="bmNo">' + esc(w) + '</p>' : btn('tqueue:' + t.id, 'Einreihen' + (paid ? '' : ' · ' + fmt(cost)), false, 'go'); }
    let n = '';
    if (G.isModel(t.line)) n = models(g, h, l, i);
    return '<div class="bmBox bmInfo ' + c + '"><div class="bmPic">' + face(l, i, h, 96) + '</div><em>' + esc(l.name) + (l.steps.length > 1 ? ' · Stufe ' + t.lv + ' von ' + l.steps.length : '') + '</em><b class="bmBig">' + esc(t.name) + '</b><p>' + esc(t.what) + '</p>' + n +
      (l.vs ? '<div class="bmL"><span>Hilft gegen</span><b>' + esc(l.vs) + '</b></div>' : '') + (l.buy ? '<div class="bmL"><span>Danach kaufen</span><b>' + esc(l.buy) + '</b></div>' : '') +
      (c === 'ok' || c === 'gone' ? '' : '<div class="bmL"><span>Kostet</span><b>' + (paid ? 'schon bezahlt' : fmt(cost) + ' Gold') + ', ' + secs + ' min</b></div>' + (t.tier > 2 && !paid ? '<div class="bmL"><span>Preis</span><b>sinkt mit jedem Land, das es hat</b></div>' : '')) +
      (t.needs.length && c === 'lock' ? '<div class="bmL"><span>Braucht</span><b>' + t.needs.map(function (k) { return esc(G.TECH_BY[k].name) + (g.has(h, k) ? ' ✓' : ''); }).join(', ') + '</b></div>' : '') + go + '</div>';
  }
  // a model beside the one before: what it costs to buy
  function models(g, h, l, i) {
    const cls = ['zerst', 'schlacht', 'uboot', 'traeger'].indexOf(l.id), type = cls >= 0 ? G.UT.WARSHIP : { jaeger: 26, bomber: 23, tarnb: 24 }[l.id] || 'tank', c = g.modelBase(type, Math.max(0, cls)) * G.mkCost(i + 1, type, Math.max(0, cls));
    const e = G.planeEye(type, i + 1);
    return '<div class="bmL"><span>Ein Stück kostet</span><b>' + fmt(c) + ' Gold</b></div>' + (e ? '<div class="bmL"><span>Radar</span><b>' + e[0] + ' von 10</b></div><div class="bmL"><span>Tarnung</span><b>' + e[1] + ' von 10</b></div>' : '');
  }
  // what runs, and what waits
  function lane(g, h, run, unis) {
    const lab = h.lab || [], q = h.queue || []; if (!unis) return '';
    let s = '<div class="bmBox"><b class="bmSm">Unis ' + lab.length + ' von ' + unis + '</b>';
    for (const r of lab) { const x = run[r.id], c = g.techCost(r.id); s += '<button type="button" class="bmRun" data-act="bm:g:' + r.id + '"><b>' + esc(G.TECH_BY[r.id].name) + '</b><small>' + (x[1] > 0 ? clk((c - x[0]) / x[1]) : 'kein Gold') + '</small><u><i style="width:' + Math.floor(100 * x[0] / c) + '%"></i></u></button>'; }
    for (let k = lab.length; k < unis; k++) s += '<div class="bmIdle">Eine Uni hat nichts zu tun</div>';
    if (q.length) s += '<div class="bmQu">' + q.map(function (id, k) { return '<button type="button" data-act="tunq:' + id + '" title="Aus der Warteschlange nehmen">' + (k + 1) + '. ' + esc(G.TECH_BY[id].name) + ' <i>×</i></button>'; }).join('') + '</div>';
    s += '<div class="bmFund"><small>Tempo</small>'; const f = h.fund | 0, L = G.LANG;
    for (let k = 0; k <= 4; k++) s += '<button type="button" data-act="fund:' + k + '" aria-pressed="' + (k === f) + '" title="' + (k ? fmt(g.px(L.fundCost[k]) * 600) + ' Gold pro Minute und Uni' : 'ohne Aufpreis') + '">×' + String(L.fundMul[k]).replace('.', ',') + '</button>';
    return s + '</div><small class="bmMut">' + (f ? 'Kostet ' + fmt(g.px(L.fundCost[f]) * 600) + ' pro Minute und Uni.' : 'Schneller forschen kostet laufend Gold.') + '</small>' + btn('unis', 'Unis verwalten', false, 'thin') + '</div>';
  }
  // the enemy: what he has, and which steps help
  function against(g, h, list, q, st) {
    if (!q) return '';
    let s = '<div class="bmBox"><b class="bmSm">Dein Gegner</b><div class="bmFoes">' + list.slice(0, 4).map(function (p) { return '<button type="button" data-act="bm:f:' + p.id + '" aria-pressed="' + (p === q) + '">' + esc(p.name) + '</button>'; }).join('') + '</div>';
    if (!st) return s + '<small class="bmMut">Was ' + esc(q.name) + ' hat, siehst du erst mit einem Spion oder Radar.</small></div>';
    if (!st.length) return s + '<small class="bmMut">Noch keine besonderen Waffen.</small></div>';
    for (const e of st) s += '<div class="bmVs"><span>' + e[0] + '</span><div>' + e[2].map(function (id) { return G.TECH_BY[id]; }).filter(Boolean).map(function (t) { return '<button type="button" data-act="bm:g:' + t.id + '"' + (g.has(h, t.id) ? ' class="ok"' : '') + '>' + esc(t.name) + '</button>'; }).join('') + '</div></div>';
    return s + '</div>';
  }
  function act(what) {
    const a = what.split(':'); let go = false;
    if (a[1] === 'a') { area = a[2]; sel = ''; }
    else if (a[1] === 's') { const t = G.TECH_BY[a[2]]; if (sel === t.id && now() - selAt < 500) go = true; sel = t.id; selAt = now(); }
    else if (a[1] === 'g') { sel = a[2]; const A = AREAS.find(function (x) { return x.rows.concat([x.way]).some(function (r) { return r.indexOf(G.TECH_BY[sel].line) >= 0; }); }); if (A) area = A.id; }
    else if (a[1] === 'f') foe = +a[2];
    G.ui.showTech();
    if (a[1] === 'g') { const e = document.querySelector('.bmN.sel'); if (e) e.scrollIntoView({ block: 'nearest', inline: 'center' }); }
    if (go) { const b = document.querySelector('.bmInfo .bmB.go:not(:disabled)'); if (b) b.click(); }
  }
  let selAt = 0; const now = function () { return performance.now(); };
  function css() {
    if (document.getElementById('bmCss')) return;
    const e = document.createElement('style'); e.id = 'bmCss';
    e.textContent = '#modal:has(.bmPage){padding:0;background:#0b1520;z-index:50}#modalCard:has(>.bmPage){width:100%;max-width:none;height:100%;max-height:none;border:0;border-radius:0;padding:0;overflow:hidden;background:radial-gradient(120% 90% at 30% 0,#16283a,#0b1520)}' +
      'body:has(#modal:not([hidden]) .bmPage) #feed{position:fixed;z-index:60;right:12px;left:auto;bottom:12px;top:auto;max-width:300px}body:has(#modal:not([hidden]) .bmPage) #feed .msg{font-size:13px;opacity:.96}' +
      '.bmPage{display:flex;flex-direction:column;height:100%;font-family:var(--display)}.bmTop{display:flex;align-items:center;gap:14px;height:60px;padding:0 64px 0 18px;border-bottom:1px solid var(--line);flex:none;position:relative}.bmH{font:700 24px var(--display)}' +
      '.bmTabs{display:flex;gap:4px;flex:1;height:100%;overflow-x:auto;scrollbar-width:none}.bmTabs button{position:relative;display:flex;align-items:center;gap:8px;padding:0 16px;border:0;background:none;color:var(--muted);font:600 17px var(--display);white-space:nowrap;cursor:pointer;border-bottom:3px solid transparent}.bmTabs button svg{fill:currentColor;flex:none}.bmTabs small{font:600 13px var(--display);opacity:.75}' +
      '.bmTabs button[aria-pressed=true]{color:#fff;border-color:var(--ac);background:linear-gradient(0deg,color-mix(in srgb,var(--ac) 26%,transparent),transparent)}.bmTabs button[aria-pressed=true] svg{fill:var(--ac)}.bmTabs .dot{position:absolute;top:12px;right:6px;width:8px;height:8px;border-radius:50%;background:#58b4ff}' +
      '.bmGold{display:flex;align-items:center;gap:6px;color:var(--accent);white-space:nowrap}.bmGold svg{fill:currentColor}.bmGold b{font:700 20px var(--display)}.bmGold small{color:var(--muted);font-size:13px}#techCard .bmX{position:absolute;right:10px;top:10px;width:40px;height:40px;z-index:3}' +
      '.bmBody{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,1fr) 330px}.bmTree{overflow:auto;padding:10px 14px 12px}.bmGrid{display:grid;grid-template-columns:repeat(var(--n),minmax(148px,1fr));grid-template-rows:26px repeat(var(--r),minmax(64px,1fr)) auto;gap:0;height:100%;position:relative}' +
      '.bmEra{border-left:1px solid rgba(190,215,240,.13);background:rgba(0,0,0,.16)}.bmEra.on{background:rgba(255,255,255,.028)}.bmEra span{display:block;padding:3px 9px;font:600 13px var(--display);color:var(--muted)}.bmEra.on span{color:var(--ac)}' +
      '.bmWires{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}.bmWires path{fill:none;stroke:rgba(190,215,240,.22);stroke-width:2;vector-effect:non-scaling-stroke}.bmWires path.can{stroke:rgba(244,183,64,.75)}.bmWires path.ok{stroke:var(--ac);stroke-width:3}' +
      '.bmN{position:relative;align-self:center;display:grid;grid-template-columns:44px minmax(0,1fr);gap:8px;align-items:center;margin:4px 9px;min-height:50px;max-height:74px;height:calc(100% - 8px);padding:4px 8px 4px 5px;border:1.5px solid rgba(190,215,240,.2);border-radius:10px;background:#182635;color:var(--ink);text-align:left;cursor:pointer;overflow:visible}' +
      '.bmN:hover{border-color:#fff}.bmF{display:grid;place-items:center;width:44px;height:44px;border-radius:7px;background:rgba(190,215,240,.09);overflow:hidden}.bmF svg{fill:currentColor}.bmF .mpic,.bmPic .mpic{image-rendering:pixelated}.model .bmF{background:radial-gradient(circle,#6f93ad,#38546a)}' +
      '.bmT{display:grid;line-height:1.08}.bmT em{font:600 11.5px var(--display);color:var(--ac)}.bmT b{font:600 15.5px/1.05 var(--display);overflow-wrap:anywhere}.bmT small{font:600 13px var(--display);color:var(--muted)}.bmNeed{color:#ffb08a;font-size:12px}' +
      '.bmN.ok{background:color-mix(in srgb,var(--ac) 30%,#15222f);border-color:var(--ac)}.bmN.ok small{color:inherit;opacity:.7}.bmN.can{border-color:var(--accent);background:#2a2c2b}.bmN.can small{color:var(--accent)}.bmN.run{border-color:#58b4ff;background:#17314a}.bmN.lock,.bmN.time{color:#a9bac9}.bmN.lock .bmF,.bmN.time .bmF{opacity:.55}.bmN.gone{opacity:.35}' +
      '.bmN.sel,.bmW.sel{outline:2.5px solid #fff;outline-offset:1px}.bmOk{position:absolute;right:-6px;top:-6px;width:18px;height:18px;border-radius:50%;background:var(--ac);color:#0b1520;font:700 12px/18px var(--display);text-align:center}.bmQ{position:absolute;right:-6px;top:-6px;width:20px;height:20px;border-radius:50%;background:#58b4ff;color:#06203a;font:700 13px/20px var(--display);text-align:center}' +
      '.bmHelp{position:absolute;left:-4px;top:-8px;padding:0 6px;border-radius:7px;background:#ff7a5c;color:#2b0c04;font:700 11.5px/16px var(--display)}.bmN u,.bmW u{position:absolute;left:0;bottom:0;height:4px;border-radius:0 0 0 8px;background:#58b4ff}' +
      '.bmWay{display:flex;align-items:stretch;gap:10px;margin-top:10px;padding:10px;border-top:1px solid var(--line)}.bmWh{display:grid;align-content:center;width:120px;flex:none}.bmWh b{font-size:17px}.bmWh small{color:var(--muted)}.bmOr{align-self:center;color:var(--muted);font-size:15px}' +
      '.bmW{position:relative;flex:1;display:flex;align-items:center;gap:12px;padding:9px 14px;border:1.5px solid rgba(190,215,240,.2);border-radius:12px;background:#182635;color:var(--ink);text-align:left;cursor:pointer}.bmW svg{fill:var(--ac);flex:none}.bmW span{flex:1;display:grid}.bmW b{font:700 17px var(--display)}.bmW small{font:500 13.5px/1.2 var(--body);color:var(--muted)}.bmW em{font:600 14px var(--display);color:var(--accent);max-width:120px;text-align:right}.bmW.can{border-color:var(--accent)}.bmW.ok{border-color:var(--ac);background:color-mix(in srgb,var(--ac) 30%,#15222f)}.bmW.gone{opacity:.35}.bmW.lock em{color:#ffb08a}' +
      '.bmSide{overflow-y:auto;padding:12px 14px 90px;border-left:1px solid var(--line);background:rgba(0,0,0,.2);display:grid;align-content:start;gap:12px}.bmBox{padding:12px;border:1px solid var(--line);border-radius:12px;background:rgba(255,255,255,.035);display:grid;gap:7px}.bmBox p{margin:0;font:500 15px/1.35 var(--body)}.bmBox>em{font:600 13px var(--display);color:var(--ac)}' +
      '.bmPic{display:grid;place-items:center;height:112px;border-radius:9px;background:radial-gradient(circle,#6f93ad,#2c4457)}.bmPic svg{fill:#eaf1f7}.bmBig{font:700 23px/1.05 var(--display)}.bmSm{font:700 16px var(--display)}.bmL{display:grid;grid-template-columns:98px 1fr;gap:8px;font:500 14px/1.25 var(--body)}.bmL span{color:var(--muted)}.bmL b{font-weight:600}' +
      '.bmB{min-height:42px;border:1px solid var(--line);border-radius:10px;background:rgba(255,255,255,.06);color:var(--ink);font:700 16px var(--display);cursor:pointer}.bmB.go{background:var(--accent);color:#1b1405;border:0}.bmB:disabled{opacity:.45;cursor:default}.bmB.thin{min-height:32px;font-size:14px;font-weight:600}.bmDone{color:var(--ac);font-weight:700!important}.bmNo{color:#ffb08a}.bmMut,.bmBox small{color:var(--muted);font-size:13px;line-height:1.3}' +
      '.bmHow{margin:0;padding-left:20px;font:500 14.5px/1.35 var(--body)}.bmRun{display:grid;grid-template-columns:1fr auto;gap:3px;border:0;background:none;color:inherit;text-align:left;padding:0;cursor:pointer;font:600 14.5px var(--display)}.bmRun u{grid-column:1/3;height:5px;border-radius:3px;background:rgba(255,255,255,.12);overflow:hidden;text-decoration:none}.bmRun u i{display:block;height:100%;background:#58b4ff}.bmIdle{padding:5px 9px;border:1px dashed var(--accent);border-radius:8px;color:var(--accent);font:600 14px var(--display)}' +
      '.bmQu,.bmFoes{display:flex;flex-wrap:wrap;gap:4px}.bmQu button,.bmFoes button,.bmVs button,.bmFund button{padding:4px 8px;border:1px solid var(--line);border-radius:7px;background:none;color:var(--ink);font:600 13px var(--display);cursor:pointer}.bmQu i{font-style:normal;color:var(--muted)}.bmFoes button[aria-pressed=true],.bmFund button[aria-pressed=true]{border-color:var(--accent);background:rgba(244,183,64,.18)}.bmFund{display:flex;gap:4px;align-items:center}.bmFund button{flex:1;padding:6px 0}' +
      '.bmVs{display:grid;grid-template-columns:92px 1fr;gap:8px;align-items:start;font:600 14px var(--display)}.bmVs>div{display:flex;flex-wrap:wrap;gap:4px}.bmVs button{border-color:#ff7a5c88}.bmVs button.ok{border-color:#63d391;color:#63d391}' +
      '@media(max-width:1180px){.bmBody{grid-template-columns:minmax(0,1fr) 270px}.bmTabs button{padding:0 10px;font-size:15px}.bmH{display:none}}' +
      '@media(max-width:760px){.bmTop{height:52px;padding:0 50px 0 4px;gap:4px}#techCard .bmX{top:6px;right:4px}.bmTabs button span{display:none}.bmTabs button[aria-pressed=true] span{display:inline;max-width:86px;overflow:hidden;text-overflow:ellipsis}.bmTabs small{display:none}.bmGold small{display:none}.bmBody{display:flex;flex-direction:column}.bmTree{flex:1;min-height:0;padding:6px}.bmGrid{grid-template-columns:repeat(var(--n),172px)}.bmSide{flex:none;max-height:42%;padding:8px 10px 12px;border-left:0;border-top:1px solid var(--line)}.bmPic{display:none}.bmWay{flex-direction:column;width:min(94vw,520px);position:sticky;left:0}.bmWh{width:auto}.bmOr{align-self:center}}';
    document.head.appendChild(e);
  }
  G.Baum = { html: html, act: act, strong: strong, show: function (id) { act('bm:g:' + id); }, areas: AREAS };
})(globalThis.G = globalThis.G || {});
