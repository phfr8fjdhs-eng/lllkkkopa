// The moving front (23.12.2026, Blackout: «when you attack, nothing for a while and then it jumps», «now
// and then you simply see squares»; and to a first version that glided at every frame: «it should look
// worked out, not like a liquid»): with the switch «Stücke 4×4» (game.zell) land changes hands a cell of
// G.CELL × G.CELL tiles at a time. The picture used to be made of finished states (an overlay worked out in
// a worker, faded into the next one; a piece that filled as a square). Now every cell carries how far it
// has gone over (0..1, in the tempo of the front round it), and from the shares of the cells round it
// each TILE gets the realm that has the most of it. So the front moves tile by tile, as if the game
// reckoned in tiles, a few of them in every beat of the picture (Front.BEAT; 24.12.2026, before it was ten
// steps a second with all their tiles at once), never four tiles at once. The line runs along the edges of the tiles, in steps of one tile (24.12.2026, Lenno:
// «not so round, 1 × 1»; before it was cut at 45 degrees at the corners): no curves, nothing that flows. Worked out on the graphics card, from one texel per cell. Display only:
// the game knows none of it.
// Used by the far map (src/06b_gl.js) and the landscape (src/06j_pixworld.js), each with a Front of its own
// (two WebGL contexts), marked in the same View.flush, so both show the same border.
(function (G) {
  'use strict';
  const NONE = 65535;                       // a cell without land: it has no say
  const MIN = 350, MAX = 1500, FIRST = 550, OLD = 4000;   // how long a cell takes to go over, ms
  // 25.12.2026 (Blackout: «you press to spread and it comes far too late», with «Rework»): there the picture
  // keeps close to the game, the first cells after a click go over at once, the later ones in the pace of the front
  const Q_MIN = 130, Q_MAX = 600, Q_FIRST = 160;

  // «Rework» (27.12.2026, Lenno: «blobs», «empty squares like pixels», «it should look like OpenFront»). The wide
  // kernel made round bulges out of the front; now it is narrower, and every tile asks a little beside its own place (a
  // fixed grain about four tiles wide), so the line is rough and angular like one won tile by tile, never jumps back
  // and leaves hardly any loose tiles. And a cell of the loser the front ran past for a moment grew to 5.5 times its weight as its last
  // neighbour fell: a square that popped up. A cell among others weighs more now only if it lies there for good (LONE
  // ms), or if it was taken there (a landing): the flags ALONE (its owner now) and WAS (the one before) in the duration
  const ROUGH = { r: 1, a: 1.2, p: 6 }, LONE = 2500, ALONE = 0x8000, WAS = 0x4000, DUR = 0x3fff;
  const rework = function () { return !!(G.PIX_STYLE && G.PIX_STYLE.rework); };

  // The state on the page. cells: per cell owner now, owner before, start (ms & 65535), duration (0: at rest)
  function Front(g) {
    const C = this.C = G.CELL, W = this.W = g.W, H = this.H = g.H, BW = this.BW = Math.ceil(W / C), BH = this.BH = Math.ceil(H / C);
    const own = g.owner, land = this.land = g.map.land, d = this.cells = new Uint16Array(BW * BH * 4);
    this.g = g;
    for (let by = 0; by < BH; by++) for (let bx = 0; bx < BW; bx++) {
      let o = NONE;
      for (let y = by * C; y < Math.min(H, by * C + C) && o === NONE; y++) for (let x = bx * C; x < Math.min(W, bx * C + C); x++) if (land[y * W + x]) { o = own[y * W + x]; break; }
      const i = (by * BW + bx) * 4;
      d[i] = d[i + 1] = o;
    }
    this.anim = []; this.band = new Uint8Array((BH + 7) >> 3).fill(1);   // running cells (cell, end, start); rows of 8 to load
    this.box = [0, 0, BW, BH];                                          // cells whose picture changed
    this.gpu = null;
    this.late = []; this.re = rework();                                 // cells that look alone (cell, when)
    if (this.re) for (let b = 0; b < BW * BH; b++) if (this.alone(b)) d[b * 4 + 3] = ALONE;
  }
  // «Rework» (28.12.2026, Lenno: «up there I suddenly lost land»): with which of its four neighbours a cell hangs together by
  // land (1 up, 2 right, 4 down, 8 left), and which of its tiles are land (a bit each). Over a narrow strait the kernel mixed both banks: a strip of the own shore was
  // shown in the colour of the realm over there. A realm that is not that of the cell itself needs such a neighbour
  Front.prototype.links = function () {
    const C = this.C, W = this.W, H = this.H, BW = this.BW, L = this.land, out = new Uint16Array(2 * BW * this.BH);
    for (let y = 0, t = 0; y < H; y++) for (let x = 0, r = ((y / C) | 0) * BW, v = (y % C) * C; x < W; x++, t++) if (L[t]) {
      const u = x % C, b = 2 * (r + (x - u) / C);
      out[b + 1] |= 1 << (v + u);
      if (!u && x && L[t - 1]) { out[b] |= 8; out[b - 2] |= 2; }
      if (!v && y && L[t - W]) { out[b] |= 1; out[b - 2 * BW] |= 4; }
    }
    return out;
  };
  // no cell of its realm round it, but land of others
  Front.prototype.alone = function (b) {
    const d = this.cells, BW = this.BW, bx = b % BW, by = (b - bx) / BW, o = d[b * 4]; let any = false;
    if (o === NONE) return false;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const nx = bx + dx, ny = by + dy; if ((!dx && !dy) || nx < 0 || ny < 0 || nx >= BW || ny >= this.BH) continue;
      const q = d[(ny * BW + nx) * 4]; if (q === o) return false; if (q !== NONE) any = true;
    }
    return any;
  };
  Front.prototype.flag = function (b, on) {
    const i = b * 4 + 3, d = this.cells, v = on ? d[i] | ALONE : d[i] & ~ALONE; if (v === d[i]) return;
    d[i] = v; const bx = b % this.BW, by = (b - bx) / this.BW; this.band[by >> 3] = 1; this.grow(bx, by);
  };
  // after cell b went from realm p to o: is it alone, and who round it is alone now, or no longer
  Front.prototype.around = function (b, p, o, now) {
    const d = this.cells, BW = this.BW, bx = b % BW, by = (b - bx) / BW;
    if (this.alone(b)) this.flag(b, true);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const nx = bx + dx, ny = by + dy; if ((!dx && !dy) || nx < 0 || ny < 0 || nx >= BW || ny >= this.BH) continue;
      const c = ny * BW + nx, q = d[c * 4];
      if (q === o) this.flag(c, false); else if (q === p && this.alone(c)) this.late.push(c, now + LONE);
    }
  };
  Front.prototype.grow = function (bx, by) { const b = this.box; if (bx < b[0]) b[0] = bx; if (by < b[1]) b[1] = by; if (bx >= b[2]) b[2] = bx + 1; if (by >= b[3]) b[3] = by + 1; };
  // tile t changed hands. True when its cell now begins to go over (all its tiles come in the same flush: once)
  Front.prototype.mark = function (t, now) {
    if (!this.land[t]) return false;
    const x = t % this.W, y = (t - x) / this.W, bx = (x / this.C) | 0, by = (y / this.C) | 0, BW = this.BW, b = by * BW + bx, i = b * 4, d = this.cells, o = this.g.owner[t];
    if (d[i] === o) return false;
    const st = Math.floor(now) & 65535;
    let dur = 0, n = 0;
    // the tempo of the front: the mean time since the new owner took the cells round it (one that has
    // been its own for long says nothing)
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const nx = bx + dx, ny = by + dy;
      if ((!dx && !dy) || nx < 0 || ny < 0 || nx >= BW || ny >= this.BH) continue;
      const j = (ny * BW + nx) * 4;
      if (d[j] !== o || !(d[j + 3] & DUR)) continue;
      const age = (st - d[j + 2] + 65536) & 65535;
      if (age < OLD) { dur += age; n++; }
    }
    dur = this.re ? (n ? Math.max(Q_MIN, Math.min(Q_MAX, dur / n)) : Q_FIRST) : n ? Math.max(MIN, Math.min(MAX, dur / n * 1.5)) : FIRST;
    // taken again while it still goes over: from where it stands (back to the owner before), else from the
    // realm that has more of it
    let p = 1; const D = d[i + 3] & DUR, from = d[i], fl = d[i + 3] & ALONE ? WAS : 0;
    if (D) p = Math.min(1, ((st - d[i + 2] + 65536) & 65535) / D);
    let s2 = st;
    if (p < 1 && d[i + 1] === o) { d[i + 1] = d[i]; s2 = (st - Math.round((1 - p) * dur) + 65536) & 65535; } else if (p >= 0.5) d[i + 1] = d[i];
    d[i] = o; d[i + 2] = s2; d[i + 3] = Math.round(dur) | fl;
    this.anim.push(b, now + dur - ((st - s2 + 65536) & 65535), s2);
    this.band[by >> 3] = 1; this.grow(bx, by);
    if (this.re) this.around(b, from, o, now);
    return true;
  };
  // once a frame: cells that have arrived come to rest. each(bx, by) for every cell whose picture
  // changes this frame. True when anything moves
  Front.prototype.step = function (now, each) {
    const a = this.anim, d = this.cells, BW = this.BW;
    let j = 0;
    for (let k = 0; k < a.length; k += 3) {
      const b = a[k], i = b * 4;
      if (d[i + 2] !== a[k + 2] || !(d[i + 3] & DUR)) continue;   // (taken again since: the later entry goes on)
      const bx = b % BW, by = (b - bx) / BW;
      this.grow(bx, by);
      if (each) each(bx, by);
      if (now >= a[k + 1]) { d[i + 1] = d[i]; d[i + 3] &= ALONE; this.band[by >> 3] = 1; }
      else { a[j] = b; a[j + 1] = a[k + 1]; a[j + 2] = a[k + 2]; j += 3; }
    }
    a.length = j;
    const l = this.late;
    if (l.length && now >= l[1]) {
      let k = 0;
      for (; k < l.length && now >= l[k + 1]; k += 2) if (this.alone(l[k]) && !(d[l[k] * 4 + 3] & ALONE)) { this.flag(l[k], true); if (each) each(l[k] % BW, (l[k] / BW) | 0); }
      l.splice(0, k);
    }
    return this.box[2] > this.box[0];
  };

  // ---- on the graphics card ----
  const VS = '#version 300 es\nvoid main() { gl_Position = vec4(vec2(float((gl_VertexID & 1) << 2), float((gl_VertexID & 2) << 1)) - 1.0, 0.0, 1.0); }';
  // 1. per cell: owner now, before, how far (0..1000), and the weight of each (16 = 1). A cell nearly
  // alone among others (an own post, a strip one cell wide) weighs more, or the kernel would swallow
  // it: it stays as a small round patch. outU: the one realm of the cell and the eight round it, + 1
  // (0 several or moving, 65535 only water)
  const FS_CELL = `#version 300 es
precision highp float; precision highp int; precision highp usampler2D;
uniform usampler2D uRaw; uniform usampler2D uLink; uniform float uNow; uniform uint uDur; uniform ivec2 uN;
layout(location = 0) out uvec4 outA; layout(location = 1) out uvec4 outU;
float part(uvec4 c) { c.a &= uDur; return c.a == 0u ? 1.0 : clamp(mod(uNow - float(c.b) + 65536.0, 65536.0) / float(c.a), 0.0, 1.0); }
void main() {
  ivec2 at = ivec2(gl_FragCoord.xy);
  uvec4 c = texelFetch(uRaw, at, 0), link = texelFetch(uLink, at, 0);
  float p = part(c), land = 0.0, sc = 0.0, sp = 0.0;
  bool one = (c.a & uDur) == 0u; uint u = c.r;
  for (int dy = -1; dy <= 1; dy++) for (int dx = -1; dx <= 1; dx++) {
    if (dx == 0 && dy == 0) continue;
    uvec4 q = texelFetch(uRaw, clamp(at + ivec2(dx, dy), ivec2(0), uN - 1), 0);
    if (q.r == ${NONE}u) continue;
    float r = part(q);
    land += 1.0;
    sc += (q.r == c.r ? r : 0.0) + (q.g == c.r ? 1.0 - r : 0.0);
    sp += (q.r == c.g ? r : 0.0) + (q.g == c.g ? 1.0 - r : 0.0);
    if ((q.a & uDur) != 0u) one = false;
    if (u == ${NONE}u) u = q.r; else if (q.r != u) one = false;
  }
  if (land > 0.0) { sc /= land; sp /= land; } else { sc = sp = 1.0; }
  uint wc = uint(16.0 * (1.0 + 4.5 * max(0.0, 1.0 - sc / 0.35)) + 0.5), wp = uint(16.0 * (1.0 + 4.5 * max(0.0, 1.0 - sp / 0.35)) + 0.5);
  if (uDur != 65535u) {   // «Rework»: only what is flagged; a leftover the front has just gone round fades at once
    wc = (c.a & ${ALONE}u) != 0u ? 88u : p >= 1.0 && sc < 0.01 ? 3u : 16u; wp = (c.a & ${WAS}u) != 0u ? 88u : sp < 0.01 ? 3u : 16u;
  }
  outA = uvec4(c.r, c.g, uint(p * 1000.0 + 0.5) | (link.r << 12u), wc | (wp << 8u));   // (the links in the top four bits)
  outU = uvec4(!one ? 0u : u == ${NONE}u ? ${NONE}u : u + 1u, link.g, 0u, 1u);
}`;
  // 2. the same over the 9 × 9 cells round it: there the border cannot be, no kernel needed
  const FS_WIDE = `#version 300 es
precision highp float; precision highp int; precision highp usampler2D;
uniform usampler2D uU; uniform ivec2 uN;
out uvec4 outU;
void main() {
  ivec2 at = ivec2(gl_FragCoord.xy); uint u = ${NONE}u;
  for (int k = 0; k < 9; k++) {
    uint q = texelFetch(uU, clamp(at + ivec2(k % 3 - 1, k / 3 - 1) * 3, ivec2(0), uN - 1), 0).r;
    if (q == 0u) { u = 0u; break; }
    if (q == ${NONE}u) continue;
    if (u == ${NONE}u) u = q; else if (u != q) { u = 0u; break; }
  }
  outU = uvec4(u, texelFetch(uU, at, 0).g, 0u, 1u);
}`;
  // The realm at a place pc (in cells), asked at the middle of a tile: −1 water only
  Front.GLSL = `
uniform highp usampler2D uFA; uniform highp usampler2D uFU; uniform ivec2 uFN; uniform vec3 uFK;   // uFK: width of the kernel, the grain: how far (cells), how wide (tiles)
float fhash(ivec2 p) { uint h = uint(p.x) * 374761393u + uint(p.y) * 668265263u; h = (h ^ (h >> 13)) * 1274126177u; return float((h ^ (h >> 16)) >> 8) / 16777216.0; }
float fgrain(vec2 p, int s) { ivec2 i = ivec2(floor(p)); vec2 f = p - vec2(i); i.x += s; return mix(mix(fhash(i), fhash(i + ivec2(1, 0)), f.x), mix(fhash(i + ivec2(0, 1)), fhash(i + 1), f.x), f.y) - 0.5; }
float fkern(float u) { u = abs(u) / uFK.x; return u < 1.0 ? (4.0 - 6.0 * u * u + 3.0 * u * u * u) / 6.0 : u < 2.0 ? (2.0 - u) * (2.0 - u) * (2.0 - u) / 6.0 : 0.0; }
int frontAt(vec2 pc) {
  uvec4 two = texelFetch(uFU, clamp(ivec2(floor(pc)), ivec2(0), uFN - 1), 0); uint one = two.r;
  if (one != 0u) return one == ${NONE}u ? -1 : int(one) - 1;
  vec2 f = pc - 0.5;
  if (uFK.y > 0.0) { vec2 t = floor(pc * ${G.CELL}.0) / uFK.z; f += uFK.y * vec2(fgrain(t, 0), fgrain(t, 4096)); }
  ivec2 b = ivec2(floor(f)); vec2 w = f - vec2(b);
  uint id[12]; float s[12]; int n = 0;
  for (int dy = -2; dy <= 3; dy++) {
    float wy = fkern(float(dy) - w.y);
    if (wy <= 0.0) continue;
    for (int dx = -2; dx <= 3; dx++) {
      float k = fkern(float(dx) - w.x) * wy;
      if (k <= 0.0) continue;
      uvec4 c = texelFetch(uFA, clamp(b + ivec2(dx, dy), ivec2(0), uFN - 1), 0);
      if (c.r == ${NONE}u) continue;
      float p = float(c.b & 4095u) / 1000.0;
      for (int h = 0; h < 2; h++) {
        uint o = h == 0 ? c.r : c.g;
        float v = h == 0 ? k * p * float(c.a & 255u) : k * (1.0 - p) * float(c.a >> 8u);
        if (v <= 0.0) continue;
        int j = 0;
        for (; j < n; j++) if (id[j] == o) break;
        if (j == n) { if (n == 12) continue; id[n] = o; s[n] = 0.0; n++; }
        s[j] += v;
      }
    }
  }
  int best = -1; float m = 0.0;
  for (int j = 0; j < n; j++) if (s[j] > m) { m = s[j]; best = int(id[j]); }
  if (uFK.y > 0.0) {   // «Rework»: only a realm of the cell itself or of a neighbour on the same land (links)
    ivec2 at = clamp(ivec2(floor(pc)), ivec2(0), uFN - 1); uvec4 c = texelFetch(uFA, at, 0); uint q = uint(best);
    ivec2 tile = ivec2(floor(pc * ${G.CELL}.0)), T = tile - at * ${G.CELL};
    if ((two.g >> uint(T.y * ${G.CELL} + T.x) & 1u) == 0u) {   // a tile of water (the drawn coast can reach into it): a realm of the land beside it
      int first = -1; bool has = false;
      for (int k = 0; k < 8 && !has; k++) {
        ivec2 n = tile + ivec2(k == 1 || k == 4 || k == 5 ? 1 : k == 3 || k == 6 || k == 7 ? -1 : 0, k == 0 || k == 4 || k == 7 ? -1 : k == 2 || k == 5 || k == 6 ? 1 : 0);
        if (n.x < 0 || n.y < 0 || n.x >= uFN.x * ${G.CELL} || n.y >= uFN.y * ${G.CELL}) continue;
        ivec2 a = n / ${G.CELL}, r = n - a * ${G.CELL};
        if ((texelFetch(uFU, a, 0).g >> uint(r.y * ${G.CELL} + r.x) & 1u) == 0u) continue;
        uvec4 e = texelFetch(uFA, a, 0);
        has = e.r == q || e.g == q;
        if (first < 0) first = int((e.b & 4095u) >= 500u ? e.r : e.g);
      }
      if (!has && first >= 0) best = first;
    } else if (best >= 0 && q != c.r && q != c.g) {
      bool near = false;
      for (int k = 0; k < 4 && !near; k++) if ((c.b >> uint(12 + k) & 1u) != 0u) { uvec4 e = texelFetch(uFA, at + ivec2(k == 1 ? 1 : k == 3 ? -1 : 0, k == 0 ? -1 : k == 2 ? 1 : 0), 0); near = e.r == q || e.g == q; }
      if (!near) best = int((c.b & 4095u) >= 500u ? c.r : c.g);
    }
  }
  return best;
}
`;
  function prog(gl, vs, fs) {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('shader: ' + gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('program: ' + gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
    return { p: p, u: u };
  }
  function tex(gl, ifmt, w, h, fmt, type, data) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, w, h, 0, fmt, type, data || null);
    return t;
  }
  Front.prog = prog; Front.tex = tex; Front.VS = VS;
  const plain = function (gl) {
    gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0); gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  };
  Front.plain = plain;
  Front.prototype.setup = function (gl) {
    const w = this.BW, h = this.BH, q = this.gpu = { gl: gl };
    gl.activeTexture(gl.TEXTURE0); plain(gl);
    q.raw = tex(gl, gl.RGBA16UI, w, h, gl.RGBA_INTEGER, gl.UNSIGNED_SHORT, this.cells);
    q.link = tex(gl, gl.RG16UI, w, h, gl.RG_INTEGER, gl.UNSIGNED_SHORT, this.re ? this.links() : new Uint16Array(2 * w * h));
    q.a = tex(gl, gl.RGBA16UI, w, h, gl.RGBA_INTEGER, gl.UNSIGNED_SHORT);
    q.u1 = tex(gl, gl.RG16UI, w, h, gl.RG_INTEGER, gl.UNSIGNED_SHORT);
    q.u2 = tex(gl, gl.RG16UI, w, h, gl.RG_INTEGER, gl.UNSIGNED_SHORT);
    const pr = gl.__front || (gl.__front = { cell: prog(gl, VS, FS_CELL), wide: prog(gl, VS, FS_WIDE), vao: gl.createVertexArray() });
    q.pr = pr;
    q.f1 = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, q.f1);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, q.a, 0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, q.u1, 0);
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('front: framebuffer');
    q.f2 = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, q.f2);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, q.u2, 0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('front: framebuffer');
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  };
  // the cells' two textures up to date for the time now. Leaves its own program, framebuffer, viewport and
  // texture unit 0 behind (the caller sets its own again)
  Front.prototype.render = function (gl, now) {
    if (!this.gpu) this.setup(gl);
    const b = this.box, q = this.gpu, w = this.BW, h = this.BH;
    if (b[2] <= b[0]) return;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, q.raw); plain(gl);
    for (let k = 0; k < this.band.length; k++) {
      if (!this.band[k]) continue;
      let e = k;
      while (e + 1 < this.band.length && this.band[e + 1]) e++;
      this.band.fill(0, k, e + 1);
      const y0 = k * 8, y1 = Math.min(h, e * 8 + 8);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y0, w, y1 - y0, gl.RGBA_INTEGER, gl.UNSIGNED_SHORT, this.cells.subarray(y0 * w * 4, y1 * w * 4));
      k = e;
    }
    const cut = function (r) { const x0 = Math.max(0, b[0] - r), y0 = Math.max(0, b[1] - r); gl.scissor(x0, y0, Math.min(w, b[2] + r) - x0, Math.min(h, b[3] + r) - y0); };
    gl.bindVertexArray(q.pr.vao); gl.disable(gl.BLEND); gl.enable(gl.SCISSOR_TEST); gl.viewport(0, 0, w, h);
    gl.useProgram(q.pr.cell.p); gl.bindFramebuffer(gl.FRAMEBUFFER, q.f1); cut(1);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, q.link); gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(q.pr.cell.u.uRaw, 0); gl.uniform1i(q.pr.cell.u.uLink, 1); gl.uniform1f(q.pr.cell.u.uNow, now % 65536); gl.uniform1ui(q.pr.cell.u.uDur, this.re ? DUR : 65535); gl.uniform2i(q.pr.cell.u.uN, w, h);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindTexture(gl.TEXTURE_2D, q.u1);
    gl.useProgram(q.pr.wide.p); gl.bindFramebuffer(gl.FRAMEBUFFER, q.f2); cut(4);
    gl.uniform1i(q.pr.wide.u.uU, 0); gl.uniform2i(q.pr.wide.u.uN, w, h);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disable(gl.SCISSOR_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    b[0] = w; b[1] = h; b[2] = b[3] = 0;
  };
  // the textures for a program with Front.GLSL, on two units
  Front.prototype.bind = function (gl, u, unit) {
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, this.gpu.a);
    gl.activeTexture(gl.TEXTURE0 + unit + 1); gl.bindTexture(gl.TEXTURE_2D, this.gpu.u2);
    gl.uniform1i(u.uFA, unit); gl.uniform1i(u.uFU, unit + 1); gl.uniform2i(u.uFN, this.BW, this.BH);
    if (this.re) gl.uniform3f(u.uFK, ROUGH.r, ROUGH.a, ROUGH.p); else gl.uniform3f(u.uFK, 1.15, 0, 1);
  };
  Front.prototype.free = function () {
    const q = this.gpu; this.gpu = null;
    if (!q || q.gl.isContextLost()) return;
    for (const t of [q.raw, q.link, q.a, q.u1, q.u2]) q.gl.deleteTexture(t);
    q.gl.deleteFramebuffer(q.f1); q.gl.deleteFramebuffer(q.f2);
  };
  // how far (in cells) a changed cell moves the picture: the kernel, the bend, the weight of its neighbours
  Front.REACH = 5;
  // The beat of the picture, ms: the front stands between two beats. 24.12.2026 (Lenno, against OpenFront,
  // where a few tiles change in nearly every picture): 16 instead of 100, so the tiles go over one after
  // the other and not in ten pushes a second. How many beats a picture waits is up to the device: the
  // landscape reckons it (liveFrame, src/06j_pixworld.js), Front.far is that of the far map
  Front.BEAT = 16;
  Front.far = 4;
  Front.beat = function (now) { return Math.floor(now / Front.BEAT); };
  G.Front = Front;
})(globalThis.G = globalThis.G || {});
