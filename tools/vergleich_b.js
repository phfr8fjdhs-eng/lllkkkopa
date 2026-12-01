// Plan «Songs of Conquest», step 3.1 (doku/pixel-auftrag.md): the two ways to draw the landscape,
// side by side on the sample piece (scene 163), the same cut, the same art pixel.
//   A  the map picture of src/06h_pixmap.js (in JavaScript, in tiles, kept)
//   B  a real 3D landscape: the heights as a grid on the graphics card (WebGL 2), light and cast
//      shadows per art pixel in a small picture (one pixel per art pixel), enlarged sharp, the
//      colours drawn to the palette
// Writes docs/assets/vergleich/a_<stufe>.png, b_<stufe>.png and prints the time per picture.
//   python3 tools/build.py && node tools/vergleich_b.js
const { chromium } = (function () { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path'), fs = require('fs');
const OUT = path.join(__dirname, '..', 'docs', 'assets', 'vergleich');

// ---- way B, runs in the page: a WebGL 2 picture of the map at K art pixels per tile
function wayB(K, x0, y0, w, h, detail) {
  const g = G.debug.game, map = g.map, W = map.W, H = map.H, P = G.PIXMAP;
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const gl = cv.getContext('webgl2', { preserveDrawingBuffer: true });
  const hex = (c) => [parseInt(c.slice(1, 3), 16) / 255, parseInt(c.slice(3, 5), 16) / 255, parseInt(c.slice(5, 7), 16) / 255];
  // per tile: height (metres / 5000), land, cover, depth (tiles to the land / 30), forest
  const d = new Float32Array(W * H * 4);
  const lut = (t) => map.hgt ? map.elevOf(t) : map.mag[t] * G.CLIMATE.step;
  for (let t = 0; t < W * H; t++) { d[4 * t] = map.land[t] ? lut(t) / 5000 : 0; d[4 * t + 1] = map.land[t] ? 1 : 0; d[4 * t + 2] = map.cover ? map.cover[t] / 8 : 0.125; d[4 * t + 3] = map.land[t] ? 0 : map.mag[t] / 30; }
  const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, W, H, 0, gl.RGBA, gl.FLOAT, d);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const pal = G.PIX_PAL_ALL.map(hex);
  const vs = `#version 300 es
in vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }`;
  const fs = `#version 300 es
precision highp float;
uniform sampler2D uT; uniform vec2 uMap, uOrg; uniform float uK; uniform int uDetail;
uniform vec3 uPal[${pal.length}];
out vec4 o;
// cubic B-spline from four bilinear taps (smooth, round lines, as the JavaScript map)
vec4 bsp(vec2 f) {
  vec2 g = f - 0.5, i = floor(g), t = g - i, s = 1.0 - t;
  vec2 w0 = s * s * s / 6.0, w1 = (3.0 * t * t * t - 6.0 * t * t + 4.0) / 6.0, w2 = (-3.0 * t * t * t + 3.0 * t * t + 3.0 * t + 1.0) / 6.0, w3 = t * t * t / 6.0;
  vec2 a = w0 + w1, b = w2 + w3, ha = i - 1.0 + w1 / a + 0.5, hb = i + 1.0 + w3 / b + 0.5;
  return (texture(uT, vec2(ha.x, ha.y) / uMap) * a.x + texture(uT, vec2(hb.x, ha.y) / uMap) * b.x) * a.y + (texture(uT, vec2(ha.x, hb.y) / uMap) * a.x + texture(uT, vec2(hb.x, hb.y) / uMap) * b.x) * b.y;
}
float hsh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec3 snap(vec3 c) { vec3 b = uPal[0]; float bd = 1e9; for (int i = 0; i < ${pal.length}; i++) { vec3 d = (uPal[i] - c) * vec3(1.7, 2.0, 1.4); float e = dot(d, d); if (e < bd) { bd = e; b = uPal[i]; } } return b; }
void main() {
  vec2 ap = vec2(gl_FragCoord.x, float(${h}) - gl_FragCoord.y) + uOrg, f = (ap + 0.5) / uK;
  vec4 v = bsp(f);
  float hgt = v.x * 5000.0, land = v.y;
  vec3 c;
  if (land < 0.5) {
    float dep = (v.w * 30.0 - 0.5) * uK;
    c = dep < 2.0 ? vec3(0.84, 0.89, 0.92) : dep < 6.0 ? vec3(0.37, 0.66, 0.72) : dep < 14.0 ? vec3(0.29, 0.45, 0.6) : dep < 28.0 ? vec3(0.24, 0.38, 0.53) : vec3(0.18, 0.33, 0.46);
  } else {
    // normal from the heights one art pixel apart (metres per tile, the vertical exaggeration of the map)
    float e = 1.0 / uK;
    float hx = (bsp(f + vec2(e, 0.0)).x - bsp(f - vec2(e, 0.0)).x) * 5000.0 * 0.5 * uK, hy = (bsp(f + vec2(0.0, e)).x - bsp(f - vec2(0.0, e)).x) * 5000.0 * 0.5 * uK;
    vec3 n = normalize(vec3(-hx * 0.03, -hy * 0.03, 1.0)), L = normalize(vec3(-1.0, -1.0, 1.3));
    float sh = dot(n, L) / L.z;
    sh = clamp(floor((sh - 1.0) * 7.0 + 0.5) / 7.0 + 1.0, 0.6, 1.28);
    // a real cast shadow: march toward the light over the height field
    float lit = 1.0;
    if (uDetail > 0) for (int k = 1; k <= 24; k++) { vec2 q = f - vec2(float(k)) / uK; if (bsp(q).x * 5000.0 - hgt > float(k) * 70.0) { lit = 0.7; break; } }
    int cov = int(v.z * 8.0 + 0.5);
    vec3 base = cov == 3 ? vec3(0.17, 0.36, 0.27) : cov == 2 ? vec3(0.58, 0.63, 0.32) : vec3(0.48, 0.6, 0.3);
    if (cov == 3 && uDetail > 0) {   // a canopy: cells of round crowns, lit at the upper left
      vec2 cell = floor(ap / 4.0), best = vec2(0.0); float bk = -1.0, lt = 0.0;
      for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
        vec2 cc = cell + vec2(i, j), ctr = cc * 4.0 + vec2(hsh(cc), hsh(cc + 7.0)) * 4.0; float r = 2.0 + hsh(cc + 3.0) * 2.0;
        vec2 dd = ap - ctr; if (dot(dd, dd) < r * r && ctr.x + ctr.y > bk) { bk = ctr.x + ctr.y; lt = -(dd.x + dd.y) / (2.0 * r); }
      }
      base = bk < -0.5 ? vec3(0.12, 0.25, 0.17) : lt > 0.35 ? vec3(0.35, 0.53, 0.38) : lt > -0.05 ? vec3(0.25, 0.46, 0.31) : vec3(0.17, 0.36, 0.27);
    }
    // height colour and snow
    base = mix(base, vec3(0.52, 0.47, 0.41), clamp((hgt - 1300.0) / 900.0, 0.0, 1.0));
    float line = 1500.0 + (hsh(floor(ap / 3.0)) - 0.5) * 120.0;
    if (hgt > line) base = sh > 1.05 ? vec3(0.95, 0.96, 1.0) : sh < 0.85 ? vec3(0.69, 0.74, 0.82) : vec3(0.87, 0.9, 0.93);
    c = base * sh * lit;
    if (land < 0.62 && hgt < 60.0) c = vec3(0.77, 0.65, 0.42);
  }
  o = vec4(snap(c), 1.0);
}`;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr); gl.useProgram(pr);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const U = (n) => gl.getUniformLocation(pr, n);
  gl.uniform2f(U('uMap'), W, H); gl.uniform2f(U('uOrg'), x0, y0); gl.uniform1f(U('uK'), K); gl.uniform1i(U('uDetail'), detail);
  gl.uniform3fv(U('uPal'), new Float32Array(pal.flat()));
  gl.viewport(0, 0, w, h);
  const t0 = performance.now();
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  const px = new Uint8Array(4); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);   // wait for the card
  const ms = performance.now() - t0;
  return { url: cv.toDataURL(), ms: ms, frags: w * h, mem: W * H * 8 };
}
// ---- way A: the same cut from src/06h_pixmap.js
function wayA(K, x0, y0, w, h, detail) {
  const g = G.debug.game, src = new G.PixMap.Source(g.map), t0 = performance.now();
  const px = G.PixMap.render(src, x0, y0, w, h, K, detail, null, { scale: K / G.PixWorld.K(g), K: G.PixWorld.K(g) });
  const ms = performance.now() - t0;
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const cx = cv.getContext('2d'), im = cx.createImageData(w, h); new Uint32Array(im.data.buffer).set(px); cx.putImageData(im, 0, 0);
  return { url: cv.toDataURL(), ms: ms, frags: w * h };
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 760 } })).newPage();
  page.on('pageerror', (e) => console.log('Fehler', e.message));
  await page.goto('file://' + path.join(__dirname, '..', 'build', 'pixel.html') + '?worker=0');
  await page.waitForTimeout(800);
  await page.evaluate(() => G.Neuheiten.start(163));
  await page.waitForFunction(() => G.debug.game && G.debug.game.phase === 'play');
  await page.evaluate('window.wayA = ' + wayA.toString() + '; window.wayB = ' + wayB.toString());
  // the cut: the mountain, the forest, the river and the coast (tiles 0..40 × 0..30); far, middle, near
  const K0 = await page.evaluate(() => G.PixWorld.K(G.debug.game));
  for (const [name, lv, detail] of [['weit', 2, 0], ['mittel', 1, 1], ['nah', 0, 2]]) {
    const K = K0 / (1 << lv), x0 = 0, y0 = 0, w = Math.round(40 * K), h = Math.round(30 * K);
    for (const way of ['A', 'B']) {
      const r = await page.evaluate(([way, K, x0, y0, w, h, d]) => (way === 'A' ? wayA : wayB)(K, x0, y0, w, h, d), [way, K, x0, y0, w, h, detail]);
      fs.writeFileSync(path.join(OUT, way.toLowerCase() + '_' + name + '.png'), Buffer.from(r.url.split(',')[1], 'base64'));
      console.log(way, name, w + ' × ' + h, (r.frags / 1000).toFixed(0) + 'k Kunstpixel', r.ms.toFixed(0) + ' ms', r.mem ? 'Textur ' + (r.mem / 1048576).toFixed(1) + ' MB' : '');
    }
  }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
