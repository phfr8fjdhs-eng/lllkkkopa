// with the interface and a finger, as a player on a phone sees it
const f = (s) => ({ toString: () => '()=>{' + s + '}' }), J = (s) => Object.assign(() => 0, { toString: () => s });
const geo = (L) => J('(t)=>__v.camAt(' + JSON.stringify(L) + '.map(k=>{const p=__v.ll(k[1],k[2]);return {t:k[0],x:p[0],y:p[1],z:k[3],ease:k[4]}}),t)');
const rich = `const h = ST.me({ tech: ['Lstadt1', 'Lindu1', 'Lhandel1', 'Langriff1', 'Lflak1', 'Lbomber1', 'Lcruise1', 'Latom1', 'Ljaeger2', 'Lwehr1'] }); ST.noWar(h);`;
module.exports = {
  // start screen, the finger starts the game
  s13_start: { dur: 4.5, ui: 'all', do: [{ t: 0.8, run: f(`let e = document.getElementById('fStart'); while (e && !(e.scrollHeight > e.clientHeight + 40 && getComputedStyle(e).overflowY !== 'visible')) e = e.parentElement; if (!e) { console.error('no scroll'); return; } const a = e.scrollTop, b = e.scrollHeight - e.clientHeight; let k = 0; const i = setInterval(() => { k = Math.min(1, k + 0.016); e.scrollTop = a + (b - a) * k * k * (3 - 2 * k); if (k >= 1) clearInterval(i); }, 16);`) }, { t: 3.4, tap: '#fStart', lead: 0.9 }] },
  // choose the place to start: a tap on Switzerland
  s13_spawn: { earth: { seed: 7 }, dur: 6, ui: 'all', focus: [0.5, 0.42], cfg: { name: 'Schweiz', flag: 'CH' }, cam: geo([[0, 10, 48, 1.4], [2, 8.6, 47, 7], [6, 8.6, 47, 9, 'lin']]), do: [{ t: 2.6, tap: { x: 2761, y: 657 }, lead: 0.8, hide: true }] },
  // the research tree, full screen
  s10_tree: { run: 'runs/p1.json', ff: 1300, dur: 7, ui: 'all', setup: f(rich + `const g = ST.g(), c = h.units.find((u) => u.type === G.UT.CITY && u.built); c.level = 30; const w = g.exec(h.id, { k: 'uni', t: c.tile }); if (w) console.error('uni ' + w); for (let i = 0; i < 700; i++) g.tick(); G.ui.showTech();`), do: [{ t: 1.4, tap: [100, 22] }, { t: 2.8, tap: [165, 22] }, { t: 4.2, tap: [231, 22] }, { t: 5.4, tap: [98, 170], hide: true }] },
};
