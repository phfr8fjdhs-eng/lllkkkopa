// Copies the built game (docs/pixel.html, one file) into app/spiel/ before starting or packing.
const fs = require('fs'), path = require('path');
const src = path.join(__dirname, '..', 'docs', 'pixel.html'), dir = path.join(__dirname, 'spiel');
fs.mkdirSync(dir, { recursive: true });
fs.copyFileSync(src, path.join(dir, 'pixel.html'));
console.log('Spiel kopiert:', path.relative(process.cwd(), src), '->', path.relative(process.cwd(), dir));
