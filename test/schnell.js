// The quick check before a push (and on GitHub for every push, .github/workflows/tests.yml): the
// static check of src/ (ESLint, `npm install` once) and the tests without a browser, about a minute.
//   node test/schnell.js            everything
//   node test/schnell.js det lang   only the tests whose name contains one of these words
// Tests that need the image module sharp under /opt/npm-tools (doku/tests.md) are left out, with a
// note, where it is missing; on GitHub it is there.
const { spawnSync } = require('child_process');
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const SHARP = fs.existsSync('/opt/npm-tools/node_modules/sharp');
// name, command line, needs sharp
const TESTS = [
  ['lint', null, false],
  ['fuzz', ['test/fuzz.js'], false],
  ['lang', ['test/lang.js'], false],
  ['det', ['test/det.js'], false],
  ['det grenzland', ['test/det.js', 'grenzland'], false],
  ['det grenzen', ['test/det.js', 'grenzen'], false],
  ['det lang', ['test/det.js', 'lang'], false],
  ['det rework', ['test/det.js', 'rework'], false],
  ['det welt', ['test/det.js', 'welt'], false],
  ['welt', ['test/welt.js'], false],
  ['abfang', ['test/abfang.js']],
  ['abfang', ['test/abfang.js'], false],
  ['warum', ['test/warum.js'], false],
  ['waffen', ['test/waffen.js'], false],
  ['luft', ['test/luft.js'], false],
  ['bomber', ['test/bomber.js'], false],
  ['preise', ['test/preise.js'], false],
  ['flotte', ['test/flotte.js'], false],
  ['oel', ['test/oel.js'], false],
  ['pacht', ['test/pacht.js'], false],
  ['graben', ['test/graben.js'], false],
  ['handel', ['test/handel.js'], false],
  ['schalter', ['test/schalter.js'], false],
  ['det zellen', ['test/det.js', 'zellen'], false],
  ['seen', ['test/seen.js'], false],
  ['neu', ['test/neu.js'], false],
  ['level', ['test/level.js'], false],
  ['keil', ['test/keil.js'], false],
  ['planwert', ['test/planwert.js'], false],
  ['pixel', ['test/pixel.js'], false],
  ['oben', ['test/oben.js'], false],
  ['anlagen', ['test/anlagen.js'], false],
  ['flug', ['test/flug.js'], false],
  ['fahrt', ['test/fahrt.js'], false],
  ['verband', ['test/verband.js'], false],
  ['nationen', ['test/nationen.js'], false],
  ['abwehr', ['test/abwehr.js'], false],
  ['flaggen', ['test/flaggen.js'], false],
  ['posture', ['test/posture.js'], true],
  ['pfeile', ['test/pfeile.js'], true],
  ['kampf', ['test/kampf.js'], true],
  ['zellen', ['test/zellen.js', 'klein'], true],
  ['kampf zellen', ['test/kampf.js', 'zellen'], true],
  ['sim', ['test/sim.js'], true],
  ['budget', ['--max-old-space-size=4096', 'test/budget.js', 'kurz'], true]
];
const want = process.argv.slice(2);
const list = TESTS.filter((t) => !want.length || want.some((w) => t[0].indexOf(w) >= 0));
let failed = 0, skipped = 0;
const t0 = Date.now();
for (const [name, args, sharp] of list) {
  let cmd = process.execPath, argv = args;
  if (name === 'lint') {
    const bin = path.join(root, 'node_modules', '.bin', process.platform === 'win32' ? 'eslint.cmd' : 'eslint');
    if (!fs.existsSync(bin)) { console.log('--    lint           fehlt: einmal `npm install` im Repo'); skipped++; continue; }
    cmd = bin; argv = ['src'];
  } else if (sharp && !SHARP) { console.log('--    ' + name.padEnd(14) + ' braucht sharp unter /opt/npm-tools (doku/tests.md)'); skipped++; continue; }
  const s = Date.now();
  const r = spawnSync(cmd, argv, { cwd: root, encoding: 'utf8', maxBuffer: 64 << 20, timeout: 600000 });
  const ok = r.status === 0, ms = Date.now() - s;
  console.log((ok ? 'ok    ' : 'FAIL  ') + name.padEnd(14) + ' ' + (ms / 1000).toFixed(1).padStart(5) + ' s');
  if (!ok) {
    failed++;
    const out = ((r.stdout || '') + (r.stderr || '')).trim().split('\n');
    const lines = out.filter((l) => /FAIL|Error|error|different|Ausnahme|nicht|≠/.test(l));
    for (const l of (lines.length ? lines : out).slice(-12)) console.log('        ' + l);
    if (r.error) console.log('        ' + r.error.message);
  }
}
console.log((failed ? failed + ' fehlgeschlagen' : 'alles gut') + (skipped ? ', ' + skipped + ' ausgelassen' : '') + ' (' + ((Date.now() - t0) / 1000).toFixed(0) + ' s)');
process.exit(failed ? 1 : 0);
