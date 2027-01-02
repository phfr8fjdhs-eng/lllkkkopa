// Pixel version: flags (27.12.2026, Lenno: «I want flags back, and when you choose your name you should be able to make a
// flag»). Drawn here from short recipes, not with emoji: those look different on every device, and Windows has none.
// A flag is a word of at most 7 letters, so it travels with the name in a game over the network:
//   'CH'       a country's (its two letters)
//   '~cwrbsy'  one's own: pattern, three colours, sign, the sign's colour (all checked in G.flagOk, 00_util.js)
// The recipes are simplified for a height of 8 to 24 pixels. Field 30 × 20. One letter per colour (COL), the steps:
//   H, V stripes (a digit after the colour: how broad) · R box x y w h · C disc x y r · E ellipse · S star x y r [points]
//   M crescent x y r · P polygon · T triangle at the hoist, as far as w · N cross of the north, second colour inside
//   + cross · X saltire · D, B band up, down · K small cross x y r · Q disc of two halves · U the Union Jack x y w h
(function (G) {
  'use strict';
  const F = G.Flaggen = {};
  const COL = { r: '#d3202f', g: '#1f8f45', b: '#2456a8', w: '#ffffff', k: '#17191d', y: '#f8cb2e', o: '#ef7f24', n: '#16294f', l: '#62b5e8', m: '#8a1a3a', t: '#17a0a3', e: '#0c5f3a', p: '#7b42a3', a: '#a3adb7', i: '#ea77aa', u: '#7b4d2a' };
  F.COL = COL;
  const EAGLE = '15 4 18 6 22 5 20 9 22 12 18 12 15 17 12 12 8 12 10 9 8 5 12 6';
  const MADE = {
    AE: 'H gwk;R r 0 0 8 20', AF: 'V kre;C w 15 10 3', AL: 'H r;P k ' + EAGLE, AM: 'H rbo', AO: 'H rk;S y 15 10 4', AQ: 'H l;P w 9 7 14 4 21 5 23 10 19 15 13 16 8 12', AR: 'H lwl;C y 15 10 2.2', AT: 'H rwr',
    AU: 'H b;U 0 0 15 10;S w 7 15 2.6 7;S w 22 4 1.5 7;S w 22 16 1.5 7;S w 18 9 1.5 7;S w 26 8 1.5 7', AZ: 'H lrg;M w 13.6 10 3;S w 18 10 1.7 8', BA: 'H b;P y 9 0 25 0 25 20;S w 8 3 1.3;S w 12 8 1.3;S w 16 13 1.3;S w 20 18 1.3',
    BD: 'H e;C r 13.5 10 6', BE: 'V kyr', BF: 'H rg;S y 15 10 3.6', BG: 'H wgr', BI: 'H g;P r 0 0 30 0 15 10;P r 0 20 30 20 15 10;X w 3;C w 15 10 5;S r 15 10 3 6', BJ: 'H yr;R g 0 0 12 20', BN: 'H y;P w 0 0 0 6 30 18 30 12;P k 0 6 0 10 30 20 30 18;C r 15 10 3.4',
    BO: 'H ryg', BR: 'H g;P y 15 2 27 10 15 18 3 10;C b 15 10 4.4;R w 11 9.3 8 1.3', BS: 'H tyt;T k 11', BT: 'H o;P y 0 0 30 0 0 20;P w 7 15 10 10 15 11 19 5 24 5 19 10 14 14 10 16', BW: 'H l8w1k3w1l8', BY: 'H r2g1;R w 0 0 3.6 20;R r 1.1 0 1.4 20', BZ: 'H r1b8r1;C w 15 10 5.4;C g 15 10 3',
    CA: 'V r1w2r1;P r 15 3.4 16.5 6.4 18.5 5.6 18 9 21 8 20.4 10.5 17 13.4 15.5 13.2 15.4 16.6 14.6 16.6 14.5 13.2 13 13.4 9.6 10.5 9 8 12 9 11.5 5.6 13.5 6.4', CD: 'H l;D y 7;D r 4.6;S y 5 5 3.6', CF: 'H bwgy;R r 13 0 4 20;S y 5 2.5 2.2', CG: 'H g;P r 30 0 30 20 0 20;D y 7',
    CH: 'H r;R w 13 4 4 12;R w 9 8 12 4', CI: 'V owg', CL: 'H wr;R b 0 0 10 10;S w 5 5 3', CM: 'V gry;S y 15 10 3.2', CN: 'H r;S y 6 6 3.6;S y 12 2.6 1.2;S y 14.4 5 1.2;S y 14.4 8.4 1.2;S y 12 11 1.2', CO: 'H y2b1r1', CR: 'H b1w1r2w1b1', CU: 'H bwbwb;T r 14;S w 5 10 2.8',
    CV: 'H b5w1r1w1b2;S y 8 12 1.2;S y 14 12 1.2;S y 11 9 1.2;S y 11 16 1.2', CY: 'H w;P o 7 9 13 6.6 17 7 24 3.6 19 9 17 11.4 11 12;P e 10 14 15 16 20 14 15 17.6', CZ: 'H wr;T b 15', DE: 'H kry', DJ: 'H lg;T w 14;S r 5 10 2.4', DK: 'H r;N w', DO: 'H b;R r 15 0 15 10;R r 0 10 15 10;+ w 3.6',
    DZ: 'V gw;M r 14.6 10 4.8;S r 17.6 10 2.4', EC: 'H y2b1r1;C u 15 10 3.4;C l 15 10 2.1', EE: 'H bkw', EG: 'H rwk;P y 12.6 7.6 15 7 17.4 7.6 16.4 12.8 13.6 12.8', ER: 'H gl;P r 0 0 30 10 0 20;S y 8 10 3.4 6', ES: 'H r1y2r1;R m 7 7.6 3.4 4.8', ET: 'H gyr;C b 15 10 4.6;S y 15 10 3.8',
    FI: 'H w;N b', FJ: 'H l;U 0 0 15 10;P w 18.6 6 26 6 26 12 22.3 16 18.6 12;R r 18.6 6 7.4 2.2', FK: 'H n;U 0 0 15 10;C w 22 11 4.2;C l 22 11 2.6', FR: 'V bwr', GA: 'H gyb', GB: 'U 0 0 30 20', GE: 'H w;+ r 3.6;K r 6.6 4 1.9;K r 23.4 4 1.9;K r 6.6 16 1.9;K r 23.4 16 1.9',
    GH: 'H ryg;S k 15 10 3.6', GL: 'H wr;Q r w 11 10 6', GM: 'H r5w1b3w1g5', GN: 'V ryg', GQ: 'H gwr;T l 8;S e 15 10 1.9', GR: 'H bwbwbwbwb;R b 0 0 11.1 11.1;R w 4.4 0 2.3 11.1;R w 0 4.4 11.1 2.3', GT: 'V lwl;C e 15 10 2.8', GW: 'H yg;R r 0 0 10 20;S k 5 10 3.2',
    GY: 'H g;P w 0 0 30 10 0 20;P y 0 1.4 27 10 0 18.6;P k 0 0 15 10 0 20;P r 0 1.8 12.4 10 0 18.2', HK: 'H r;S w 15 10 6.4', HN: 'H lwl;S b 15 10 1.2;S b 11 8.4 1.2;S b 19 8.4 1.2;S b 11 11.8 1.2;S b 19 11.8 1.2', HR: 'H rwb;R r 11.6 5 6.8 8.6;R w 13.9 5 2.2 2.9;R w 11.6 7.9 2.3 2.9;R w 16.1 7.9 2.3 2.9;R w 13.9 10.8 2.2 2.8',
    HT: 'H br;R w 11 6.5 8 7;C g 15 10 2.2', HU: 'H rwg', ID: 'H rw', IE: 'V gwo', IL: 'H w;R b 0 2.2 30 2.8;R b 0 15 30 2.8;S b 15 10 4 6;S w 15 10 2 6', IN: 'H owg;C b 15 10 2.8;C w 15 10 1.8;C b 15 10 0.8', IQ: 'H rwk;R e 9 9 3 2.2;R e 13.5 9 3 2.2;R e 18 9 3 2.2', IR: 'H gwr;C r 15 10 2.4;C w 15 8.8 1.1',
    IS: 'H b;N w r', IT: 'V gwr', JM: 'H g;P k 0 0 15 10 0 20;P k 30 0 15 10 30 20;X y 3.6', JO: 'H kwg;T r 14;S w 5 10 2 7', JP: 'H w;C r 15 10 5.6', KE: 'H k6w1r6w1g6;E k 15 10 4.4 7;E r 15 10 2.8 7;E w 15 10 1 2.4', KG: 'H r;S y 15 10 6.6 16;C r 15 10 2.8;C y 15 10 2', KH: 'H b1r2b1;P w 9 14 9 11 11 11 11 8 12 10 14 10 15 5 16 10 18 10 19 8 19 11 21 11 21 14',
    KM: 'H ywrb;T g 14;M w 5 10 3.4', KP: 'H b3w1r9w1b3;C w 10 10 4.4;S r 10 10 4', KR: 'H w;Q r b 15 10 4.8;R k 4.6 3 4.4 2.6;R k 21 3 4.4 2.6;R k 4.6 14.4 4.4 2.6;R k 21 14.4 4.4 2.6', KW: 'H gwr;P k 0 0 8 6.7 8 13.3 0 20', KZ: 'H l;C y 15 8.4 4;P y 7 12.6 15 15.4 23 12.6 15 18;R y 1 0 1.8 20', LA: 'H r1b2r1;C w 15 10 4.2',
    LB: 'H r1w2r1;P g 15 5.2 20 14 16 14 16 15.2 14 15.2 14 14 10 14', LK: 'H y;R g 1.5 2 4 16;R o 5.5 2 4 16;R m 11 2 17.5 16;P y 14 15 14 9 18 6 25 7 25 15 22.6 15 22 11.4 18 11.4 17 15', LR: 'H rwrwrwrwrwr;R b 0 0 9.1 9.1;S w 4.5 4.6 3.2', LS: 'H bwg;P k 15 7.2 19 12.8 11 12.8', LT: 'H ygr', LU: 'H rwl', LV: 'H m2w1m2',
    LY: 'H r1k2g1;M w 14 10 3.2;S w 17.8 10 1.7', MA: 'H r;S g 15 10 5;S r 15 10 2.4', MD: 'V byr;P u 12.4 6.6 17.6 6.6 17.6 11 15 14.2 12.4 11', ME: 'H y;R r 1.6 1.6 26.8 16.8;P y ' + EAGLE, MG: 'H rg;R w 0 0 10 20', MK: 'H r;S y 15 10 18 8;C r 15 10 4.6;C y 15 10 3.4', ML: 'V gyr', MM: 'H ygr;S w 15 10 6.4', MN: 'V rbr;R y 3.2 7 3.4 9;C y 4.9 4.4 1.8',
    MR: 'H r1g4r1;M y 14 10 4.6;S y 18 10 2', MT: 'V wr;K a 4.5 4 2', MU: 'H rbyg', MV: 'H r;R g 5 4 20 12;M w 15 10 4.2', MW: 'H krg;S r 15 5.4 3.6 12', MX: 'V gwr;C u 15 10 3;C g 15 11 1.7', MY: 'H rwrwrwrwrwrwrw;R n 0 0 16 11.4;M y 6 5.7 3.8;S y 11 5.7 2.8 11', MZ: 'H g5w1k5w1y5;T r 12;S y 4.4 10 3.2',
    NA: 'H g;P b 0 0 30 0 0 20;D w 7.6;D r 5;S y 6 5 3.2 12', NC: 'H brg;C k 10 10 5;C y 10 10 4.2', NE: 'H owg;C o 15 10 2.6', NG: 'V gwg', NI: 'H lwl;P t 15 7.4 17.8 12.4 12.2 12.4', NL: 'H rwb', NO: 'H r;N w b', NP: 'H a;P n 5 0 25 9 15 9.4 26 20 5 20;P r 6.6 2 20 8.4 11 8.6 22 18.4 6.6 18.4;C w 10 5.8 1.6;S w 10.6 14 2.4 12',
    NZ: 'H b;U 0 0 15 10;S r 22 4 1.7;S r 22 16 1.9;S r 18 9 1.7;S r 26 8 1.7', OM: 'H wrg;R r 0 0 8 20', PA: 'H w;R r 15 0 15 10;R b 0 10 15 10;S b 7.5 5 2.8;S r 22.5 15 2.8', PE: 'V rwr', PG: 'H k;P r 0 0 30 0 30 20;S w 8 8 1.5;S w 8 16.4 1.5;S w 4 12 1.5;S w 12 11.4 1.5;P y 17 7 22 3 27 3 25 7 21 10', PH: 'H br;T w 16;S y 5.4 10 3 8',
    PK: 'H e;R w 0 0 7.5 20;M w 18 10 5;S w 21.6 8 2', PL: 'H wr', PR: 'H rwrwr;T b 14;S w 5 10 3', PS: 'H kwg;T r 11', PT: 'V g2r3;C y 12 10 4.4;P r 9.6 7.6 14.4 7.6 14.4 11.4 12 13.4 9.6 11.4;C w 12 10 1.2', PY: 'H rwb;C g 15 10 2.6;C w 15 10 1.5', QA: 'H m;P w 0 0 8 0 11 1.7 8 3.3 11 5 8 6.7 11 8.3 8 10 11 11.7 8 13.3 11 15 8 16.7 11 18.3 8 20 0 20',
    RO: 'V byr', RS: 'H rbw;P w 7 4 14 4 14 10.4 10.5 14 7 10.4;P r 7.8 4.8 13.2 4.8 13.2 10.2 10.5 12.8 7.8 10.2;K w 10.5 8.2 1.7', RU: 'H wbr', RW: 'H l2y1g1;S y 25 4.6 3 12', SA: 'H e;R w 8 5.6 14 3.4;R w 8 12.6 14 1.4', SB: 'H g;P b 0 0 30 0 0 20;D y 2;S w 3.4 3 1.4;S w 9 3 1.4;S w 3.4 9 1.4;S w 6.2 6 1.4', SD: 'H rwk;T g 10',
    SE: 'H b;N y', SG: 'H rw;M w 6 5 3.6;S w 11 5 2', SI: 'H wbr;P n 6.6 3 12.4 3 12.4 8.4 9.5 11.4 6.6 8.4;P w 7.4 8.4 9.5 5 11.6 8.4', SK: 'H wbr;P w 5.2 4.4 13.8 4.4 13.8 11 9.5 16 5.2 11;P r 6.2 5.4 12.8 5.4 12.8 11 9.5 14.6 6.2 11;K w 9.5 9 2.4', SL: 'H gwl', SN: 'V gyr;S g 15 10 2.8', SO: 'H l;S w 15 10 4.8', SR: 'H g2w1r4w1g2;S y 15 10 3.4', SS: 'H k5w1r5w1g5;T b 13;S y 4.4 10 3',
    SV: 'H bwb;C g 15 10 2.6', SY: 'H gwk;S r 9 10 2;S r 15 10 2;S r 21 10 2', SZ: 'H b3y1r8y1b3;E k 15 10 6.4 3.2;E w 15 10 2.8 3.2', TD: 'V nyr', TG: 'H gygyg;R r 0 0 11 12;S w 5.5 6 3.8', TH: 'H r1w1b2w1r1', TJ: 'H r2w3g2;S y 15 10 2.8', TL: 'H r;T y 15;T k 11;S w 4 10 2.8', TM: 'H e;R m 4 0 6 20;M w 14 4.6 2.8;S y 7 4.4 1.8 8;S y 7 10 1.8 8;S y 7 15.6 1.8 8',
    TN: 'H r;C w 15 10 5.6;M r 14.6 10 3.8;S r 17 10 2', TR: 'H r;M w 11 10 5.2;S w 17.8 10 2.4', TT: 'H r;B w 8.4;B k 5.8', TW: 'H r;R n 0 0 15 10;S w 7.5 5 4.2 12', TZ: 'H l;P g 0 0 30 0 0 20;D y 7.6;D k 5', UA: 'H by', UG: 'H kyrkyr;C w 15 10 3.6;C a 15 10 2;C r 15 8.6 0.9',
    US: 'H rwrwrwrwrwrwr;R n 0 0 13 10.8;S w 2.4 2.6 1.2;S w 6.5 2.6 1.2;S w 10.6 2.6 1.2;S w 4.4 5.4 1.2;S w 8.6 5.4 1.2;S w 2.4 8.2 1.2;S w 6.5 8.2 1.2;S w 10.6 8.2 1.2', UY: 'H wbwbwbwbw;R w 0 0 10 11.1;S y 5 5.5 3.6 12', UZ: 'H l6r1w6r1g6;M w 5 3.4 2.4;S w 10 3.4 1.2;S w 13.4 3.4 1.2', VE: 'H ybr;S w 10.6 11.4 1.2;S w 12.6 9.4 1.2;S w 17.4 9.4 1.2;S w 19.4 11.4 1.2;S w 15 8.6 1.2',
    VN: 'H r;S y 15 10 5.8', XK: 'H b;P y 12 8.6 16 6 19.4 10 17 15.4 12.6 14;S w 8.6 4.6 1.2;S w 11.8 3.4 1.2;S w 15 3 1.2;S w 18.2 3.4 1.2;S w 21.4 4.6 1.2', YE: 'H rwk', ZA: 'H rb;P w 0 0 5 0 16 6.4 30 6.4 30 13.6 16 13.6 5 20 0 20;P g 0 0 2 0 15 8 30 8 30 12 15 12 2 20 0 20;P y 0 2.8 11 10 0 17.2;P k 0 5 8 10 0 15',
    ZM: 'H g;R r 20 8 3.3 12;R k 23.3 8 3.3 12;R o 26.6 8 3.4 12;P o 20 4 25 3 30 4 25 6', ZW: 'H gyrkryg;P k 0 0 14 10 0 20;P w 0 0.8 12.8 10 0 19.2;S r 4.6 10 3.4'
  };
  F.codes = Object.keys(MADE);

  // ---------------------------------------------------------------- one's own: pattern (p), colours a b c, sign, its colour
  F.PATTERNS = { a: 'H a', b: 'H ab', c: 'H abc', d: 'V ab', e: 'V abc', f: 'H a;N b c', g: 'H a;P b 30 0 30 20 0 20', h: 'H a;R b 15 0 15 10;R b 0 10 15 10', i: 'H ab;T c 14', j: 'H a;X b 4', k: 'H a;D b 7;D c 3.4', l: 'H b;R a 2 2 26 16', m: 'H ababa', n: 'H a;+ b 5;+ c 2.2', o: 'H a;C b 15 10 7', p: 'H a;R b 0 0 13 10' };
  F.SIGNS = { x: '', a: 'S * 15 10 6', b: 'M * 14 10 5.6', c: 'C * 15 10 4.6', d: 'K * 15 10 5.4', e: 'P * 8 14 7 6 11 9 15 4 19 9 23 6 22 14;R * 8 15 14 1.8', f: 'P * 17 2.6 9 11.4 14 11.4 12.6 17.6 21 8.6 16 8.6',
    g: 'P * 15 16.6 8.4 9.6 8.6 6.4 10.8 4.6 13.4 5 15 7 16.6 5 19.2 4.6 21.4 6.4 21.6 9.6', h: 'P * 5.6 15.6 12 5.4 15 10 17.6 7 24.4 15.6', i: 'P * 15 2.6 20 8.6 17.6 8.6 21.4 13.6 16 13.6 16 17.4 14 17.4 14 13.6 8.6 13.6 12.4 8.6 10 8.6', j: 'P * ' + EAGLE,
    k: 'P * 13.8 2.4 16.2 2.4 16.2 6 18 6 18 8 16.2 8 16.2 14.4 19.6 12.8 18.8 11 22.4 10.4 22 14.6 20.8 14 15 17.8 9.2 14 8 14.6 7.6 10.4 11.2 11 10.4 12.8 13.8 14.4 13.8 8 12 8 12 6 13.8 6', l: 'S * 15 10 7 8', m: 'P * 7 3.6 9 3.2 15 9 21 3.2 23 3.6 22.4 5.4 16.8 10.8 20 14 19 15.2 20.6 17 19.4 18 17.6 16.4 16.4 17.4 15 14.2 13.6 17.4 12.4 16.4 10.6 18 9.4 17 11 15.2 10 14 13.2 10.8 7.6 5.4',
    n: 'E * 15 8.6 5.4 5;R * 12 12 6 4.4;C K 12.8 8.6 1.5;C K 17.2 8.6 1.5;R K 14.6 13.4 0.8 3', o: 'P * 15 3 21.6 5 21 12 15 17 9 12 8.4 5' };
  function recipe(code) {
    if (code[0] !== '~') return MADE[code] || '';
    const q = [code[2], code[3], code[4]], s = (F.PATTERNS[code[1]] || F.PATTERNS.a).split(';').map(function (t) { const w = t.split(' '), n = w[0] === 'N' ? 3 : 2; for (let i = 1; i < n && i < w.length; i++) w[i] = w[i].replace(/[abc]/g, function (c) { return q['abc'.indexOf(c)]; }); return w.join(' '); }).join(';');
    const g = F.SIGNS[code[5]] || ''; return s + (g ? ';' + g.replace(/\*/g, code[6]).replace(/ K /g, code[6] === 'k' ? ' w ' : ' k ') : '');
  }
  F.random = function () { const p = 'abcdefghijklmnop', c = 'rgbwkyonlmteopiu', s = 'abcdefghijklmno', r = function (t) { return t[Math.floor(Math.random() * t.length)]; }, a = r(c), L = 'wyoliag', lit = function (q) { return L.indexOf(q) >= 0; }, not = function (q) { let v = r(c); while (lit(v) === lit(q)) v = r(c); return v; }; const b = not(a), e = not(a); let d = r(c); while (d === a || d === b) d = r(c);   // light on dark or dark on light, so sign and pattern show
     return '~' + r(p) + a + b + d + r(s) + e; };

  // ---------------------------------------------------------------- drawing on a field of 30 × 20
  const starPath = function (c, x, y, r, n) { const k = n === 5 ? 0.4 : n === 6 ? 0.577 : n > 9 ? 0.62 : 0.5; c.beginPath(); for (let i = 0; i < 2 * n; i++) { const a = -Math.PI / 2 + i * Math.PI / n, q = i % 2 ? r * k : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fill(); };
  const band = function (c, x0, y0, x1, y1, w) { c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); };
  function jack(c, x, y, w, h) {
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); const k = h / 20; c.fillStyle = COL.n; c.fillRect(x, y, w, h);
    for (const q of [[4.4, COL.w], [1.7, COL.r]]) { c.strokeStyle = q[1]; band(c, x, y, x + w, y + h, q[0] * k); band(c, x, y + h, x + w, y, q[0] * k); }
    for (const q of [[6.4, COL.w], [3.8, COL.r]]) { c.fillStyle = q[1]; c.fillRect(x + w / 2 - q[0] * k / 2, y, q[0] * k, h); c.fillRect(x, y + h / 2 - q[0] * k / 2, w, q[0] * k); } c.restore();
  }
  function draw(c, code) {
    for (const t of recipe(code).split(';')) {
      const w = t.split(' '), n = w.slice(2).map(Number), f = COL[w[1]] || COL.a; c.fillStyle = f; c.strokeStyle = f; c.lineCap = 'butt';
      if (w[0] === 'H' || w[0] === 'V') { const L = (w[1] || '').match(/[a-z]\d*/g) || []; let all = 0, at = 0; for (const q of L) all += +q.slice(1) || 1; for (const q of L) { const k = (+q.slice(1) || 1) / all; c.fillStyle = COL[q[0]] || COL.a; if (w[0] === 'H') c.fillRect(0, at * 20, 30, k * 20 + 0.1); else c.fillRect(at * 30, 0, k * 30 + 0.1, 20); at += k; } }
      else if (w[0] === 'R') c.fillRect(n[0], n[1], n[2], n[3]);
      else if (w[0] === 'C') { c.beginPath(); c.arc(n[0], n[1], n[2], 0, 7); c.fill(); }
      else if (w[0] === 'E') { c.beginPath(); c.ellipse(n[0], n[1], n[2], n[3], 0, 0, 7); c.fill(); }
      else if (w[0] === 'S') starPath(c, n[0], n[1], n[2], n[3] || 5);
      else if (w[0] === 'M') { const r = n[2]; c.beginPath(); c.arc(n[0], n[1], r, 0.62, 2 * Math.PI - 0.62); c.arc(n[0] + r * 0.3, n[1], r * 0.78, 2 * Math.PI - 0.84, 0.84, true); c.closePath(); c.fill(); }
      else if (w[0] === 'P') { c.beginPath(); for (let i = 0; i < n.length; i += 2) c.lineTo(n[i], n[i + 1]); c.closePath(); c.fill(); }
      else if (w[0] === 'T') { c.beginPath(); c.moveTo(0, 0); c.lineTo(n[0], 10); c.lineTo(0, 20); c.closePath(); c.fill(); }
      else if (w[0] === 'N') { const b = COL[w[2]]; c.fillRect(8.4, 0, b ? 5.4 : 4, 20); c.fillRect(0, b ? 7.3 : 8, 30, b ? 5.4 : 4); if (b) { c.fillStyle = b; c.fillRect(9.8, 0, 2.6, 20); c.fillRect(0, 8.7, 30, 2.6); } }
      else if (w[0] === '+') { c.fillRect(15 - n[0] / 2, 0, n[0], 20); c.fillRect(0, 10 - n[0] / 2, 30, n[0]); }
      else if (w[0] === 'X') { band(c, -3, -2, 33, 22, n[0]); band(c, -3, 22, 33, -2, n[0]); }
      else if (w[0] === 'D') band(c, -3, 22, 33, -2, n[0]);
      else if (w[0] === 'B') band(c, -3, -2, 33, 22, n[0]);
      else if (w[0] === 'K') { const r = n[2]; c.fillRect(n[0] - r * 0.3, n[1] - r, r * 0.6, 2 * r); c.fillRect(n[0] - r, n[1] - r * 0.3, 2 * r, r * 0.6); }
      else if (w[0] === 'Q') { const m = w.slice(3).map(Number); c.beginPath(); c.arc(m[0], m[1], m[2], Math.PI, 0); c.fill(); c.fillStyle = COL[w[2]]; c.beginPath(); c.arc(m[0], m[1], m[2], 0, Math.PI); c.fill(); }
      else if (w[0] === 'U') { const m = w.slice(1).map(Number); jack(c, m[0], m[1], m[2], m[3]); }
    }
  }
  const has = F.has = function (code) { return !!code && (code[0] === '~' || !!MADE[code]); };
  // the flag as a picture h device pixels high, with a dark edge and a light fall of the cloth; kept
  const KEEP = new Map();
  F.pic = function (code, h) {
    h = Math.max(6, Math.round(h)); const E = !!G.Ernst && G.Ernst.on, key = code + h + (E ? 'e' : ''); let e = KEEP.get(key); if (e) return e;
    const e1 = Math.max(1, Math.round(h / 11)), w = Math.round(h * 1.5), cv = document.createElement('canvas'), c = cv.getContext('2d'); cv.width = w + 2 * e1; cv.height = h + 2 * e1;
    c.fillStyle = E ? '#101416' : '#0f1b28'; c.fillRect(0, 0, cv.width, cv.height); c.save(); c.translate(e1, e1); c.beginPath(); c.rect(0, 0, w, h); c.clip(); c.scale(w / 30, h / 20); draw(c, code);
    if (E) { c.fillStyle = 'rgba(28,34,36,.16)'; c.fillRect(0, 0, 30, 20); c.fillStyle = 'rgba(255,255,255,.1)'; c.fillRect(0, 0, 30, 20 / h); c.restore(); } else {   // flat, a little muted, one thin light edge
    const g = c.createLinearGradient(0, 0, 30, 5); g.addColorStop(0, 'rgba(255,255,255,.2)'); g.addColorStop(0.3, 'rgba(0,0,0,.1)'); g.addColorStop(0.62, 'rgba(255,255,255,.14)'); g.addColorStop(1, 'rgba(0,0,0,.14)'); c.fillStyle = g; c.fillRect(0, 0, 30, 20); c.restore(); }
    e = cv; KEEP.set(key, e); if (KEEP.size > 1200) for (const k of KEEP.keys()) { KEEP.delete(k); if (KEEP.size <= 900) break; }
    return e;
  };
  const URLS = new Map();
  F.html = function (code, h) { if (!has(code)) return ''; h = h || 14; const key = code + h + (G.Ernst && G.Ernst.on ? 'e' : ''); let u = URLS.get(key); if (!u) { if (URLS.size > 500) URLS.clear(); URLS.set(key, u = F.pic(code, h * 2).toDataURL()); } return '<img class="flg" alt="" width="' + Math.round(h * 1.6) + '" height="' + Math.round(h * 1.1) + '" src="' + u + '">'; };
})(globalThis.G = globalThis.G || {});
