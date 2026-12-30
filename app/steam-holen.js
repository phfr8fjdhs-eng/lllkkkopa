// Before the Steam version starts or is packed: builds its page and checks that every picture of the pack is there.
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const root = path.join(__dirname, '..'), dir = path.join(__dirname, 'spiel'), pack = path.join(dir, 'paket');
let ok = false;
for (const py of process.platform === 'win32' ? ['py', 'python', 'python3'] : ['python3', 'python']) {
  const r = spawnSync(py, [path.join(root, 'tools', 'build.py'), 'steam'], { cwd: root, stdio: 'inherit' });
  if (!r.error && r.status === 0) { ok = true; break; }
  if (!r.error) break;                                                 // Python is there, the build failed
}
if (!ok) { console.error('steam.html liess sich nicht bauen (braucht Python 3).'); process.exit(1); }
const list = path.join(pack, 'paket.js');
if (!fs.existsSync(list)) { console.error('Das Bildpaket fehlt (app/spiel/paket/). Es entsteht mit: python3 tools/steam/alles.py\nOhne Paket läuft das Spiel mit den Bildern der Pixel-Version.'); process.exit(process.argv.includes('packen') ? 1 : 0); }
globalThis.STEAM_PAKET = null; require(list);
const B = globalThis.STEAM_PAKET.bilder, miss = []; let bytes = 0;
for (const n in B) for (const f of [B[n].f + '.webp'].concat(B[n].own ? [B[n].f + '.own.webp'] : [])) { const p = path.join(pack, f); if (fs.existsSync(p)) bytes += fs.statSync(p).size; else miss.push(f); }
console.log('Bildpaket:', Object.keys(B).length, 'Bilder,', (bytes / 1e6).toFixed(1), 'MB' + (miss.length ? ', es fehlen ' + miss.length + ': ' + miss.slice(0, 5).join(', ') : ''));
if (miss.length && process.argv.includes('packen')) process.exit(1);
