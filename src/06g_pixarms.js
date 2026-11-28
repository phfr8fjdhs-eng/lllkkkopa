// Pixel style of «Langes Spiel» (doku/stil.md), part 4 (28.11.2026): the weapons in flight. They
// are drawn with the planes' machine (G.PixFx.plane: parts as outlines in the weapon's own frame,
// each of the 8 directions drawn anew, never turned, light from the upper left, a shadow), so a
// missile looks like the planes beside it. Nose or band in the player colour. Only the page.
(function () {
  'use strict';
  const G = globalThis.G, X = G.Pixel, F = G.PixFx, C = X.C, PC1 = X.PC1, PC2 = X.PC2;
  const MET = [C('#cbd0d3'), C('#a4acb1')], MET2 = [C('#a4acb1'), C('#898d95')], DARK = [C('#3d4552'), C('#2c303d')];
  const OLIVE = [C('#787146'), C('#4f4f34')], RUST = [C('#cc8738'), C('#c26946')];
  const PCB = [PC1, PC2];
  const body = (len, w, col, spine) => ({ c: col, poly: [[len, 0], [len - 3, -w], [-len, -w], [-len, w], [len - 3, w]], spine: spine });
  // the weapons, in tiles of the picture; x forward, y across
  const ARMS = {
    // cruise missile: slim, small wings at the middle, a tail cross
    cruise: { parts: [
      { c: DARK, poly: [[1, -1], [-1, -5], [-2.5, -5], [-1.5, -1]] }, { c: DARK, poly: [[1, 1], [-1, 5], [-2.5, 5], [-1.5, 1]] },
      { c: DARK, poly: [[-6, -1], [-8, -3], [-9, -3], [-8.5, -1]] }, { c: DARK, poly: [[-6, 1], [-8, 3], [-9, 3], [-8.5, 1]] },
      body(9, 1.3, MET, C('#b1bdd0')), { c: PCB, poly: [[9, 0], [7, -1.3], [6, -1.3], [6, 1.3], [7, 1.3]] }] },
    // short-range missile: a thick rocket, red nose, four fins at the tail
    srbm: { parts: [
      { c: DARK, poly: [[-5, -1.8], [-8, -4], [-9.5, -4], [-9, -1.8]] }, { c: DARK, poly: [[-5, 1.8], [-8, 4], [-9.5, 4], [-9, 1.8]] },
      body(9, 1.8, MET, C('#cbd0d3')), { c: PCB, poly: [[9, 0], [6, -1.8], [4, -1.8], [4, 1.8], [6, 1.8]] }] },
    // cluster bomb: an olive canister with a yellow ring of bomblet hatches
    cluster: { parts: [
      { c: DARK, poly: [[-6, -1.5], [-8, -3.5], [-9, -3.5], [-8, -1.5]] }, { c: DARK, poly: [[-6, 1.5], [-8, 3.5], [-9, 3.5], [-8, 1.5]] },
      { c: OLIVE, poly: [[8, 0], [6, -2.6], [-7, -2.6], [-7, 2.6], [6, 2.6]] },
      { c: [C('#a49e50'), C('#9d9e5e')], poly: [[2, -2.6], [0.5, -2.6], [0.5, 2.6], [2, 2.6]] },
      { c: [C('#a49e50'), C('#9d9e5e')], poly: [[-3, -2.6], [-4.5, -2.6], [-4.5, 2.6], [-3, 2.6]] }] },
    // bunker buster: a long dark dart with a hard steel point
    bunker: { parts: [
      { c: DARK, poly: [[-7, -1], [-9, -3], [-10, -3], [-9.5, -1]] }, { c: DARK, poly: [[-7, 1], [-9, 3], [-10, 3], [-9.5, 1]] },
      body(10, 1.2, DARK, C('#5b626e')), { c: MET, poly: [[10, 0], [7, -1.2], [6, -1.2], [6, 1.2], [7, 1.2]] },
      { c: PCB, poly: [[-2, -1.2], [-3, -1.2], [-3, 1.2], [-2, 1.2]] }] },
    // thermobaric bomb: round, rust orange, short fins
    thermo: { parts: [
      { c: DARK, poly: [[-4, -1.5], [-7, -3.5], [-8, -3.5], [-7, -1.5]] }, { c: DARK, poly: [[-4, 1.5], [-7, 3.5], [-8, 3.5], [-7, 1.5]] },
      { c: RUST, poly: [[6, 0], [5, -2.5], [2, -3.5], [-3, -3.5], [-6, -2], [-6, 2], [-3, 3.5], [2, 3.5], [5, 2.5]], spine: C('#c38a4e') },
      { c: PCB, poly: [[1, -3.5], [0, -3.5], [0, 3.5], [1, 3.5]] }] },
    // atom bomb: fat, dark olive, a ring of fins, the player colour on the nose
    atom: { parts: [
      { c: DARK, poly: [[-5, -2], [-9, -5], [-10.5, -5], [-9.5, -2]] }, { c: DARK, poly: [[-5, 2], [-9, 5], [-10.5, 5], [-9.5, 2]] },
      { c: OLIVE, poly: [[9, 0], [7, -3], [3, -4], [-6, -3.5], [-9, -2], [-9, 2], [-6, 3.5], [3, 4], [7, 3]], spine: C('#8f7b73') },
      { c: PCB, poly: [[9, 0], [7, -3], [6, -3.4], [6, 3.4], [7, 3]] }] },
    // hydrogen bomb: longer still, two bands
    hydro: { parts: [
      { c: DARK, poly: [[-7, -2.5], [-11, -6], [-12.5, -6], [-11.5, -2.5]] }, { c: DARK, poly: [[-7, 2.5], [-11, 6], [-12.5, 6], [-11.5, 2.5]] },
      { c: MET2, poly: [[12, 0], [9, -3.5], [4, -4.5], [-8, -4], [-11, -2.5], [-11, 2.5], [-8, 4], [4, 4.5], [9, 3.5]], spine: C('#a4acb1') },
      { c: PCB, poly: [[12, 0], [9, -3.5], [8, -3.8], [8, 3.8], [9, 3.5]] },
      { c: PCB, poly: [[-1, -4.3], [-2.5, -4.2], [-2.5, 4.2], [-1, 4.3]] }] },
    // MIRV carrier: a big rocket with a blunt bus on top
    mirv: { parts: [
      { c: DARK, poly: [[-8, -2.5], [-12, -6], [-13.5, -6], [-12.5, -2.5]] }, { c: DARK, poly: [[-8, 2.5], [-12, 6], [-13.5, 6], [-12.5, 2.5]] },
      body(12, 2.6, MET, C('#cbd0d3')),
      { c: PCB, poly: [[12, 0], [9, -2.6], [6, -2.6], [6, 2.6], [9, 2.6]] },
      { c: DARK, poly: [[-3, -2.6], [-4.5, -2.6], [-4.5, 2.6], [-3, 2.6]] }] },
    // a warhead of the MIRV: a small cone
    warhead: { parts: [{ c: DARK, poly: [[5, 0], [-3, -2.2], [-4, -2.2], [-4, 2.2], [-3, 2.2]], spine: C('#5b626e') }, { c: PCB, poly: [[5, 0], [3, -0.8], [3, 0.8]] }] },
    // interceptor of the air defence: thin, white, the player colour on the nose
    samm: { parts: [
      { c: DARK, poly: [[-4, -0.8], [-6, -2.5], [-7, -2.5], [-6.5, -0.8]] }, { c: DARK, poly: [[-4, 0.8], [-6, 2.5], [-7, 2.5], [-6.5, 0.8]] },
      body(7, 0.9, MET, C('#cbd0d3')), { c: PCB, poly: [[7, 0], [5, -0.9], [4, -0.9], [4, 0.9], [5, 0.9]] }] }
  };
  for (const k in ARMS) F.PLANES['arm_' + k] = { parts: ARMS[k].parts, fin: null, badge: null };
  const UT = G.UT, NAME = {};
  if (UT) {   // the pixel test page has no game, only the pictures
  NAME[UT.CRUISE] = 'cruise'; NAME[UT.SRBM] = 'srbm'; NAME[UT.CLUSTER] = 'cluster'; NAME[UT.BUNKER] = 'bunker'; NAME[UT.THERMO] = 'thermo';
  NAME[UT.ATOM] = 'atom'; NAME[UT.HYDRO] = 'hydro'; NAME[UT.MIRV] = 'mirv'; NAME[UT.WARHEAD] = 'warhead'; NAME[UT.SAMM] = 'samm';
  }
  // the picture of a weapon flying in direction dir (0–7, east, south-east, … clockwise): { pix, shadow }
  G.PixArms = {
    ARMS: ARMS,
    has: function (type) { return NAME[type] !== undefined; },
    make: function (type, dir) { return F.plane('arm_' + NAME[type], dir); },
    arm: function (type, dir) { const D = G.PixDraw; return D.pix('arm' + type + '/' + dir, function () { return F.plane('arm_' + NAME[type], dir); }); }
  };
})();
