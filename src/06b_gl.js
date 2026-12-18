// The map drawn by the graphics card (WebGL 2, doku/leistung.md, 24.11.2026).
//
// Until now every changed tile was coloured in JavaScript (View.color) and copied into a picture
// of the whole map, 16 million pixels on the Earth, that the browser then took to the graphics
// card again. Here the card gets the numbers and works out the colours itself:
//   own    per tile: owner (bits 0-12), defended by an own defence post (bit 13), fallout (bit 14)
//   base   per tile: the colour of the ground, alpha = a river (only the Earth has them)
//   pal    per player: border, defended border, colour, colour at 85 % saturation
//   cell   per cell of the posture (16 x 16 tiles): up to four owners with their density step,
//          each as owner << 8 | step
// A first pass colours the changed tiles into a colour picture of the map: each changed tile as
// one point (one draw for all of them), and whole blocks of 32 x 32 tiles where the shading or
// the colours of a player changed. A second pass shows that picture with the camera, every frame.
// Only with a graphics card: where the browser would draw WebGL in software (no card, or one it
// does not trust), the 2D picture is faster, and that is used instead (?gl=1 forces WebGL).
// The rules are those of View.color; test/gl.js reads the picture back and compares every tile.
//
// Maps larger than the card's largest texture are cut into pieces (chunks), each with a rim of
// one tile from its neighbours, so a border between two pieces is found as anywhere else.
(function (G) {
  // The thrifty settings of the pixel version (doku/leistung.md «iPhone»), one letter each in ?spar=:
  //   k  the landscape thrifty (src/06j_pixworld.js)   g  no map on the graphics card (MapGL.wanted)
  //   w  the game on the page, no worker (src/08b_host.js): the map once in memory, not twice
  //   l  the Earth as «Erde (leicht)», a quarter of the tiles (G.boot, src/07_ui.js; 14.12.2026)
  // 14.12.2026: on a phone (touch, coarse pointer, and no or at most 4 GB reported: Safari reports none)
  // the pixel version takes all three by itself, measured some 700 MB less at the peak; Safari ends a tab
  // from about 1.5 GB. ?spar=0 turns them off, ?spar=kg picks some. Display and host only, same rules.
  // 14.12.2026, evening: on a phone no longer `w`. With «Erde (leicht)» the game in its worker costs only
  // some 60 MB more (590 against 648 MB, test/prozesse.js), and on the page every tick held up the picture.
  G.spar = (function () {
    let s = null;
    try { s = new URLSearchParams(location.search).get('spar'); } catch (e) { /* no address */ }
    if (s === null && G.VARIANT === 'pixel') {
      try {
        const touch = (navigator.maxTouchPoints || 0) > 0 && !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
        const mem = navigator.deviceMemory;
        if (touch && (!mem || mem <= 4)) s = 'kgl';
      } catch (e) { /* not a browser */ }
    }
    s = s || '';
    return function (c) { return s.indexOf(c) >= 0; };
  })();
  'use strict';
  const BSH = 5, BLK = 1 << BSH;          // blocks of 32 x 32 tiles, as View.flush
  const OWN = 0x1fff, DEF = 0x2000, FALL = 0x4000;
  const CELL = G.CELL, CREACH = Math.ceil(CELL * 1.5);   // plan 5: a piece; how far its soft vote reaches, tiles
  const PALW = 1024;                      // palette: 1024 players per row, four rows per kind

  const VS_TILE = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;
  // one changed tile: aPos is the tile, uOrg and uSize the chunk
  const VS_POINT = `#version 300 es
in vec2 aPos;
uniform vec2 uOrgF, uSize;
void main() { gl_Position = vec4((aPos - uOrgF + 0.5) / uSize * 2.0 - 1.0, 0.0, 1.0); gl_PointSize = 1.0; }`;
  // ---- soft pieces (14.12.2026, the switch «Stücke 4 x 4 (Test)», as versuch/zellen.html) ----
  const SOFT_FN = `// What a tile shows: its owner, but while its piece is being taken (0.2 to 1 s, bits 9 to 15 of b
// in tens of ms) the old owner on the
// side away from the attacker, so the piece fills like a wave from where the attack came.
int shownAt(ivec2 g) {
  if (g.x < 0 || g.y < 0 || g.x >= uMap.x || g.y >= uMap.y) return -1;
  uint w = ownAt(clamp(g - uOrg, ivec2(-1), uSz));
  if ((w & 32768u) == 0u) return -1;                     // water
  uint o = w & ${OWN}u;
  uvec4 d = texelFetch(uBlk, g / ${CELL}, 0);
  if (d.b >= 256u && d.a == o) {
    float age = mod(uNow - float(d.g) + 65536.0, 65536.0);
    float dur = float(d.b >> 9u) * 10.0;
    if (age < dur) {
      float an = float(d.b & 255u) / 256.0 * 6.2831853;
      float dd = dot(vec2(g % ${CELL}) - ${((CELL - 1) / 2).toFixed(1)}, vec2(cos(an), sin(an))) / ${CELL}.0;
      if ((-0.9 + age / dur * 1.8 - dd) * 2.2 + 0.5 < 0.5) return int(d.r);
    }
  }
  return int(o);
}
float hs(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hs(i), hs(i + vec2(1, 0)), f.x), mix(hs(i + vec2(0, 1)), hs(i + vec2(1, 1)), f.x), f.y); }
// The nine nearest pieces vote, weighted with a smooth kernel (each with its tile nearest to this one):
// the steps of 4 tiles become a round border with steps of one tile, as when every tile is taken alone.
int soft(ivec2 g) {
  int c = shownAt(g);
  if (c < 0) return -1;
  vec2 f = (vec2(g) + 0.5) / ${CELL}.0 - 0.5, ci = floor(f + 0.5), t = f - ci + 0.5;
  vec3 wx = vec3(0.5 * (1.0 - t.x) * (1.0 - t.x), 0.5 + t.x * (1.0 - t.x), 0.5 * t.x * t.x);
  vec3 wy = vec3(0.5 * (1.0 - t.y) * (1.0 - t.y), 0.5 + t.y * (1.0 - t.y), 0.5 * t.y * t.y);
  int uid[10]; float us[10]; int nu = 0; float tw = 0.0;
  for (int k = 0; k < 10; k++) {
    int id; float w;
    if (k < 9) {
      int kx = k % 3, ky = k / 3;
      ivec2 bm = ivec2((ci + vec2(float(kx - 1), float(ky - 1))) * ${CELL}.0);
      id = shownAt(clamp(g, bm, bm + ${CELL - 1})); w = wx[kx] * wy[ky];
      if (id < 0) continue;
      tw += w;
    } else { id = c; w = max(0.0, 0.75 - tw); if (w <= 0.0) continue; }
    int j = 0;
    for (; j < nu; j++) if (uid[j] == id) break;
    if (j == nu) { uid[nu] = id; us[nu] = 0.0; nu++; }
    us[j] += w;
  }
  if (nu == 1) return uid[0];
  int best = c; float bw = -9.0;
  for (int j = 0; j < nu; j++) {
    float sc = us[j] + (vn((vec2(g) + 0.5) / 6.0 + float(uid[j]) * 7.31) - 0.5) * 0.12;   // a gentle wiggle
    if (sc > bw) { bw = sc; best = uid[j]; }
  }
  return best;
}
`;
  // the colour of one tile, as View.color
  const FS_TILE = `#version 300 es
precision highp float; precision highp int;
uniform highp usampler2D uOwn;
uniform sampler2D uBase;
uniform sampler2D uPal;
uniform highp usampler2D uCell;
uniform ivec2 uOrg, uMap, uCells;
uniform int uFeat, uCS, uRows;
uniform int uSoft;                 // the pieces of 4 x 4 tiles of the Langes Spiel drawn soft (SOFT_FN)
uniform highp usampler2D uShown;   // ... what each tile shows then, worked out before (FS_SHOWN), + 1
out vec4 outc;
uint ownAt(ivec2 l) { return texelFetch(uOwn, l + 1, 0).r; }
int shown(ivec2 l) { return int(texelFetch(uShown, l + 1, 0).r) - 1; }
ivec3 pal(int kind, uint o) { int i = int(o); return ivec3(texelFetch(uPal, ivec2(i % ${PALW}, kind * uRows + i / ${PALW}), 0).rgb * 255.0 + 0.5); }
float stepAt(int cx, int cy, uint o) {
  if (cx < 0 || cy < 0 || cx >= uCells.x || cy >= uCells.y) return 0.0;
  uvec4 c = texelFetch(uCell, ivec2(cx, cy), 0);
  if ((c.r >> 8u) == o) return float(c.r & 255u);
  if ((c.g >> 8u) == o) return float(c.g & 255u);
  if ((c.b >> 8u) == o) return float(c.b & 255u);
  if ((c.a >> 8u) == o) return float(c.a & 255u);
  return 0.0;
}
ivec3 dense(uint o, ivec2 g, ivec3 c) {
  float cs = float(uCS), fx = (float(g.x) + 0.5) / cs - 0.5, fy = (float(g.y) + 0.5) / cs - 0.5;
  int cx = int(floor(fx)), cy = int(floor(fy));
  float ax = fx - float(cx), ay = fy - float(cy);
  float st = (stepAt(cx, cy, o) * (1.0 - ax) + stepAt(cx + 1, cy, o) * ax) * (1.0 - ay) + (stepAt(cx, cy + 1, o) * (1.0 - ax) + stepAt(cx + 1, cy + 1, o) * ax) * ay;
  if (st < 0.25) return c;
  int f = 256 - int(floor(st * 19.0 + 0.5));
  return (c * f) >> 8;
}
void main() {
  ivec2 l = ivec2(gl_FragCoord.xy), g = l + uOrg;
  uint w = ownAt(l), o = w & ${OWN}u;
  if (uSoft == 1) { int s = shown(l); o = s < 0 ? 0u : uint(s); }
  vec4 bt = texelFetch(uBase, l, 0);
  ivec3 b = ivec3(bt.rgb * 255.0 + 0.5), c;
  if (o == 0u) {
    c = (w & ${FALL}u) == 0u ? b : (b * 120 + ivec3(104, 214, 78) * 136) >> 8;
  } else {
    bool edge;
    if (uSoft == 1) {
      int s0 = int(o);
      edge = (g.x > 0 && shown(l + ivec2(-1, 0)) != s0) || (g.x < uMap.x - 1 && shown(l + ivec2(1, 0)) != s0) ||
        (g.y > 0 && shown(l + ivec2(0, -1)) != s0) || (g.y < uMap.y - 1 && shown(l + ivec2(0, 1)) != s0);
    } else edge = (g.x > 0 && (ownAt(l + ivec2(-1, 0)) & ${OWN}u) != o) || (g.x < uMap.x - 1 && (ownAt(l + ivec2(1, 0)) & ${OWN}u) != o) ||
      (g.y > 0 && (ownAt(l + ivec2(0, -1)) & ${OWN}u) != o) || (g.y < uMap.y - 1 && (ownAt(l + ivec2(0, 1)) & ${OWN}u) != o);
    if (edge) c = pal((w & ${DEF}u) != 0u && ((g.x + g.y) & 1) == 1 ? 1 : 0, o);
    else if (uFeat == 1) {
      // 30.11.2026: as OpenFront like the other maps (View.color), rivers a little stronger
      if (bt.a > 0.5) c = dense(o, g, (b * 120 + pal(3, o) * 136) >> 8);
      else c = dense(o, g, (b * 105 + pal(3, o) * 151) >> 8);
    } else c = dense(o, g, (b * 105 + pal(3, o) * 151) >> 8);
  }
  outc = vec4(vec3(c) / 255.0, 1.0);
}`;
  // The soft pieces, first pass: what each tile shows, into a texture of the chunk with its rim.
  const FS_SHOWN = `#version 300 es
precision highp float; precision highp int;
uniform highp usampler2D uOwn;
uniform highp usampler2D uBlk;     // per piece: previous owner, start (ms), direction | 256, new owner
uniform float uNow;
uniform ivec2 uOrg, uMap, uSz;     // uSz: the chunk's size in tiles
out uvec4 outs;
uint ownAt(ivec2 l) { return texelFetch(uOwn, l + 1, 0).r; }
${SOFT_FN}
void main() {
  ivec2 l = ivec2(gl_FragCoord.xy) - 1;
  outs = uvec4(uint(soft(l + uOrg) + 1), 0u, 0u, 1u);
}`;
  // the colour picture on the screen
  const VS_MAP = `#version 300 es
in vec2 aPos;
uniform vec4 uRect;   // x0, y0, x1, y1 of the chunk in tiles
uniform vec4 uCam;    // z, ox, oy in device pixels, and 0
uniform vec2 uView;   // canvas size in device pixels
out vec2 vUV;
void main() {
  vec2 t = mix(uRect.xy, uRect.zw, aPos);
  vec2 p = t * uCam.x + uCam.yz;
  vUV = aPos;
  gl_Position = vec4(p.x / uView.x * 2.0 - 1.0, 1.0 - p.y / uView.y * 2.0, 0.0, 1.0);
}`;
  const FS_MAP = `#version 300 es
precision mediump float;
uniform sampler2D uColor;
in vec2 vUV;
out vec4 outc;
void main() { outc = texture(uColor, vUV); }`;

  // ---- the pixel version's far map (17.12.2026, Lenno: «zoomen wie ein Fall auf die Erde», doku/uebergabe-zoom.md) ----
  // Before, the far map was the normal game's (a strong tint per tile, stairs of tiles, its own line) and
  // the landscape tiles nearer had their own (src/06h_pixmap.js overlay: realms rounded with a B-spline,
  // a light tint, a two-tone line, the own band): every change of stage, and every tile that came late,
  // showed another map. Now the far map follows the tiles' rule, per screen pixel, in two passes:
  //  A (per chunk, FS_PIXA): the ground colour of the landscape's simple look and the realm of the pixel,
  //    weighed over the 4 × 4 tiles round it as overlay does (the same shape at every zoom);
  //  B (the whole screen, FS_PIXB): the tint, line and band by the distance to another realm, in device
  //    pixels, as the middle stage draws them, and the near stage's by its share of the zoom.
  // 18.12.2026 (Lenno: «ganz aussen die alte Karte, je weiter aussen desto eher wie aussen, je näher desto ähnlicher
  // wie nahe»): over it the map of the normal game at the share far (G.PixWorld.realmLook): all of it far out,
  // where A and B are not drawn at all (sparing), none from the zoom where the landscape fades in
  const VS_FULL = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos * 2.0 - 1.0, 0.0, 1.0); }`;
  const FS_PIXA = `#version 300 es
precision highp float; precision highp int;
uniform highp usampler2D uOwn;
uniform sampler2D uBase;
uniform ivec2 uSz;
in vec2 vUV;
layout(location = 0) out vec4 oBase;
layout(location = 1) out uvec4 oOwn;
int at(ivec2 l) { l = clamp(l, ivec2(-1), uSz); uint w = texelFetch(uOwn, l + 1, 0).r; return (w & 32768u) == 0u ? -1 : int(w & ${OWN}u); }
float BS(float t, int q) { float u = 1.0 - t; return q == 0 ? u * u * u / 6.0 : q == 1 ? (3.0 * t * t * t - 6.0 * t * t + 4.0) / 6.0 : q == 2 ? (-3.0 * t * t * t + 3.0 * t * t + 3.0 * t + 1.0) / 6.0 : t * t * t / 6.0; }
float BW(float u) { u = abs(u); return u < 1.0 ? (4.0 - 6.0 * u * u + 3.0 * u * u * u) / 6.0 : u < 2.0 ? (2.0 - u) * (2.0 - u) * (2.0 - u) / 6.0 : 0.0; }
void main() {
  vec2 fl = vUV * vec2(uSz);
  oBase = vec4(texture(uBase, vUV).rgb, 1.0);
  ivec2 fi = ivec2(floor(fl));
  if (at(fi) < 0) { oOwn = uvec4(0u); return; }          // water: no realm
  vec2 f = fl - 0.5, ii = floor(f), w = f - ii;
  ivec2 i = ivec2(ii), n = ivec2(w.x < 0.5 ? i.x : i.x + 1, w.y < 0.5 ? i.y : i.y + 1);
  int near = at(n);
  bool same = true;
  for (int dy = -1; dy <= 2 && same; dy++) for (int dx = -1; dx <= 2; dx++) if (at(i + ivec2(dx, dy)) != near) { same = false; break; }
  int best = near;
  if (!same) {
    int CO[16]; float CW[16]; int nc = 0;
    for (int dy = 0; dy < 4; dy++) for (int dx = 0; dx < 4; dx++) {
      int o = at(i + ivec2(dx - 1, dy - 1));
      if (o < 0) continue;
      float ww = BS(w.x, dx) * BS(w.y, dy);
      int j = 0;
      for (; j < nc; j++) if (CO[j] == o) break;
      if (j == nc) { CO[nc] = o; CW[nc] = 0.0; nc++; }
      CW[j] += ww;
    }
    float bwt = -1.0, wn = 0.0;
    for (int j = 0; j < nc; j++) { if (CO[j] == near) wn = CW[j]; float ww = CW[j] + (CO[j] == near ? 0.12 : 0.0); if (ww > bwt + 1e-6 || (abs(ww - bwt) <= 1e-6 && CO[j] > best)) { bwt = ww; best = CO[j]; } }
    if (wn < 0.75) {
      int C2[64]; float W2[64]; int m = 0;
      for (int dy = -3; dy <= 4; dy++) {
        float wy = BW((float(dy) - w.y) / 2.0);
        if (wy == 0.0) continue;
        for (int dx = -3; dx <= 4; dx++) {
          float ww = BW((float(dx) - w.x) / 2.0) * wy;
          if (ww == 0.0) continue;
          int o = at(i + ivec2(dx, dy));
          if (o < 0) continue;
          int j = 0;
          for (; j < m; j++) if (C2[j] == o) break;
          if (j == m) { C2[m] = o; W2[m] = 0.0; m++; }
          W2[j] += ww;
        }
      }
      bwt = -1.0;
      for (int j = 0; j < m; j++) { float ww = W2[j] + (C2[j] == near ? 0.05 : 0.0); if (ww > bwt + 1e-6 || (abs(ww - bwt) <= 1e-6 && C2[j] > best)) { bwt = ww; best = C2[j]; } }
    }
    if (best != near && near > 0 && abs(f.x - float(n.x)) < 0.35 && abs(f.y - float(n.y)) < 0.35) {
      bool e = at(n + ivec2(1, 0)) == near, ww = at(n + ivec2(-1, 0)) == near, s2 = at(n + ivec2(0, 1)) == near, n2 = at(n + ivec2(0, -1)) == near;
      if (!(e || ww || s2 || n2) || (e && ww && !s2 && !n2) || (s2 && n2 && !e && !ww)) best = near;
    }
  }
  oOwn = uvec4(uint(best + 1), 0u, 0u, 0u);
}`;
  // the numbers of the overlay (src/06h_pixmap.js overlay, G.PIX_STYLE) at the middle stage, in art pixels
  // of that stage (uU device pixels each), and at the far stage
  const FS_PIXB = `#version 300 es
precision highp float; precision highp int;
uniform sampler2D uB;
uniform highp usampler2D uO;
uniform sampler2D uPP;             // per player the calm colour of the landscape's overlay (G.PixWorld.palOf)
uniform int uH;                    // the player
uniform float uU;                  // device pixels per art pixel of the middle stage
uniform vec4 uM;                   // tintMid, fillFar, foeA, bandA
uniform vec4 uN;                   // ownBandMid, ownSat, coastA, coast (in art pixels of the middle stage)
uniform vec2 uF2;                  // option «Länder einfärben» (G.PIX_STYLE.fill): a foreign realm's tint, and 1 when on
uniform vec4 uQ;                   // the near stage: its share (G.PixWorld.zoomBlend), device pixels per art pixel, border, band
uniform vec4 uQ2;                  // the near stage: ownBand, foeBand, fillNear (with the option, else tint), 0
out vec4 o;
ivec2 SZ;
int idAt(ivec2 p) { p = clamp(p, ivec2(0), SZ - 1); return int(texelFetch(uO, p, 0).r) - 1; }
vec3 pal(int i) { return texelFetch(uPP, ivec2(i % ${PALW}, i / ${PALW}), 0).rgb; }
vec3 satOf(vec3 c, float s) { float g = (c.r + c.g + c.b) / 3.0; return clamp(vec3(g) + (c - vec3(g)) * s, 0.0, 1.0); }
void main() {
  SZ = textureSize(uO, 0);
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec3 base = texelFetch(uB, p, 0).rgb;
  int me = idAt(p);
  if (me <= 0) { o = vec4(base, 1.0); return; }
  // the distance to another realm (water is none) and to the water, along the four axes, in device pixels
  int R = int(ceil(max(7.0 * uU, uQ.x > 0.0 ? (uQ.z + 2.0 + uQ2.x) * uQ.y : 0.0))) + 1, CR = int(ceil(max(uN.w * uU, uQ.x > 0.0 ? uN.w * 2.0 * uQ.y : 0.0)));
  float dist = 99.0, dc = 99.0; int other = 0;
  for (int r = 1; r <= 64; r++) {
    if (r > R) break;
    int q[4] = int[4](idAt(p - ivec2(r, 0)), idAt(p + ivec2(r, 0)), idAt(p - ivec2(0, r)), idAt(p + ivec2(0, r)));
    for (int k = 0; k < 4; k++) {
      if (dc > 98.0 && q[k] < 0 && r <= CR) dc = float(r);
      if (q[k] != me && q[k] >= 0) { dist = float(r); other = q[k]; break; }
    }
    if (dist < 98.0) break;
  }
  // in art pixels of the middle stage (1, 2, … as the overlay counts them)
  float d = dist < 98.0 ? ceil(dist / uU - 1e-3) : 99.0, dcA = dc < 98.0 ? ceil(dc / uU - 1e-3) : 99.0;
  bool mine = me == uH;
  vec3 rgb = pal(me), dk = rgb * 0.55, lt = vec3(250.0, 248.0, 244.0) / 255.0;
  // the middle stage
  vec4 m;   // colour and alpha over the land
  {
    vec3 sat = satOf(rgb, 1.3), osat = mine ? satOf(rgb, uN.y) : sat;
    float fa = uM.x;
    if (mine) {
      float ca = 0.0, cW = max(1.0, uN.w);
      if (dcA <= cW) ca = uN.z - (uN.z - 0.7) * (dcA - 1.0) / max(1.0, cW - 1.0);
      float bo = uN.x, k0 = d - 2.0;
      if (d <= 1.0) m = vec4(dk, 1.0);
      else if (d <= 2.0) m = vec4(lt, 1.0);
      else if (k0 <= bo) m = vec4(osat, max(max(fa, ca), 0.95 - 0.45 * (k0 - 1.0) / max(1.0, bo - 1.0)));
      else m = ca > fa ? vec4(sat, ca) : vec4(rgb, fa);
    } else {
      float k1 = d - 2.0;
      fa = uF2.x;
      vec3 fc = uF2.y > 0.5 ? sat : rgb;
      if (other != uH && d <= 1.0) m = vec4(dk, 1.0);
      else if (other > 0 && other != uH && k1 >= 0.0 && k1 < 2.0) m = vec4(sat, max(fa, uM.z - 0.2 * k1));
      else if (d <= 4.0) m = vec4(sat, max(uM.w * 0.7, fa));
      else m = vec4(fc, fa);
    }
  }
  // the near stage (overlay lv 0): no tint on the land (or fillNear), a light rim, the dark line, a wide own band
  if (uQ.x > 0.0) {
    float e = dist < 98.0 ? ceil(dist / uQ.y - 1e-3) : 99.0, ec = dc < 98.0 ? ceil(dc / uQ.y - 1e-3) : 99.0;
    float bw = max(1.0, uQ.z), fa = uF2.y > 0.5 ? uQ2.z : 0.0;
    vec3 sat = satOf(rgb, 1.3), osat = mine ? satOf(rgb, uN.y) : sat;
    vec4 q;
    if (mine) {
      float ca = 0.0, cW = max(1.0, uN.w * 2.0);
      if (ec <= cW) ca = uN.z - (uN.z - 0.5) * (ec - 1.0) / max(1.0, cW - 1.0);
      float bo = uQ2.x, k0 = e - bw - 1.0;
      if (e <= 1.0) q = vec4(lt, 1.0);
      else if (e <= bw + 1.0) q = vec4(dk, 1.0);
      else if (k0 <= bo) q = vec4(osat, max(ca, 0.95 - 0.45 * (k0 - 1.0) / max(1.0, bo - 1.0)));
      else q = ca > 0.0 ? vec4(sat, ca) : vec4(rgb, 0.0);
    } else {
      vec3 ltc = min(vec3(1.0), sat + (1.0 - sat) * 0.55), fc = uF2.y > 0.5 ? sat : rgb;
      float k1 = e - 3.0;
      if (other != uH && e <= 1.0) q = vec4(dk, 1.0);
      else if (other != uH && e <= 2.0) q = vec4(ltc, 225.0 / 255.0);
      else if (other > 0 && other != uH && k1 >= 0.0 && k1 < uQ2.y) q = vec4(sat, max(fa, uM.z - 0.2 * k1 / max(1.0, uQ2.y - 1.0)));
      else if (e <= 2.0 + uQ.w) q = vec4(sat, max(uM.w * 0.7, fa));
      else q = vec4(fc, fa);
    }
    m = vec4(mix(m.rgb * m.a, q.rgb * q.a, uQ.x), mix(m.a, q.a, uQ.x));
    m.rgb = m.a > 0.0 ? m.rgb / m.a : m.rgb;
  }
  o = vec4(mix(base, m.rgb, m.a), 1.0);
}`;

  function shader(gl, type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('shader: ' + gl.getShaderInfoLog(s));
    return s;
  }
  function program(gl, vs, fs) {
    const p = gl.createProgram();
    gl.attachShader(p, shader(gl, gl.VERTEX_SHADER, vs)); gl.attachShader(p, shader(gl, gl.FRAGMENT_SHADER, fs));
    gl.bindAttribLocation(p, 0, 'aPos');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('program: ' + gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
    return { p: p, u: u };
  }
  function tex(gl, filter) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter || gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter || gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  function unpack(gl, row, x, y) {
    gl.pixelStorei(gl.UNPACK_ROW_LENGTH, row); gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, x); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, y);
  }

  // canvas: the <canvas> to draw into; map, base (the ground colours, View.base); chunk: the
  // largest piece (tests use a small one to try the cutting). Throws if WebGL 2 is not there.
  function MapGL(canvas, map, base, chunk) {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false, preserveDrawingBuffer: false, failIfMajorPerformanceCaveat: !MapGL.forced() });
    if (!gl) throw new Error('no WebGL 2 on a graphics card');
    this.gl = gl; this.cv = canvas; this.map = map; this.game = null;
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.pixelStorei(gl.PACK_ALIGNMENT, 1);
    const W = map.W, H = map.H, N = map.N;
    const max = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), 8192);
    const C = this.C = Math.max(64, Math.min(chunk || max, max) - 2);
    this.tile = program(gl, VS_TILE, FS_TILE);
    this.point = program(gl, VS_POINT, FS_TILE);
    this.show = program(gl, VS_MAP, FS_MAP);
    // the pixel version: the far map by the landscape's rule (FS_PIXA, FS_PIXB); its screen-sized pictures in pixT
    this.pixR = G.VARIANT === 'pixel';
    if (this.pixR) { this.pixA = program(gl, VS_MAP, FS_PIXA); this.pixB = program(gl, VS_FULL, FS_PIXB); this.pixT = null; this.pixPal = tex(gl); this.pixPalOf = null; this.pixLook = null; }
    this.word = new Uint16Array(N);                 // the own texture's numbers, for the whole map
    this.bw = (W + BLK - 1) >> BSH; this.bh = (H + BLK - 1) >> BSH;
    this.blk = new Uint8Array(this.bw * this.bh); this.anyBlk = false;   // blocks to colour whole
    this.up = new Uint8Array(this.bw * this.bh);                           // blocks whose numbers changed
    this.pts = new Float32Array(2 * 4096); this.np = 0;                    // changed tiles, x and y
    this.quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    this.rects = gl.createBuffer(); this.rectData = new Float32Array(12 * 256);
    this.vao = gl.createVertexArray();
    // the ground colours with the rivers in alpha, made and sent in strips of rows (27.11.2026:
    // before, a copy of the whole map at once, 65 MB on the Earth)
    const feat = map.feat, SR = 256, strip = new Uint8Array(Math.min(C, W) * SR * 4), s32 = new Uint32Array(strip.buffer);
    this.chunks = [];
    for (let y0 = 0; y0 < H; y0 += C) for (let x0 = 0; x0 < W; x0 += C) {
      const cw = Math.min(C, W - x0), ch = Math.min(C, H - y0), k = { x0: x0, y0: y0, w: cw, h: ch };
      k.own = tex(gl);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16UI, cw + 2, ch + 2, 0, gl.RED_INTEGER, gl.UNSIGNED_SHORT, null);
      k.base = tex(gl);
      unpack(gl, 0, 0, 0);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, cw, ch, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (let sy = 0; sy < ch; sy += SR) {
        const sh = Math.min(SR, ch - sy);
        for (let y = 0; y < sh; y++) {
          const row = (y0 + sy + y) * W + x0, o = y * cw;
          for (let x = 0; x < cw; x++) { const i = row + x; s32[o + x] = feat && (feat[i] & 1) ? base[i] | 0xff000000 : base[i] & 0x00ffffff; }
        }
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, sy, cw, sh, gl.RGBA, gl.UNSIGNED_BYTE, strip.subarray(0, cw * sh * 4));
      }
      k.color = tex(gl, gl.LINEAR);
      unpack(gl, 0, 0, 0);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, cw, ch, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      k.fbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, k.fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, k.color, 0);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('framebuffer');
      this.chunks.push(k);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    unpack(gl, 0, 0, 0);
    this.pal = tex(gl); this.palRows = 0; this.palN = 0;
    this.cell = tex(gl); this.cells = null; this.CW = 0; this.CH = 0; this.cellDirty = false;
    this.blkT = tex(gl); this.soft = false;   // the soft pieces (setGame, softMark)
    this.lost = false;
    const self = this;
    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); self.lost = true; if (self.onLost) self.onLost(); }, false);
    this.setGame(null);   // the bare map, until a game is on it
    if (gl.getError() !== gl.NO_ERROR) throw new Error('WebGL error while setting up');
  }

  // A new game on the map: every tile from the game, the palette, no shading yet.
  MapGL.prototype.setGame = function (g) {
    this.game = g;
    this.softSetup(g);
    const map = this.map, N = map.N, w = this.word;
    if (g) for (let t = 0; t < N; t++) w[t] = this.wordOf(g, t);
    else w.fill(0);
    const CS = G.POST.cell;
    this.CW = (g && g.CW) || Math.ceil(map.W / CS); this.CH = Math.ceil(map.H / CS);
    this.cells = new Uint32Array(this.CW * this.CH * 4);
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.cell);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32UI, this.CW, this.CH, 0, gl.RGBA_INTEGER, gl.UNSIGNED_INT, this.cells);
    this.palette();
    for (const k of this.chunks) this.upload(k, k.x0 - 1, k.y0 - 1, k.w + 2, k.h + 2);
    this.blk.fill(1); this.anyBlk = true;
    this.render();
  };
  MapGL.prototype.wordOf = function (g, t) {
    const w = this.wordOf1(g, t);
    return (this.soft || this.pixR) && this.map.land[t] ? w | 0x8000 : w;   // soft pieces: land in bit 15, the vote skips water (the pixel version's far map too, FS_PIXA)
  };
  MapGL.prototype.wordOf1 = function (g, t) {
    const o = g.owner[t];
    if (!o) return g.fallout[t] ? FALL : 0;
    const p = g.players[o];
    if (p.dposts && p.dposts.length) {
      const W = g.W, x = t % W, y = (t - x) / W, r2 = g.R.defense * g.R.defense;
      for (let i = 0; i < p.dposts.length; i++) {
        const dx = p.dposts[i].x - x, dy = p.dposts[i].y - y;
        if (dx * dx + dy * dy <= r2) return o | DEF;
      }
    }
    return o;
  };
  // the players' colours (View.setGame and View.borderColors have worked them out)
  MapGL.prototype.palette = function () {
    const g = this.game, n = g ? g.players.length : 1, rows = Math.ceil(n / PALW), d = new Uint8Array(PALW * rows * 4 * 4);
    const put = function (kind, i, r, gg, b) { const k = ((kind * rows + ((i / PALW) | 0)) * PALW + i % PALW) * 4; d[k] = r; d[k + 1] = gg; d[k + 2] = b; d[k + 3] = 255; };
    for (let i = 1; i < n; i++) {
      const p = g.players[i];
      if (!p || p.c32b === undefined) continue;
      put(0, i, p.c32b & 255, (p.c32b >>> 8) & 255, (p.c32b >>> 16) & 255);
      put(1, i, p.c32l & 255, (p.c32l >>> 8) & 255, (p.c32l >>> 16) & 255);
      put(2, i, p.r, p.g, p.b);
      put(3, i, p.rs, p.gs, p.bs);
    }
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.pal);
    unpack(gl, 0, 0, 0);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, PALW, rows * 4, 0, gl.RGBA, gl.UNSIGNED_BYTE, d);
    this.palRows = rows; this.palN = n;
  };
  // the colours changed (an alliance made or broken): the whole map again
  MapGL.prototype.recolour = function () { this.palette(); this.blk.fill(1); this.anyBlk = true; };
  // one tile changed hands (or its border, or its fallout): View.flush calls this for each
  MapGL.prototype.mark = function (t) {
    const g = this.game, W = g.W, x = t % W, y = (t - x) / W;
    this.word[t] = this.wordOf(g, t);
    this.up[(y >> BSH) * this.bw + (x >> BSH)] = 1;
    if (this.np * 2 + 2 > this.pts.length) { const e = new Float32Array(this.pts.length * 2); e.set(this.pts); this.pts = e; }
    this.pts[this.np * 2] = x; this.pts[this.np * 2 + 1] = y; this.np++;
    if (this.soft) this.softMark(t, x, y);
  };
  // ---------- soft pieces (14.12.2026, Langes Spiel with the switch «Stücke 4 × 4 (Test)») ----------
  // The attack takes pieces of 4 x 4 tiles (G.Game.zell). Drawn as they are, the borders are steps of
  // 4 tiles and a piece flips at once. Here, as in versuch/zellen.html, only for the picture: the tile
  // shader lets the nine nearest pieces vote (soft in FS_TILE), and a piece just taken fills from the
  // attacker's side (shownAt) in the time the front took for the last piece next to it (Plan 5, 1.5:
  // 0.2 to 1 s, SOFT_MIN, SOFT_MAX), so a slow front fills slowly and a fast one without lag. Kept per piece on the page alone: bo the owner it went to last,
  // bd for the card (previous owner, start in ms, direction | 256 while it runs, new owner).
  // A change reaches 6 tiles around it, so the tiles are coloured anew in squares of 8 x 8 (m8).
  const SOFT_MS = 350, SOFT_MIN = 200, SOFT_MAX = 1000, SOFT_SAME = 80;
  MapGL.prototype.softSetup = function (g) {
    this.soft = !!(g && g.zell);   // (17.12.2026: the pixel page too, its map far out; before it showed the steps)
    if (!this.soft) { this.bo = this.bd = this.m8 = null; this.anim = null; return; }
    const map = this.map, W = map.W, H = map.H, BW = this.BW4 = Math.ceil(W / CELL), BH = this.BH4 = Math.ceil(H / CELL), own = g.owner;
    this.bo = new Uint16Array(BW * BH); this.bd = new Uint16Array(BW * BH * 4);
    for (let by = 0; by < BH; by++) for (let bx = 0; bx < BW; bx++) {
      let o = 0;
      for (let k = 0; k < CELL * CELL && !o; k++) { const x = bx * CELL + k % CELL, y = by * CELL + ((k / CELL) | 0); if (x < W && y < H) o = own[y * W + x]; }
      this.bo[by * BW + bx] = o;
    }
    this.mw = (W + 7) >> 3; this.mh = (H + 7) >> 3; this.m8 = new Uint8Array(this.mw * this.mh); this.any8 = false;
    this.anim = []; this.band = new Uint8Array((BH + 7) >> 3);
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.blkT);
    unpack(gl, 0, 0, 0);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16UI, BW, BH, 0, gl.RGBA_INTEGER, gl.UNSIGNED_SHORT, this.bd);
    // what each tile shows, per chunk with its rim (FS_SHOWN), made once
    if (!this.sprog) this.sprog = program(gl, VS_TILE, FS_SHOWN);
    for (const k of this.chunks) {
      if (k.shown) continue;
      k.shown = tex(gl);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16UI, k.w + 2, k.h + 2, 0, gl.RED_INTEGER, gl.UNSIGNED_SHORT, null);
      k.sfbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, k.sfbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, k.shown, 0);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('framebuffer');
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  };
  // the squares of 8 x 8 that piece (bx, by) and its 6 tiles around reach
  MapGL.prototype.softArea = function (bx, by) {
    const x0 = Math.max(0, bx * CELL - CREACH) >> 3, x1 = Math.min(this.map.W - 1, bx * CELL + CELL - 1 + CREACH) >> 3;
    const y0 = Math.max(0, by * CELL - CREACH) >> 3, y1 = Math.min(this.map.H - 1, by * CELL + CELL - 1 + CREACH) >> 3, m = this.m8, mw = this.mw;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) m[y * mw + x] = 1;
    this.any8 = true;
  };
  MapGL.prototype.softMark = function (t, x, y) {
    const bx = (x / CELL) | 0, by = (y / CELL) | 0, BW = this.BW4, b = by * BW + bx, o = this.game.owner[t];
    if (o !== this.bo[b] && this.map.land[t]) {
      const now = performance.now(), st = Math.floor(now) & 0xffff, bo = this.bo, bd = this.bd;
      // the attacker's side: the pieces around that already were the new owner's
      let vx = 0, vy = 0, gap = 65536;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = bx + dx, ny = by + dy;
        if ((!dx && !dy) || nx < 0 || ny < 0 || nx >= BW || ny >= this.BH4) continue;
        const n = ny * BW + nx;
        if (bo[n] === o && !(bd[n * 4 + 2] >= 256 && bd[n * 4 + 1] === st)) {
          vx += dx; vy += dy;
          // the front's tempo: since the attacker took the piece next to this one (0 = never seen taken);
          // one taken in the same batch (under SOFT_SAME ms) gives its own wave's time instead
          if (bd[n * 4 + 3] === o && bd[n * 4 + 1]) {
            const g = (st - bd[n * 4 + 1] + 65536) & 0xffff;
            gap = Math.min(gap, g >= SOFT_SAME ? g : (bd[n * 4 + 2] >> 9) * 10 || 65536);
          }
        }
      }
      const an = (vx || vy) ? Math.atan2(-vy, -vx) : 0;   // the wave runs away from the attacker
      const dur = gap < 65536 ? Math.max(SOFT_MIN, Math.min(SOFT_MAX, gap)) : SOFT_MS;
      bd[b * 4] = bo[b]; bd[b * 4 + 1] = st || 1; bd[b * 4 + 3] = o;
      bd[b * 4 + 2] = ((Math.round(dur / 10)) << 9) | 256 | (Math.round((an / (2 * Math.PI) + 1) * 256) & 255);
      bo[b] = o;
      this.anim.push(b, now + dur + 30, st || 1);
      this.band[by >> 3] = 1;
    }
    this.softArea(bx, by);
  };
  // every frame: the pieces still filling coloured anew, the finished ones once more and then still
  MapGL.prototype.softFrame = function () {
    const a = this.anim, now = performance.now(), BW = this.BW4;
    let j = 0;
    for (let i = 0; i < a.length; i += 3) {
      const b = a[i], bx = b % BW, by = (b - bx) / BW;
      this.softArea(bx, by);
      if (now > a[i + 1]) { if (this.bd[b * 4 + 1] === a[i + 2]) { this.bd[b * 4 + 2] = 0; this.band[by >> 3] = 1; } }   // (unless taken again since)
      else { a[j++] = b; a[j++] = a[i + 1]; a[j++] = a[i + 2]; }
    }
    a.length = j;
    const gl = this.gl, bh = this.BH4;
    gl.bindTexture(gl.TEXTURE_2D, this.blkT);
    for (let k = 0; k < this.band.length; k++) {
      if (!this.band[k]) continue;
      this.band[k] = 0;
      const y0 = k * 8, h = Math.min(8, bh - y0);
      unpack(gl, 0, 0, 0);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y0, BW, h, gl.RGBA_INTEGER, gl.UNSIGNED_SHORT, this.bd.subarray(y0 * BW * 4, (y0 + h) * BW * 4));
    }
  };
  // the density step of a cell for one owner (View.shadeScan): up to four owners per cell
  MapGL.prototype.shade = function (cell, o, st) {
    const c = this.cells, k = cell * 4;
    let at = -1, free = -1;
    for (let i = k; i < k + 4; i++) { if (c[i] >>> 8 === o) at = i; else if (free < 0 && !(c[i] & 255)) free = i; }
    if (at >= 0) { if ((c[at] & 255) === st) return; c[at] = st ? (o << 8 | st) >>> 0 : 0; }
    else if (!st) return;
    else if (free >= 0) c[free] = (o << 8 | st) >>> 0;
    else return;   // a fifth owner in one cell: it goes without shading there until room is free
    this.cellDirty = true;
    // the blend reaches half a cell into the neighbours
    const CS = G.POST.cell, cx = cell % this.CW, cy = (cell - cx) / this.CW;
    const x0 = Math.max(0, (cx - 1) * CS) >> BSH, x1 = Math.min(this.map.W - 1, (cx + 2) * CS - 1) >> BSH;
    const y0 = Math.max(0, (cy - 1) * CS) >> BSH, y1 = Math.min(this.map.H - 1, (cy + 2) * CS - 1) >> BSH;
    for (let by = y0; by <= y1; by++) for (let bx = x0; bx <= x1; bx++) this.blk[by * this.bw + bx] = 1;
    this.anyBlk = true;
  };
  // tiles of the map (x, y, w, h, may reach past it) into the own texture of a chunk, with its rim
  MapGL.prototype.upload = function (k, x, y, w, h) {
    const W = this.map.W, H = this.map.H;
    let x0 = Math.max(x, k.x0 - 1, 0), y0 = Math.max(y, k.y0 - 1, 0);
    const x1 = Math.min(x + w, k.x0 + k.w + 1, W), y1 = Math.min(y + h, k.y0 + k.h + 1, H);
    if (x1 <= x0 || y1 <= y0) return;
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, k.own);
    unpack(gl, W, x0, y0);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, x0 - (k.x0 - 1), y0 - (k.y0 - 1), x1 - x0, y1 - y0, gl.RED_INTEGER, gl.UNSIGNED_SHORT, this.word);
  };
  // The changed blocks: their numbers to the card, their colours worked out anew.
  MapGL.prototype.render = function () {
    if (this.lost || (!this.anyBlk && !this.np && !(this.soft && (this.any8 || this.anim.length)))) return;
    if (this.soft) this.softFrame();
    const gl = this.gl, bw = this.bw, bh = this.bh, W = this.map.W, H = this.map.H;
    if (this.game && this.game.players.length > this.palN) this.palette();
    if (this.cellDirty) {
      gl.bindTexture(gl.TEXTURE_2D, this.cell);
      unpack(gl, 0, 0, 0);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.CW, this.CH, gl.RGBA_INTEGER, gl.UNSIGNED_INT, this.cells);
      this.cellDirty = false;
    }
    // runs of marked blocks in a row, as rectangles in tiles
    const runsOf = function (mk) {
      const runs = [];
      for (let by = 0; by < bh; by++) {
        const row = by * bw;
        for (let bx = 0; bx < bw; bx++) {
          if (!mk[row + bx]) continue;
          let ex = bx;
          while (ex + 1 < bw && mk[row + ex + 1]) ex++;
          for (let i = bx; i <= ex; i++) mk[row + i] = 0;
          runs.push(bx * BLK, by * BLK, Math.min(W, (ex + 1) * BLK), Math.min(H, (by + 1) * BLK));
          bx = ex;
        }
      }
      return runs;
    };
    // the numbers of the changed blocks to the card, one tile wider all round (a border looks at
    // its neighbours, and a chunk keeps a rim of its neighbours' tiles)
    const up = runsOf(this.up);
    for (const k of this.chunks) for (let i = 0; i < up.length; i += 4) this.upload(k, up[i] - 1, up[i + 1] - 1, up[i + 2] - up[i] + 2, up[i + 3] - up[i + 1] + 2);
    unpack(gl, 0, 0, 0);
    const runs = this.anyBlk ? runsOf(this.blk) : [];
    this.anyBlk = false;
    if (this.soft) {
      // the squares of 8 x 8 of the soft pieces, in runs as the blocks; single tiles are in them
      if (this.any8) {
        const m = this.m8, mw = this.mw, mh = this.mh;
        for (let y = 0; y < mh; y++) for (let x = 0; x < mw; x++) {
          if (!m[y * mw + x]) continue;
          let e = x;
          while (e + 1 < mw && m[y * mw + e + 1]) e++;
          for (let i = x; i <= e; i++) m[y * mw + i] = 0;
          runs.push(x * 8, y * 8, Math.min(W, (e + 1) * 8), Math.min(H, (y + 1) * 8));
          x = e;
        }
        this.any8 = false;
      }
      this.np = 0;
    }
    gl.bindVertexArray(this.vao);
    gl.disable(gl.BLEND);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.rects);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const uni = (P) => {
      gl.useProgram(P.p);
      gl.uniform2i(P.u.uMap, W, H); gl.uniform2i(P.u.uCells, this.CW, this.CH);
      gl.uniform1i(P.u.uFeat, this.map.feat ? 1 : 0); gl.uniform1i(P.u.uCS, G.POST.cell); gl.uniform1i(P.u.uRows, this.palRows);
      gl.uniform1i(P.u.uOwn, 0); gl.uniform1i(P.u.uBase, 1); gl.uniform1i(P.u.uPal, 2); gl.uniform1i(P.u.uCell, 3);
      gl.uniform1i(P.u.uSoft, this.soft ? 1 : 0); gl.uniform1i(P.u.uShown, 5);
    };
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.pal);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.cell);
    gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, this.blkT);
    const one = this.chunks.length === 1;
    for (const k of this.chunks) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, k.fbo);
      gl.viewport(0, 0, k.w, k.h);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, k.own);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, k.base);
      // soft pieces: first what each tile of the blocks shows, one tile wider all round (a border looks at its neighbours)
      if (this.soft && runs.length) {
        const S = this.sprog, fw = k.w + 2, fh = k.h + 2;
        let m = 0, e = this.rectData;
        for (let i = 0; i < runs.length; i += 4) {
          const x0 = Math.max(runs[i] - 1, k.x0 - 1), y0 = Math.max(runs[i + 1] - 1, k.y0 - 1), x1 = Math.min(runs[i + 2] + 1, k.x0 + k.w + 1), y1 = Math.min(runs[i + 3] + 1, k.y0 + k.h + 1);
          if (x1 <= x0 || y1 <= y0) continue;
          if ((m + 1) * 12 > e.length) { const f = new Float32Array(e.length * 2); f.set(e); e = this.rectData = f; }
          const ax = (x0 - k.x0 + 1) / fw * 2 - 1, bx = (x1 - k.x0 + 1) / fw * 2 - 1, ay = (y0 - k.y0 + 1) / fh * 2 - 1, by = (y1 - k.y0 + 1) / fh * 2 - 1, o = m * 12;
          e[o] = ax; e[o + 1] = ay; e[o + 2] = bx; e[o + 3] = ay; e[o + 4] = ax; e[o + 5] = by;
          e[o + 6] = ax; e[o + 7] = by; e[o + 8] = bx; e[o + 9] = ay; e[o + 10] = bx; e[o + 11] = by;
          m++;
        }
        if (m) {
          gl.bindFramebuffer(gl.FRAMEBUFFER, k.sfbo);
          gl.viewport(0, 0, fw, fh);
          gl.useProgram(S.p);
          gl.uniform1i(S.u.uOwn, 0); gl.uniform1i(S.u.uBlk, 4); gl.uniform1f(S.u.uNow, performance.now() % 65536);
          gl.uniform2i(S.u.uOrg, k.x0, k.y0); gl.uniform2i(S.u.uMap, W, H); gl.uniform2i(S.u.uSz, k.w, k.h);
          gl.bufferData(gl.ARRAY_BUFFER, e.subarray(0, m * 12), gl.STREAM_DRAW);
          gl.drawArrays(gl.TRIANGLES, 0, m * 6);
          gl.bindFramebuffer(gl.FRAMEBUFFER, k.fbo);
          gl.viewport(0, 0, k.w, k.h);
        }
        gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, k.shown);
      }
      // whole blocks
      let n = 0, d = this.rectData;
      for (let i = 0; i < runs.length; i += 4) {
        const x0 = Math.max(runs[i], k.x0), y0 = Math.max(runs[i + 1], k.y0), x1 = Math.min(runs[i + 2], k.x0 + k.w), y1 = Math.min(runs[i + 3], k.y0 + k.h);
        if (x1 <= x0 || y1 <= y0) continue;
        if ((n + 1) * 12 > d.length) { const e = new Float32Array(d.length * 2); e.set(d); d = this.rectData = e; }
        const ax = (x0 - k.x0) / k.w * 2 - 1, bx = (x1 - k.x0) / k.w * 2 - 1, ay = (y0 - k.y0) / k.h * 2 - 1, by = (y1 - k.y0) / k.h * 2 - 1, o = n * 12;
        d[o] = ax; d[o + 1] = ay; d[o + 2] = bx; d[o + 3] = ay; d[o + 4] = ax; d[o + 5] = by;
        d[o + 6] = ax; d[o + 7] = by; d[o + 8] = bx; d[o + 9] = ay; d[o + 10] = bx; d[o + 11] = by;
        n++;
      }
      if (n) {
        uni(this.tile);
        gl.uniform2i(this.tile.u.uOrg, k.x0, k.y0);
        gl.bufferData(gl.ARRAY_BUFFER, d.subarray(0, n * 12), gl.STREAM_DRAW);
        gl.drawArrays(gl.TRIANGLES, 0, n * 6);
      }
      // single tiles
      if (this.np) {
        let pts = this.pts, m = this.np;
        if (!one) {
          // only the tiles of this chunk
          if (!this.sel || this.sel.length < this.pts.length) this.sel = new Float32Array(this.pts.length);
          const sel = this.sel;
          m = 0;
          for (let i = 0; i < this.np; i++) {
            const x = this.pts[2 * i], y = this.pts[2 * i + 1];
            if (x >= k.x0 && x < k.x0 + k.w && y >= k.y0 && y < k.y0 + k.h) { sel[2 * m] = x; sel[2 * m + 1] = y; m++; }
          }
          pts = sel;
        }
        if (m) {
          uni(this.point);
          gl.uniform2i(this.point.u.uOrg, k.x0, k.y0);
          gl.uniform2f(this.point.u.uOrgF, k.x0, k.y0); gl.uniform2f(this.point.u.uSize, k.w, k.h);
          gl.bufferData(gl.ARRAY_BUFFER, pts.subarray(0, m * 2), gl.STREAM_DRAW);
          gl.drawArrays(gl.POINTS, 0, m);
        }
      }
    }
    this.np = 0;
    // (13.12.2026, from PR #45: after a frame with very many changed tiles, a start or a big conquest,
    // the list grew to 64 MB on the Earth and stayed that big; back to its first size)
    if (this.pts.length > 2 * 65536) { this.pts = new Float32Array(2 * 4096); this.sel = null; }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  };
  // The map on the screen: sea, then the colour picture of every chunk in view. z, ox, oy as in
  // View.draw (CSS pixels); smooth when zoomed out, sharp tiles when zoomed in (as the 2D picture).
  // the pixel version: what the far map needs of the landscape's overlay this frame (View.draw): the calm
  // colours (G.PixWorld.palOf), the player, and look = { far, u, m: [4], n: [4] } (G.PixWorld.realmLook)
  MapGL.prototype.pixSet = function (pal, h, look) {
    if (!this.pixR || this.lost) return;
    this.pixH = h; this.pixLook = look;
    if (pal && pal !== this.pixPalOf) {
      const gl = this.gl, rows = Math.max(1, Math.ceil(pal.length / PALW)), d = new Uint8Array(PALW * rows * 4);
      for (let i = 1; i < pal.length; i++) { const c = pal[i], k = i * 4; d[k] = c & 255; d[k + 1] = (c >>> 8) & 255; d[k + 2] = (c >>> 16) & 255; d[k + 3] = 255; }
      gl.bindTexture(gl.TEXTURE_2D, this.pixPal);
      unpack(gl, 0, 0, 0);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, PALW, rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, d);
      this.pixPalOf = pal;
    }
  };
  // the two screen-sized pictures of pass A (ground colour, realm + 1), made again with the canvas's size
  MapGL.prototype.pixTarget = function (w, h) {
    const gl = this.gl;
    let t = this.pixT;
    if (t && t.w === w && t.h === h) return t;
    if (t) { gl.deleteTexture(t.b); gl.deleteTexture(t.o); gl.deleteFramebuffer(t.fb); }
    t = this.pixT = { w: w, h: h, b: tex(gl), o: tex(gl), fb: gl.createFramebuffer() };
    gl.bindTexture(gl.TEXTURE_2D, t.b); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindTexture(gl.TEXTURE_2D, t.o); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16UI, w, h, 0, gl.RED_INTEGER, gl.UNSIGNED_SHORT, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.b, 0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, t.o, 0);
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { this.pixR = false; }   // (then the plain map as before)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return t;
  };
  MapGL.prototype.pixDraw = function (z, ox, oy, dpr, sea) {
    const gl = this.gl, cv = this.cv, L = this.pixLook, t = this.pixTarget(cv.width, cv.height);
    if (!this.pixR) return false;
    // A: per chunk in view, the ground and the realm of each pixel
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb);
    gl.viewport(0, 0, t.w, t.h);
    gl.clearBufferfv(gl.COLOR, 0, [sea[0] / 255, sea[1] / 255, sea[2] / 255, 1]);
    gl.clearBufferuiv(gl.COLOR, 1, [0, 0, 0, 0]);
    const A = this.pixA;
    gl.useProgram(A.p);
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.uniform4f(A.u.uCam, z * dpr, ox * dpr, oy * dpr, 0);
    gl.uniform2f(A.u.uView, t.w, t.h);
    gl.uniform1i(A.u.uOwn, 0); gl.uniform1i(A.u.uBase, 1);
    const filt = z < 1.5 ? gl.LINEAR : gl.NEAREST, cw = cv.width / dpr, ch = cv.height / dpr;
    for (const k of this.chunks) {
      const sx0 = k.x0 * z + ox, sy0 = k.y0 * z + oy, sx1 = (k.x0 + k.w) * z + ox, sy1 = (k.y0 + k.h) * z + oy;
      if (sx1 < 0 || sy1 < 0 || sx0 > cw || sy0 > ch) continue;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, k.own);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, k.base);
      if (k.bfilt !== filt) { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filt); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filt); k.bfilt = filt; }
      gl.uniform4f(A.u.uRect, k.x0, k.y0, k.x0 + k.w, k.y0 + k.h);
      gl.uniform2i(A.u.uSz, k.w, k.h);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    // B: the whole screen, tint, lines and bands
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, cv.width, cv.height);
    const B = this.pixB;
    gl.useProgram(B.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t.b);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, t.o);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.pixPal);
    gl.uniform1i(B.u.uB, 0); gl.uniform1i(B.u.uO, 1); gl.uniform1i(B.u.uPP, 2);
    gl.uniform1i(B.u.uH, this.pixH > 0 ? this.pixH : -9);
    gl.uniform1f(B.u.uU, L.u);
    gl.uniform4f(B.u.uM, L.m[0], L.m[1], L.m[2], L.m[3]); gl.uniform4f(B.u.uN, L.n[0], L.n[1], L.n[2], L.n[3]); gl.uniform2f(B.u.uF2, L.f[0], L.f[1]); gl.uniform4f(B.u.uQ, L.q[0], L.q[1], L.q[2], L.q[3]); gl.uniform4f(B.u.uQ2, L.q2[0], L.q2[1], L.q2[2], 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    return true;
  };
  MapGL.prototype.draw = function (z, ox, oy, dpr, sea) {
    if (this.lost) return;
    const gl = this.gl, cv = this.cv, P = this.show, L = this.pixLook;
    // the pixel version (18.12.2026): the landscape's rule under the map of the normal game at the share L.far;
    // far out (L.far 1) only the map of the normal game. Its passes run once anyway at the start, so the
    // graphics card has them ready when the zoom first comes to the band (not a long frame then)
    let over = false;
    if (this.pixR && L && this.pixPalOf && this.game && (L.far < 1 || !this.pixWarm)) {
      this.pixWarm = true;
      if (this.pixDraw(z, ox, oy, dpr, sea)) {
        if (!(L.far > 0)) return;
        over = true;
      }
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, cv.width, cv.height);
    if (over && L.far < 1) { gl.enable(gl.BLEND); gl.blendColor(0, 0, 0, L.far); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA); }
    else { gl.clearColor(sea[0] / 255, sea[1] / 255, sea[2] / 255, 1); gl.clear(gl.COLOR_BUFFER_BIT); }
    gl.useProgram(P.p);
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.uniform4f(P.u.uCam, z * dpr, ox * dpr, oy * dpr, 0);
    gl.uniform2f(P.u.uView, cv.width, cv.height);
    gl.uniform1i(P.u.uColor, 0);
    gl.activeTexture(gl.TEXTURE0);
    const filt = z < 1.5 ? gl.LINEAR : gl.NEAREST, cw = cv.width / dpr, ch = cv.height / dpr;
    for (const k of this.chunks) {
      const sx0 = k.x0 * z + ox, sy0 = k.y0 * z + oy, sx1 = (k.x0 + k.w) * z + ox, sy1 = (k.y0 + k.h) * z + oy;
      if (sx1 < 0 || sy1 < 0 || sx0 > cw || sy0 > ch) continue;
      gl.bindTexture(gl.TEXTURE_2D, k.color);
      if (k.filt !== filt) { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filt); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filt); k.filt = filt; }
      gl.uniform4f(P.u.uRect, k.x0, k.y0, k.x0 + k.w, k.y0 + k.h);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    if (over) gl.disable(gl.BLEND);   // (where no chunk lies pass A left the sea, as here)
  };
  // for the tests: the colour of every tile, as View.color packs it (r | g << 8 | b << 16 | 255 << 24)
  MapGL.prototype.readAll = function () {
    const gl = this.gl, W = this.map.W, out = new Uint32Array(this.map.N);
    for (const k of this.chunks) {
      const d = new Uint8Array(k.w * k.h * 4), d32 = new Uint32Array(d.buffer);
      gl.bindFramebuffer(gl.FRAMEBUFFER, k.fbo);
      gl.readPixels(0, 0, k.w, k.h, gl.RGBA, gl.UNSIGNED_BYTE, d);
      for (let y = 0; y < k.h; y++) for (let x = 0; x < k.w; x++) out[(k.y0 + y) * W + k.x0 + x] = d32[y * k.w + x];
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return out;
  };
  MapGL.prototype.free = function () {
    const gl = this.gl;
    // (13.12.2026, from PR #45: the canvas's listener for a lost context holds this map to the end; its
    // numbers for every tile, 31 MB on the Earth, were kept with it, and a lost context still called the View)
    this.word = null; this.cells = null; this.game = null; this.onLost = null; this.bo = this.bd = this.m8 = null;
    if (this.lost) return;
    if (this.pixT) { gl.deleteTexture(this.pixT.b); gl.deleteTexture(this.pixT.o); gl.deleteFramebuffer(this.pixT.fb); this.pixT = null; }
    if (this.pixPal) gl.deleteTexture(this.pixPal);
    for (const k of this.chunks) { gl.deleteTexture(k.own); gl.deleteTexture(k.base); gl.deleteTexture(k.color); gl.deleteFramebuffer(k.fbo); if (k.shown) { gl.deleteTexture(k.shown); gl.deleteFramebuffer(k.sfbo); } }
    gl.deleteTexture(this.pal); gl.deleteTexture(this.cell); gl.deleteTexture(this.blkT);
    this.chunks = [];
  };
  // ?gl=0: never, ?gl=1: even in software (the tests on a machine without a graphics card)
  const asked = function () { try { return new URLSearchParams(location.search).get('gl'); } catch (e) { return null; } };
  MapGL.forced = function () { return asked() === '1'; };
  // WebGL 2 on a graphics card at hand?
  MapGL.wanted = function () {
    if (asked() === '0') return false;
    // ?spar=g (13.12.2026, on phones by itself since 14.12.2026, G.spar above): the pixel page without the flat
    // map on the graphics card (far out the small 2D map as in round 12; the textures of the whole Earth not made)
    if (G.VARIANT === 'pixel' && G.spar('g')) return false;
    try {
      const c = document.createElement('canvas'), gl = c.getContext('webgl2', { failIfMajorPerformanceCaveat: !MapGL.forced() });
      if (!gl) return false;
      // some browsers still hand out a software one: the name of the renderer says so
      const info = gl.getExtension('WEBGL_debug_renderer_info');
      const name = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
      const lose = gl.getExtension('WEBGL_lose_context');
      if (lose) lose.loseContext();
      return MapGL.forced() || !/swiftshader|llvmpipe|softpipe|software|basic render/i.test(name);
    } catch (e) { return false; }
  };
  G.MapGL = MapGL;

  // ---------- ships on the graphics card (27.11.2026, doku/leistung.md) ----------
  // In Canvas 2D every ship is one turned drawImage, about 9 µs each: 1000 ships on the whole map
  // filled a frame. Here all hulls go in one draw: the pixel pictures of the ships (View's ART) as
  // a texture of roles (owner colour, its shades, the fixed colours), each ship one quad, turned
  // and placed exactly as drawShip places its picture, the colours worked out per pixel as
  // shipSprite paints them. The picture lands on a canvas of its own that View copies into its 2D
  // picture in one go, at the place where the hulls are drawn, so what lies under and over them
  // stays as before.
  const VS_SHIP = `#version 300 es
in vec2 aPos;
in vec4 aPlace;   // x, y in css pixels, cos and sin of the heading
in vec3 aSize;    // width, height in css pixels, kind
in vec3 aO; in vec3 aD; in vec3 aK;
uniform vec2 uView; uniform float uDpr; uniform vec4 uKind[16];
out vec2 vT; flat out vec4 vRect; flat out vec3 vO; flat out vec3 vD; flat out vec3 vK;
void main() {
  vec4 r = uKind[int(aSize.z)];
  vec2 l = (aPos - 0.5) * aSize.xy;
  vec2 p = (vec2(aPlace.z * l.x - aPlace.w * l.y, aPlace.w * l.x + aPlace.z * l.y) + aPlace.xy) * uDpr;
  gl_Position = vec4(p.x / uView.x * 2.0 - 1.0, 1.0 - p.y / uView.y * 2.0, 0.0, 1.0);
  vT = aPos * r.zw; vRect = r; vO = aO; vD = aD; vK = aK;
}`;
  const FS_SHIP = `#version 300 es
precision highp float; precision highp int; precision highp usampler2D;
uniform usampler2D uArt; uniform vec3 uFix[16];
in vec2 vT; flat in vec4 vRect; flat in vec3 vO; flat in vec3 vD; flat in vec3 vK;
out vec4 outc;
void main() {
  ivec2 t = clamp(ivec2(floor(vT)), ivec2(0), ivec2(vRect.zw) - 1);
  uint role = texelFetch(uArt, ivec2(vRect.xy) + t, 0).r;
  if (role == 0u) discard;
  vec3 c = role == 1u ? vO : role == 2u ? vD : role == 3u ? vK : uFix[role];
  outc = vec4(c / 255.0, 1.0);
}`;
  const ROLE = { '.': 0, o: 1, d: 2, k: 3, w: 4, g: 5, G: 6, F: 7, r: 8, 0: 9, 1: 10, 2: 11, 3: 12, 4: 13 };
  const hex = function (h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; };
  const FL = 16;   // floats per ship
  // art: { kind: rows }, fixed: { role letter: '#rrggbb' }, boxes: ['#rrggbb', ...] (the containers)
  function ShipGL(art, fixed, boxes) {
    const canvas = this.cv = document.createElement('canvas');
    const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true, depth: false, stencil: false, preserveDrawingBuffer: false });
    if (!gl) throw new Error('no WebGL 2');
    this.gl = gl;
    this.prog = program(gl, VS_SHIP, FS_SHIP);
    // the atlas: every picture in rows of its own, one byte (its role) per pixel
    const kinds = Object.keys(art);
    let aw = 1, ah = 0;
    for (const k of kinds) { aw = Math.max(aw, art[k][0].length); ah += art[k].length; }
    const data = new Uint8Array(aw * ah), rect = new Float32Array(16 * 4);
    this.kind = {};
    let y0 = 0;
    kinds.forEach((k, i) => {
      const rows = art[k];
      for (let y = 0; y < rows.length; y++) for (let x = 0; x < rows[0].length; x++) {
        const c = rows[y][x] || '.';
        data[(y0 + y) * aw + x] = ROLE[c] !== undefined ? ROLE[c] : 1;
      }
      rect.set([0, y0, rows[0].length, rows.length], i * 4);
      this.kind[k] = i; y0 += rows.length;
    });
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    this.art = tex(gl);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8UI, aw, ah, 0, gl.RED_INTEGER, gl.UNSIGNED_BYTE, data);
    const fix = new Float32Array(16 * 3);
    for (const c in fixed) fix.set(hex(fixed[c]), ROLE[c] * 3);
    boxes.forEach((b, i) => fix.set(hex(b), (9 + i) * 3));
    const P = this.prog;
    gl.useProgram(P.p);
    gl.uniform4fv(P.u['uKind[0]'], rect); gl.uniform3fv(P.u['uFix[0]'], fix); gl.uniform1i(P.u.uArt, 0);
    this.vao = gl.createVertexArray();
    gl.bindVertexArray(this.vao);
    const quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    const at = function (name, n, off) {
      const l = gl.getAttribLocation(P.p, name);
      if (l < 0) return;
      gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, FL * 4, off * 4); gl.vertexAttribDivisor(l, 1);
    };
    at('aPlace', 4, 0); at('aSize', 3, 4); at('aO', 3, 7); at('aD', 3, 10); at('aK', 3, 13);
    gl.bindVertexArray(null);
    this.d = new Float32Array(FL * 1024); this.n = 0;
    this.lost = false;
    const self = this;
    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); self.lost = true; }, false);
  }
  ShipGL.prototype.begin = function () { this.n = 0; };
  // one hull: kind (a key of art), centre x, y and heading in css pixels, w and h its size in css
  // pixels, p the owner (r, g, b)
  ShipGL.prototype.add = function (kind, x, y, ang, w, h, p) {
    if ((this.n + 1) * FL > this.d.length) { const e = new Float32Array(this.d.length * 2); e.set(this.d); this.d = e; }
    const d = this.d, o = this.n++ * FL, r = Math.round(p.r), g = Math.round(p.g), b = Math.round(p.b);
    d[o] = x; d[o + 1] = y; d[o + 2] = Math.cos(ang); d[o + 3] = Math.sin(ang);
    d[o + 4] = w; d[o + 5] = h; d[o + 6] = this.kind[kind];
    d[o + 7] = r; d[o + 8] = g; d[o + 9] = b;
    d[o + 10] = Math.round(p.r * 0.6); d[o + 11] = Math.round(p.g * 0.6); d[o + 12] = Math.round(p.b * 0.6);
    d[o + 13] = Math.round(p.r * 0.28); d[o + 14] = Math.round(p.g * 0.28); d[o + 15] = Math.round(p.b * 0.28);
  };
  // draw what was added onto this.cv (w x h device pixels); false when there was nothing
  ShipGL.prototype.end = function (w, h, dpr) {
    const gl = this.gl, cv = this.cv;
    if (!this.n || this.lost) return false;
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    const P = this.prog;
    gl.useProgram(P.p);
    gl.uniform2f(P.u.uView, w, h); gl.uniform1f(P.u.uDpr, dpr);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.art);
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.bufferData(gl.ARRAY_BUFFER, this.d.subarray(0, this.n * FL), gl.STREAM_DRAW);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.n);
    gl.bindVertexArray(null);
    return true;
  };
  G.ShipGL = ShipGL;
})(globalThis.G = globalThis.G || {});
