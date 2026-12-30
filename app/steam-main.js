// Grenzland for Steam (doku/plan-steam.md): the page spiel/steam.html with its pack of pictures, in its own window.
// Apart from main.js (the Windows version of docs/pixel.html, which stays as it is). Started with `npm run steam`.
//   GRENZLAND_FENSTER=1    in a window instead of full screen      GRENZLAND_BILD=x.png   a picture after a few seconds, then quit (test)
const { app, BrowserWindow, Menu, ipcMain, protocol, shell, screen } = require('electron');
const path = require('path'), fs = require('fs'), steam = require('./steam');

const DIR = path.join(__dirname, 'spiel'), HOME = 'grenzland://spiel/steam.html', E = process.env;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.ogg': 'audio/ogg' };

// its own folder for settings: the Windows version (main.js) is a different program and may run beside it
app.setName('Grenzland'); app.setPath('userData', path.join(app.getPath('appData'), 'Grenzland-Steam'));

// ---------- graphics card ----------
app.commandLine.appendSwitch('js-flags', '--max-old-space-size=8192');
app.commandLine.appendSwitch('force_high_performance_gpu');            // laptops with two cards: the fast one
app.commandLine.appendSwitch('ignore-gpu-blocklist');
app.commandLine.appendSwitch('disable-component-update');            // no loading from the web beside the game
app.commandLine.appendSwitch('enable-gpu-rasterization');
app.commandLine.appendSwitch('enable-zero-copy');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');   // the music starts with the title screen
// the overlay of Steam draws into the window's own process; only with Steam, since it costs a little safety against crashes of the card
if (steam.appId() && E.GRENZLAND_OVERLAY !== '0') { app.commandLine.appendSwitch('in-process-gpu'); app.commandLine.appendSwitch('disable-direct-composition'); }

// an own address instead of file://: pictures may go to the graphics card, and the saved settings keep their place
protocol.registerSchemesAsPrivileged([{ scheme: 'grenzland', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } }]);
async function serve(req) {
  const u = new URL(req.url), file = path.normalize(path.join(DIR, decodeURIComponent(u.pathname)));
  if (u.host !== 'spiel' || (file !== DIR && !file.startsWith(DIR + path.sep))) return new Response('', { status: 403 });
  try { return new Response(await fs.promises.readFile(file), { headers: { 'content-type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream' } }); }
  catch (e) { return new Response('', { status: 404 }); }
}

// ---------- the window: full screen at first, afterwards as it was left ----------
const statePath = () => path.join(app.getPath('userData'), 'fenster.json');
function readState() { try { return JSON.parse(fs.readFileSync(statePath(), 'utf8')); } catch (e) { return {}; } }
function writeState(win) {
  try { const b = win.getNormalBounds(); fs.writeFileSync(statePath(), JSON.stringify({ x: b.x, y: b.y, width: b.width, height: b.height, max: win.isMaximized(), voll: win.isFullScreen() })); } catch (e) { /* the next start uses the default */ }
}
// the place it was left at only counts while a screen is there
function onScreen(s) { return Number.isFinite(s.x) && screen.getAllDisplays().some((d) => s.x < d.bounds.x + d.bounds.width - 80 && s.x + s.width > d.bounds.x + 80 && s.y >= d.bounds.y - 10 && s.y < d.bounds.y + d.bounds.height - 60); }

let win = null;
const mine = (e) => !!win && e.sender === win.webContents && !!e.senderFrame && e.senderFrame.url.startsWith('grenzland://spiel/');
function full(on) { if (win) win.setFullScreen(on === undefined ? !win.isFullScreen() : !!on); }

function open() {
  Menu.setApplicationMenu(null);
  const s = readState(), size = { width: Math.max(1280, s.width | 0 || 1600), height: Math.max(720, s.height | 0 || 900) };
  win = new BrowserWindow(Object.assign(size, onScreen(Object.assign({}, s, size)) ? { x: s.x, y: s.y } : {}, {
    minWidth: 1100, minHeight: 640, title: 'Grenzland', backgroundColor: '#0a0c0e', autoHideMenuBar: true, show: false,
    fullscreen: E.GRENZLAND_FENSTER ? false : s.voll !== false,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, webSecurity: true, backgroundThrottling: false, spellcheck: false, devTools: !app.isPackaged }
  }));
  if (s.max && !win.isFullScreen()) win.maximize();
  win.once('ready-to-show', () => win.show());
  const wc = win.webContents;
  wc.on('before-input-event', (e, k) => {
    if (k.type !== 'keyDown') return;
    if (k.key === 'F11' || (k.key === 'Enter' && k.alt)) { full(); e.preventDefault(); }
    if (k.key === 'F12' && !app.isPackaged) { wc.toggleDevTools(); e.preventDefault(); }
    // no zoom of the page and no reload in the middle of a game: the size of the controls has its own buttons
    if ((k.control || k.meta) && (['+', '-', '=', '0', 'r', 'R'].includes(k.key))) e.preventDefault();
    if (k.key === 'F5') e.preventDefault();
  });
  // nothing leaves the game: only its own page, links to the web open in the normal browser
  const outside = (url) => { if (/^https:\/\//i.test(url)) shell.openExternal(url); };
  wc.on('will-navigate', (e) => { if (!e.url.startsWith(HOME)) { e.preventDefault(); outside(e.url); } });
  wc.on('will-redirect', (e) => { if (!e.url.startsWith(HOME)) e.preventDefault(); });
  wc.on('will-attach-webview', (e) => e.preventDefault());
  wc.setWindowOpenHandler(({ url }) => { outside(url); return { action: 'deny' }; });
  wc.session.setPermissionRequestHandler((w, p, done) => done(p === 'fullscreen' || p === 'clipboard-sanitized-write' || p === 'pointerLock'));
  wc.on('render-process-gone', (e, d) => { console.error('Seite abgestürzt:', d.reason); if (d.reason !== 'clean-exit') win.loadURL(HOME); });
  const tell = () => { if (win) wc.send('gl:voll', win.isFullScreen()); };
  // a 4K screen without scaling in Windows: everything larger, so the controls stay readable (the map gets the same finer dots)
  const scale = () => { if (!win) return; const h = win.getContentBounds().height, z = h > 1500 ? Math.min(2, Math.round(h / 1350 * 20) / 20) : 1; if (Math.abs(wc.getZoomFactor() - z) > 0.01) wc.setZoomFactor(z); };
  win.on('resize', scale); wc.on('did-finish-load', scale);
  win.on('enter-full-screen', tell); win.on('leave-full-screen', tell);
  win.on('close', () => writeState(win)); win.on('closed', () => { win = null; });
  win.loadURL(HOME + (E.GRENZLAND_FRAGE || ''));
  if (E.GRENZLAND_BILD) wc.once('did-finish-load', () => setTimeout(async () => {
    const js = 'JSON.stringify({titel:!!document.querySelector("html.steam"),bruecke:!!window.grenzland,node:typeof require,gpu:(()=>{const g=document.createElement("canvas").getContext("webgl2");if(!g)return"kein WebGL2";const x=g.getExtension("WEBGL_debug_renderer_info");return x?g.getParameter(x.UNMASKED_RENDERER_WEBGL):"?"})()})';
    console.log('PRUEFUNG', await wc.executeJavaScript(js).catch((e) => String(e)));
    fs.writeFileSync(E.GRENZLAND_BILD, (await wc.capturePage()).toPNG()); app.quit();
  }, +(E.GRENZLAND_WARTE || 6000)));
}

// ---------- what the page may ask for (preload.js), nothing else ----------
ipcMain.on('gl:ende', (e) => { if (mine(e)) app.quit(); });
ipcMain.on('gl:voll', (e, on) => { if (mine(e)) full(typeof on === 'boolean' ? on : undefined); });
ipcMain.on('gl:ereignis', (e, name) => { if (mine(e)) steam.event(name); });
ipcMain.handle('gl:info', (e) => mine(e) ? { version: app.getVersion(), voll: !!win && win.isFullScreen(), steam: steam.state() } : null);

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.whenReady().then(() => { protocol.handle('grenzland', serve); if (steam.start(app)) return; open(); });
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.on('window-all-closed', () => app.quit());
  app.on('will-quit', () => steam.stop());
}
