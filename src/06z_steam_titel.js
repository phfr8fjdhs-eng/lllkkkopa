// Steam version: settings of the graphics, title screen, loading screen, end screen, and the bridge to the program (app/).
// The start form, the settings and the end card are still made by src/07_ui.js; here their parts only get a new place
// and frame (looks: src/06z_steam_stil.css), so nothing of the form is lost and every listener stays. Page only.
//   Settings (localStorage 'grenzland.steam'), read by the other Steam modules, a change also as event 'steam:grafik':
//   G.Steam.guete 'low' | 'medium' | 'high' | 'auto'    G.Steam.fxStaerke 0 to 1.5 (1)    G.Steam.wackeln 0 to 1 (1)
//   In the address, for tests: ?guete=low&fx=0.5&wackeln=0&titelbild=0
(function () {
  'use strict';
  const G = globalThis.G, Z = G.Steam; if (!Z) return;
  const KEY = 'grenzland.steam', $ = function (id) { return document.getElementById(id); }, root = document.documentElement, app = globalThis.grenzland || null;
  root.classList.add('steam');

  // ---------- settings: before anything else reads them ----------
  const GUETE = [['auto', 'Automatisch', 'Das Spiel wählt nach deiner Grafikkarte.'], ['low', 'Niedrig', 'Für schwache Laptops: weniger Teilchen, einfacheres Wasser, kleinere Bilder.'],
    ['medium', 'Mittel', 'Gutes Bild bei ruhiger Bildrate.'], ['high', 'Hoch', 'Alles an. Braucht eine eigene Grafikkarte.']];
  const set = { guete: 'auto', fx: 1, wackeln: 1 }, num = function (v, a, b, d) { v = +v; return isFinite(v) ? Math.min(b, Math.max(a, v)) : d; };
  const known = function (k) { return GUETE.some(function (q) { return q[0] === k; }); };
  let Q = null; try { Q = new URLSearchParams(location.search); } catch (e) { /* no address */ }
  try { const s = JSON.parse(localStorage.getItem(KEY) || '{}'); if (known(s.guete)) set.guete = s.guete; if ('fx' in s) set.fx = num(s.fx, 0, 1.5, 1); if ('wackeln' in s) set.wackeln = num(s.wackeln, 0, 1, 1); } catch (e) { /* storage may be unavailable */ }
  if (Q) { { const g = { niedrig: 'low', mittel: 'medium', hoch: 'high' }[Q.get('guete')] || Q.get('guete'); if (known(g)) set.guete = g; } if (Q.get('fx')) set.fx = num(Q.get('fx'), 0, 1.5, 1); if (Q.get('wackeln')) set.wackeln = num(Q.get('wackeln'), 0, 1, 1); }
  function use() { Z.guete = set.guete; Z.fxStaerke = set.fx; Z.wackeln = set.wackeln; root.dataset.guete = set.guete; }
  use();
  function change(k, v) { set[k] = v; use(); try { localStorage.setItem(KEY, JSON.stringify(set)); } catch (e) { /* this time only */ } try { window.dispatchEvent(new CustomEvent('steam:grafik', { detail: { guete: set.guete, fxStaerke: set.fx, wackeln: set.wackeln } })); } catch (e) { /* no one listens */ } }

  // ---------- the bridge: achievements and leaving. Without the program both do nothing ----------
  const told = {}; let full = false;
  Z.ereignis = function (name) { if (told[name]) return; told[name] = true; if (app && app.ereignis) app.ereignis(name); };
  Z.ereignisse = told;
  if (app) { if (app.beiVollbild) app.beiVollbild(function (v) { full = v; const b = $('stVoll'); if (b) b.checked = v; }); if (app.info) app.info().then(function (i) { if (i) { full = i.voll; Z.programm = i; const v = $('stVersion'); if (v) v.textContent = version(); } }).catch(function () { /* only the number is missing */ }); }
  const version = function () { return 'Version ' + (Z.programm ? Z.programm.version : '2.1'); };
  // looked at once a second; a game with cheats or a scene of «Änderungen» counts for nothing
  function achievements() {
    const g = G.ui && G.ui.game, h = g && g.human; if (!g || !h || g.phase !== 'play') return; const o = g.opts || {}, lv = g.lv;
    if (lv && lv.def && lv.def.show) return; if (lv) { if (lv.over && lv.result && lv.result.win) Z.ereignis('erstes_level'); return; }
    if (o.infiniteGold || o.infiniteTroops || o.instantBuild || o.allTech) return;
    const land = h.tiles / Math.max(1, g.map.landTiles - g.falloutCount), UT = G.UT;
    if (h.conquests >= 1) Z.ereignis('erster_gegner'); if (h.conquests >= 10) Z.ereignis('zehn_gegner'); if (land >= 0.1) Z.ereignis('zehntel_land'); if (land >= 0.25) Z.ereignis('viertel_land');
    if (h.alive && g.ticks - g.playStart >= 36000) Z.ereignis('stunde_null');
    if (!told.erste_atombombe && g.nukes) for (const u of g.nukes) if (u.owner === h && (u.type === UT.ATOM || u.type === UT.HYDRO)) { Z.ereignis('erste_atombombe'); break; }
  }
  if (app || (Q && Q.get('ereignisse'))) setInterval(function () { try { achievements(); } catch (e) { /* never in the way of the game */ } }, 1000);

  // ---------- the wordmark: own letters, cut through by a border ----------
  const LET = { G: ['M12 0H46L58 12V33H40V24L34 18H24L18 24V76L24 82H34L40 76V62H30V46H58V88L46 100H12L0 88V12Z', 58], R: ['M0 0H46L58 12V45L49 55L61 100H42L32 61H18V100H0ZM18 17H34L40 23V38L34 44H18Z', 61], E: ['M0 0H50V17H18V41H44V58H18V83H50V100H0Z', 50],
    N: ['M0 0H19L41 54V0H59V100H41L18 44V100H0Z', 59], Z: ['M0 0H54V20L21 83H54V100H0V80L33 17H0Z', 54], L: ['M0 0H18V83H48V100H0Z', 48], A: ['M20 0H43L63 100H44L40.5 81H22.5L19 100H0ZM31.5 26L25 64H38Z', 63], D: ['M0 0H44L58 14V86L44 100H0ZM18 17H35L40 22V78L35 83H18Z', 58] };
  // the border runs like one on a map: short pieces, never quite straight
  const CUT = [[-20, 60], [34, 57], [52, 63], [96, 58], [118, 49], [150, 53], [171, 46], [214, 51], [236, 60], [270, 55], [291, 61], [330, 52], [352, 56], [388, 45], [420, 50], [441, 43], [478, 49], [503, 41], [545, 46], [590, 38]];
  function logo() {
    let x = 0, d = ''; for (const c of 'GRENZLAND') { d += '<path fill-rule="evenodd" clip-rule="evenodd" transform="translate(' + x + ')" d="' + LET[c][0] + '"/>'; x += LET[c][1] + 9; } x -= 9;
    const line = CUT.map(function (p) { return p[0] + ' ' + p[1]; }).join('L'), lower = 'M' + line + 'L600 140L-20 140Z', upper = 'M' + line + 'L600 -40L-20 -40Z';
    return '<svg class="stLogo" viewBox="-14 -14 ' + (x + 28) + ' 132" role="img" aria-label="Grenzland"><defs>' +
      '<linearGradient id="lgA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbfaf5"/><stop offset=".55" stop-color="#c9ccca"/><stop offset="1" stop-color="#8d9496"/></linearGradient>' +
      '<linearGradient id="lgB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8f8a80"/><stop offset=".5" stop-color="#a9aaa5"/><stop offset="1" stop-color="#5d6467"/></linearGradient>' +
      '<filter id="lgM" x="-3%" y="-10%" width="106%" height="125%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".02 .8" numOctaves="2" seed="4" result="n"/><feColorMatrix in="n" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  .32 .2 0 0 -.17" result="k"/><feComposite in="k" in2="SourceAlpha" operator="in" result="s"/>' +
      '<feTurbulence type="fractalNoise" baseFrequency=".05 .09" numOctaves="5" seed="11" result="m"/><feColorMatrix in="m" values="0 0 0 0 .10  0 0 0 0 .08  0 0 0 0 .06  0 1.5 0 0 -.82" result="r"/><feComposite in="r" in2="SourceAlpha" operator="in" result="rust"/>' +
      '<feGaussianBlur in="SourceAlpha" stdDeviation="1.1" result="b"/><feSpecularLighting in="b" surfaceScale="3" specularConstant=".9" specularExponent="22" lighting-color="#fff4dc" result="sp"><feDistantLight azimuth="235" elevation="42"/></feSpecularLighting><feComposite in="sp" in2="SourceAlpha" operator="in" result="sp2"/>' +
      '<feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="s"/><feMergeNode in="rust"/><feMergeNode in="sp2"/></feMerge></filter>' +
      '<filter id="lgG" x="-10%" y="-200%" width="120%" height="500%"><feGaussianBlur stdDeviation="5"/></filter><clipPath id="lgU"><path d="' + upper + '"/></clipPath><clipPath id="lgL"><path d="' + lower + '"/></clipPath><clipPath id="lgAll">' + d + '</clipPath></defs>' +
      '<g opacity=".75" transform="translate(3 6)" style="filter:blur(4px)">' + d + '</g>' +
      '<g filter="url(#lgM)"><g transform="translate(0 -2.2)"><g clip-path="url(#lgU)" fill="url(#lgA)">' + d + '</g></g><g transform="translate(3.5 2.2)"><g clip-path="url(#lgL)" fill="url(#lgB)">' + d + '</g></g></g>' +
      '<g class="stRiss" fill="none" stroke-linejoin="round"><path d="M' + line + '" stroke="#ff7a1e" stroke-width="7" filter="url(#lgG)" opacity=".8"/><g clip-path="url(#lgAll)"><path d="M' + line + '" stroke="#ff9a3c" stroke-width="4.5"/><path d="M' + line + '" stroke="#ffe9c0" stroke-width="1.7"/></g><path d="M' + line + '" stroke="#ff8a2e" stroke-width=".9" opacity=".75"/></g></svg>';
  }

  // ---------- title screen ----------
  let view = 'menu', scene = null, cv = null, lastFocus = '', busy = false;
  // the sounds of the game; the pointer over a button is a short, quiet tick of its own
  let tickAt = 0;
  const snd = function (n) {
    const A = G.Audio; if (!A) return; if (n !== 'hover') { A.play(n, 0.07); return; }
    const c = A.ctx, now = performance.now(); if (!c || c.state !== 'running' || !A.on.sfx || now - tickAt < 45) return; tickAt = now;
    const o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime; o.type = 'triangle'; o.frequency.setValueAtTime(1150, t); o.frequency.exponentialRampToValueAtTime(420, t + 0.035); f.type = 'bandpass'; f.frequency.value = 1300; g.gain.setValueAtTime(0.055 * A.vol.all * A.vol.sfx, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05); o.connect(f); f.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 0.06);
  };
  const inGame = function () { return !!(G.ui && G.ui.game) || !$('hud').hidden; };
  function sceneOn() {
    if (scene || !Z.Szene || (Q && Q.get('titelbild') === '0')) return;
    cv = document.createElement('canvas'); cv.id = 'stScene'; cv.setAttribute('aria-hidden', 'true'); $('app').insertBefore(cv, $('modal')); scene = Z.Szene(cv); if (Q && Q.get('titelbild') === 'voll') scene.force = true; scene.start();
  }
  function sceneOff() { if (!scene) return; scene.stop(); cv.remove(); scene = cv = null; }
  Z.titel = { get scene() { return scene; }, get view() { return view; }, logo: logo };

  const el = function (tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; };
  const navBtn = function (id, title, sub) { const b = el('button', 'stItem', '<b>' + title + '</b>' + (sub ? '<small>' + sub + '</small>' : '')); b.type = 'button'; b.id = id; return b; };
  const plain = function (t) { return t.replace(/ · Langes Spiel – Pixel/, ''); };   // (there is only this mode here)
  function buildStart(card) {
    const goes = card.querySelector('.goes'), join = !!$('fJoin'), sub = function (id) { const s = $(id) && $(id).querySelector('small'); return s ? s.innerHTML : ''; };
    const box = el('div', 'stStart'), head = el('header', 'stHead', logo()), nav = el('nav', 'stNav'), plan = el('section', 'stPlan'), text = card.querySelector('h1 + p'), credit = card.querySelector('.credit');
    card.querySelector('h1').classList.add('stHide'); if (text) { text.className = 'stText'; head.appendChild(text); }
    nav.setAttribute('aria-label', 'Hauptmenü'); if ($('fNews') && !join) { const b = el('button', '', 'Was ist neu'); b.type = 'button'; b.id = 'stNews'; b.addEventListener('click', function () { lastFocus = 'stNews'; $('fNews').click(); }); box.appendChild(b); }
    if (join) view = 'plan';
    else {
      nav.appendChild(navBtn('stNeu', 'Neues Spiel', plain(sub('fStart'))));
      if ($('fCamp')) nav.appendChild(navBtn('stCamp', 'Levels', sub('fCamp'))); nav.appendChild(navBtn('stHost', 'Mit Freunden', 'Raum öffnen und Link teilen'));
    }
    nav.appendChild(navBtn('stHelp', 'So wird gespielt')); nav.appendChild(navBtn('stSet', 'Einstellungen')); if (app && app.ende) nav.appendChild(navBtn('stEnde', 'Spiel verlassen'));
    // the form: map on the left, the commander and the rules on the right, the way to go at the bottom
    const fields = Array.from(card.querySelectorAll(':scope > .field')), by = function (id) { return fields.find(function (f) { return f.querySelector('#' + id); }); }, left = el('div', 'stCol stMap'), mid = el('div', 'stCol'), foot = el('footer', 'stFoot');
    const map = by('fMap') || $('fMap'), mode = by('fMode'); if (mode) mode.classList.add('stHide');          // (one version only: the other modes are pages of the browser game)
    if (map) left.appendChild(map);
    const me = el('div', 'stBox', '<h3>Kommandant</h3>'), rules = el('div', 'stBox', '<h3>Regeln</h3>');
    for (const f of fields) { if (f === map) continue; (f.querySelector('#fName,#fFlag,#fColor') ? me : rules).appendChild(f); }
    mid.appendChild(me); if (rules.children.length > 1) mid.appendChild(rules);
    const body = el('div', 'stBody'); if (map) body.appendChild(left); body.appendChild(mid);
    const ph = el('div', 'stPlanHead', '<h2>' + (join ? 'Einladung' : 'Neues Spiel') + '</h2>'); if (!join) { const x = el('button', 'stBack', 'Zurück <kbd>Esc</kbd>'); x.type = 'button'; x.addEventListener('click', function () { show('menu'); }); ph.appendChild(x); }
    plan.appendChild(ph); plan.appendChild(body); const old = el('div', 'stHide'); for (const id of ['fCamp', 'fNews']) if ($(id)) old.appendChild($(id)); foot.appendChild(goes); plan.appendChild(foot);
    for (const id of ['fHelp', 'fSet']) if ($(id)) old.appendChild($(id));
    box.appendChild(head); box.appendChild(nav); box.appendChild(plan); const base = el('div', 'stBase'); if (credit) base.appendChild(credit); const ver = el('span', '', version()); ver.id = 'stVersion'; base.appendChild(ver); box.appendChild(base); box.appendChild(old); card.appendChild(box);
    const go = { stCamp: 'fCamp', stHost: 'fHost', stNews: 'fNews', stHelp: 'fHelp', stSet: 'fSet' };
    nav.addEventListener('click', function (e) { const b = e.target.closest('.stItem'); if (!b) return; if (b.id === 'stNeu') { show(view === 'plan' ? 'menu' : 'plan'); return; } if (b.id === 'stEnde') { leave(b); return; } if (go[b.id] && $(go[b.id])) { lastFocus = b.id; $(go[b.id]).click(); } });
    // the line under «Neues Spiel» follows the form
    const st = $('fStart') && $('fStart').querySelector('small'); if (st && $('stNeu')) new MutationObserver(function () { const s = $('stNeu') && $('stNeu').querySelector('small'), t = plain(st.textContent); if (st.textContent !== t) st.textContent = t; if (s) s.textContent = t; }).observe(st, { childList: true, characterData: true, subtree: true });
    if (st) st.textContent = plain(st.textContent);
    show(view, true);
    const f = $(lastFocus); if (f && view === 'menu' && root.classList.contains('stTasten')) f.focus({ preventScroll: true });
  }
  function show(v, quiet) {
    view = v; const box = document.querySelector('.stStart'); if (!box) return; box.dataset.view = v; const p = box.querySelector('.stPlan'); p.inert = v !== 'plan'; if ($('stNeu')) $('stNeu').setAttribute('aria-expanded', v === 'plan' ? 'true' : 'false'); if (scene) scene.view(1);
    if (!quiet) { snd(v === 'plan' ? 'open' : 'close'); if (v === 'plan') { const c = box.querySelector('.mapc[aria-pressed=true]'), s = $('fStart'); if (c) c.scrollIntoView({ block: 'nearest' }); if (s) s.focus({ preventScroll: true }); } else if ($('stNeu')) $('stNeu').focus({ preventScroll: true }); }
  }
  // leaving asks once more, on the button itself
  function leave(b) { const t = b.querySelector('b') || b; if (b.dataset.sure) { app.ende(); return; } b.dataset.sure = '1'; const old = t.textContent; t.textContent = 'Wirklich verlassen?'; b.classList.add('sure'); setTimeout(function () { delete b.dataset.sure; t.textContent = old; b.classList.remove('sure'); }, 3000); }

  // ---------- settings: the block «Steam-Grafik» ----------
  function buildSettings(card) {
    const h4 = Array.from(card.querySelectorAll(':scope > h4')).find(function (e) { return e.textContent === 'Grafik'; }) || card.querySelector('h4'), box = el('section', 'stGrafik'), cur = function () { return GUETE.find(function (q) { return q[0] === set.guete; }); };
    const slider = function (id, label, v, max) { return '<label class="setv" for="' + id + '"><span>' + label + '</span><input id="' + id + '" type="range" min="0" max="' + max + '" step="5" value="' + Math.round(v * 100) + '"><b>' + Math.round(v * 100) + ' %</b></label>'; };
    box.innerHTML = '<h4>Steam-Grafik</h4><div class="lab">Qualität</div><div class="seg" id="stGuete">' + GUETE.map(function (q) { return '<button type="button" data-q="' + q[0] + '" aria-pressed="' + (q[0] === set.guete) + '">' + q[1] + '</button>'; }).join('') + '</div><p class="notes" id="stGueteText">' + cur()[2] + '</p>' +
      slider('stFx', 'Effekte', set.fx, 150) + slider('stWack', 'Wackeln', set.wackeln, 100) + '<p class="notes">Effekte: Rauch, Funken und Lichter von Einschlägen. Wackeln: wie stark das Bild bei Explosionen zittert, 0 % schaltet es aus.</p>' +
      (app && app.vollbild ? '<label class="check" for="stVoll"><input id="stVoll" type="checkbox"' + (full ? ' checked' : '') + '>Vollbild (F11)</label>' : '');
    card.insertBefore(box, h4 || null); const old = h4 && h4.textContent === 'Grafik' ? h4 : null; if (old) old.remove();
    $('stGuete').addEventListener('click', function (e) { const b = e.target.closest('button'); if (!b) return; change('guete', b.dataset.q); for (const c of this.children) c.setAttribute('aria-pressed', c === b ? 'true' : 'false'); $('stGueteText').textContent = cur()[2]; if (scene && !inGame()) { sceneOff(); sceneOn(); } });
    [['stFx', 'fx'], ['stWack', 'wackeln']].forEach(function (q) { $(q[0]).addEventListener('input', function () { this.nextSibling.textContent = this.value + ' %'; change(q[1], this.value / 100); }); });
    if ($('stVoll')) $('stVoll').addEventListener('change', function () { app.vollbild(this.checked); });
  }

  // ---------- end of a game ----------
  function buildEnd(card) {
    const h = card.querySelector('h2'), t = h ? h.textContent : '', kind = /^Sieg/.test(t) ? 'sieg' : /^Niederlage/.test(t) ? 'niederlage' : 'andere'; $('modal').dataset.ende = kind; if (kind === 'sieg') Z.ereignis2(); if (h && kind === 'sieg') h.textContent = 'Sieg';
    card.insertBefore(el('div', 'stOrden', kind === 'sieg' ? '<svg viewBox="0 0 120 120" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="3">' + [0, 1].map(function (m) { let s = ''; for (let i = 0; i < 8; i++) { const a = 0.35 + i * 0.32, x = 60 + (m ? 1 : -1) * Math.sin(a) * 46, y = 60 + Math.cos(a) * 46; s += '<path fill="currentColor" stroke="none" d="M0 -9Q7 0 0 9Q-7 0 0 -9Z" transform="translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(' + ((m ? -1 : 1) * (a * 57.3 + 50)).toFixed(0) + ')"/>'; } return s; }).join('') + '</g><path fill="currentColor" d="M60 28L69 50L93 52L75 67L81 90L60 77L39 90L45 67L27 52L51 50Z"/></svg>'
      : '<svg viewBox="0 0 120 120" aria-hidden="true"><path fill="currentColor" d="M34 18H40V104H34ZM42 22L92 28L80 42L88 50L74 56L82 68L42 62Z"/></svg>'), card.firstChild);
  }
  Z.ereignis2 = function () { const g = G.ui.game, o = g && g.opts || {}; if (g && !g.lv && !o.infiniteGold && !o.infiniteTroops && !o.instantBuild && !o.allTech) Z.ereignis('erster_sieg'); };

  // ---------- loading screen ----------
  const TIPPS = ['Mit der rechten Maustaste ziehst du einen Keil: Er bricht an einer Stelle durch, die ganze Front rückt langsamer vor.', 'Wer zu weit vorstösst, verliert die Versorgung. Lass Städte und Häfen nachkommen.', 'Truppen wachsen am schnellsten, wenn dein Heer etwa zu 42 % gefüllt ist.', 'Ein Verteidigungsposten hält eine Grenze mit wenigen Truppen. Setze ihn, bevor der Gegner kommt.',
    'Schliesse einen Gegner ein: Was im Kessel liegt, fällt nach kurzer Zeit.', 'Radar sieht Bomber früh. Ohne Radar trifft deine Flugabwehr oft zu spät.', 'Häfen bringen mit jedem Handelsschiff Gold. Eine Blockade nimmt es dem Gegner weg.', 'Die Taste M öffnet die Planansicht: erst planen, dann mit «Los» alles zugleich starten.', 'Krieg kostet Gold pro Sekunde. Die Zahl steht gross unten links.', 'Fabriken liefern über Schienen. Reisst eine Strecke, stockt die Ware.', 'Verbündete sehen, was du planst. Greift gemeinsam an.'];
  let load = null, tipN = Math.floor(performance.now()) % TIPPS.length;
  function buildLoad(lade) {
    if (load) return; const g = $('stNeu') && $('stNeu').querySelector('small') || $('fStart') && $('fStart').querySelector('small'), name = document.querySelector('.mapc[aria-pressed=true] b'); void g;
    const e = el('div', '', '<div class="stLmitte"><small>Einsatzgebiet</small><b>' + (name ? name.innerHTML : 'Grenzland') + '</b></div><div class="stLfuss"><p class="stTipp"><span>Tipp</span><i></i></p><div class="stBalken"><u></u></div><div class="stLzeile"><span id="stLschritt">Karte wird geladen</span><b id="stLzahl">0 %</b></div></div>');
    e.id = 'stLade'; e.setAttribute('role', 'status'); $('app').appendChild(e); load = { el: e, lade: lade, t0: performance.now(), done: 0, timer: 0, was: 0 }; root.classList.add('stLadend'); if (scene) scene.hold();
    const tip = function () { const i = e.querySelector('.stTipp i'); i.style.opacity = 0; setTimeout(function () { i.textContent = TIPPS[tipN++ % TIPPS.length]; i.style.opacity = 1; }, 180); }; tip(); load.timer = setInterval(tip, 7000);
    preload(); new MutationObserver(loadShow).observe(lade, { attributes: true, subtree: true, childList: true, characterData: true }); loadShow();
  }
  function loadShow() {
    if (!load) return; const bar = load.lade.querySelector('[data-pct]'), s = load.lade.querySelector('small'), off = load.lade.hidden, pct = off ? 100 : bar ? +bar.dataset.pct : 0;
    load.was = Math.max(load.was, off ? 100 : Math.min(97, pct)); $('stLzahl').textContent = load.was + ' %'; load.el.querySelector('u').style.transform = 'scaleX(' + load.was / 100 + ')'; if (s && s.textContent) $('stLschritt').textContent = s.textContent;
    if (off && !load.done) { load.done = performance.now(); wait(); }
  }
  // the game is there; its first pictures of the pack are waited for, at most a moment
  function wait() { if (!load) return; if (inGame() && Z.stats.open > 0 && performance.now() - load.done < 2500) { $('stLschritt').textContent = 'Bilder werden geladen …'; setTimeout(wait, 80); return; } loadEnd(); }
  function loadEnd() { const l = load; if (!l) return; load = null; clearInterval(l.timer); l.el.classList.add('weg'); root.classList.remove('stLadend'); setTimeout(function () { l.el.remove(); check(); }, 520); }
  // the pictures every game needs first: the small stages, a few at a time
  let pre = null;
  function preload() {
    if (!pre) { const B = Z.paket.bilder; pre = Object.keys(B).filter(function (n) { const m = /^(city|factory|port|defense|sam0|silo|site|airfield)\/(\d+)\/0/.exec(n); return m && +m[2] <= (m[1] === 'city' ? 4 : 2); }).sort(function (a, b) { return +a.split('/')[1] - +b.split('/')[1]; }).slice(0, set.guete === 'low' ? 20 : 48); }
    let n = 0; while (pre.length && n < 6) { const b = Z.paket.bilder[pre.shift()]; Z.image(b.f + '.webp'); if (b.own) Z.image(b.f + '.own.webp'); n++; } if (pre.length) setTimeout(preload, 250);
  }

  // ---------- watch what src/07_ui.js shows ----------
  function check() {
    if (busy || !G.ui) return; busy = true;
    try {
      const modal = $('modal'), card = $('modalCard'), kind = modal.hidden ? '' : G.ui.modalKind, game = inGame(), lade = $('lade');
      if (lade && !lade.hidden) buildLoad(lade);
      root.classList.toggle('stTitel', !game); root.classList.toggle('stSpiel', game); modal.dataset.kind = kind; if (kind !== 'end') delete modal.dataset.ende;
      if (!modal.hidden && !card.dataset.st) {
        card.dataset.st = '1';
        if ($('fColor') && !card.querySelector('.stStart')) buildStart(card); else if (kind === 'settings') buildSettings(card); else if (kind === 'end') buildEnd(card);
        else if (kind === 'menu' && app && app.ende) { const b = el('button', 'btn ghost', 'Programm beenden'); b.type = 'button'; b.addEventListener('click', function (e) { e.stopPropagation(); leave(b); }); card.appendChild(b); }
      }
      if (!game && !load) sceneOn(); else if (game && !load) sceneOff();
    } finally { busy = false; }
  }
  // a new card: its frame has to be made again
  new MutationObserver(function (L) { for (const m of L) if (m.target.id === 'modalCard' && m.type === 'childList' && !busy && !$('modalCard').querySelector('.stStart,.stGrafik,.stOrden')) { delete $('modalCard').dataset.st; break; } check(); }).observe($('modalCard'), { childList: true });
  new MutationObserver(check).observe($('modal'), { attributes: true, attributeFilter: ['hidden'] }); new MutationObserver(check).observe($('hud'), { attributes: true, attributeFilter: ['hidden'] });
  const ladeWatch = new MutationObserver(function () { const l = $('lade'); if (l && !l.dataset.st) { l.dataset.st = '1'; new MutationObserver(check).observe(l, { attributes: true, attributeFilter: ['hidden'] }); check(); } }); ladeWatch.observe($('app'), { childList: true });

  // ---------- keys, focus and sound of the menus ----------
  window.addEventListener('keydown', function (e) {
    root.classList.add('stTasten'); if (inGame() || $('modal').hidden || load) return; const box = document.querySelector('.stStart'), a = document.activeElement, typing = a && a.tagName === 'INPUT' && a.type === 'text';
    if (!box) return;
    if (e.key === 'Escape' && view === 'plan' && !$('fJoin')) { e.preventDefault(); e.stopPropagation(); if (typing) a.blur(); show('menu'); return; }
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !typing && (view === 'menu' || (a && a.closest && a.closest('.stNav')))) { const L = Array.from(box.querySelectorAll('.stNav .stItem')), i = L.indexOf(a), n = i < 0 ? 0 : (i + (e.key === 'ArrowDown' ? 1 : L.length - 1)) % L.length; e.preventDefault(); e.stopPropagation(); L[n].focus(); return; }
    if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && a && a.classList.contains('mapc')) { const L = Array.from(box.querySelectorAll('.mapc')), n = L[(L.indexOf(a) + (e.key === 'ArrowRight' ? 1 : L.length - 1)) % L.length]; e.preventDefault(); n.focus(); n.scrollIntoView({ block: 'nearest' }); }
  }, true);
  window.addEventListener('pointerdown', function () { root.classList.remove('stTasten'); }, true);
  let over = null; const HOT = '.stItem,.go,.btn,.mapc,.seg button,.lvSt,.nwItem,.stBack,.gtab,.hk,.tb';
  document.addEventListener('pointerover', function (e) { const b = e.target.closest && e.target.closest(HOT); if (b === over) return; over = b; if (b && !b.disabled && !inGame()) snd('hover'); }, true);
  document.addEventListener('focusin', function (e) { if (!inGame() && root.classList.contains('stTasten') && e.target.matches && e.target.matches(HOT)) snd('hover'); });
  if (app && G.Audio) window.addEventListener('load', function () { try { G.Audio.resume(); G.Audio.apply(); } catch (e) { /* with the first click */ } });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', check); else setTimeout(check, 0);
})();
